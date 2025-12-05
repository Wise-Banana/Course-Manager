import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, X, ArrowRightLeft } from "lucide-react";
import { z } from "zod";

// ============================================
// SQL INJECTION PREVENTION - LAYER 1: Manual Input Cleansing
// ============================================
// This function provides a secondary defense layer by removing
// potentially dangerous characters (single quotes) from string inputs
// before they are processed by the Supabase client.
const sanitizeStringInput = (input: string): string => {
  // Remove single quotes to prevent SQL injection attempts
  // This is a manual cleansing layer in addition to parameterized queries
  return input.replace(/'/g, "");
};

// ============================================
// SQL INJECTION PREVENTION - LAYER 2: Zod Schema Validation
// ============================================
// Lines 28-34: Zod schema validates data types, lengths, and required fields
// This ensures only properly structured data reaches the database
const studentSchema = z.object({
  fname: z.string().min(1, "First name is required").max(50),
  lname: z.string().min(1, "Last name is required").max(50),
  age: z.number().min(1).max(120),
  gpa: z.number().min(0).max(4),
  major_dept_id: z.number().min(1, "Department is required"),
});

type StudentFormData = z.infer<typeof studentSchema> & { student_id?: number };

const Students = () => {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentFormData | null>(null);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferStudent, setTransferStudent] = useState<{ id: number; name: string; currentMajor: string } | null>(null);
  const [newMajorId, setNewMajorId] = useState<string>("");
  const [formData, setFormData] = useState<StudentFormData>({
    fname: "",
    lname: "",
    age: 18,
    gpa: 0,
    major_dept_id: 1,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: students } = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("student")
        .select("*, department:major_dept_id(dept_name)")
        .order("student_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("department")
        .select("dept_id, dept_name")
        .order("dept_name");
      if (error) throw error;
      return data;
    },
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const createMutation = useMutation({
    mutationFn: async (data: Omit<StudentFormData, "student_id">) => {
      const { error } = await supabase.from("student").insert([
        {
          fname: data.fname,
          lname: data.lname,
          age: data.age,
          gpa: data.gpa,
          major_dept_id: data.major_dept_id,
        }
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["student-report"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Student created successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create student: " + error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: StudentFormData) => {
      const { student_id, ...updateData } = data;
      const { error } = await supabase
        .from("student")
        .update(updateData)
        .eq("student_id", student_id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["student-report"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Student updated successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update student: " + error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (studentId: number) => {
      const { error } = await supabase.from("student").delete().eq("student_id", studentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Student deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete student: " + error.message);
    },
  });

  // PHASE 2: ATOMIC TRANSACTION - Transfer Major Mutation
  const transferMajorMutation = useMutation({
    mutationFn: async ({ studentId, newMajorDeptId }: { studentId: number; newMajorDeptId: number }) => {
      const { data, error } = await supabase.functions.invoke('transfer-major', {
        body: { studentId, newMajorDeptId }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["student-report"] });
      toast.success("Major transferred successfully with full audit trail");
      setTransferDialogOpen(false);
      setTransferStudent(null);
      setNewMajorId("");
    },
    onError: (error) => {
      toast.error("Failed to transfer major: " + error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      fname: "",
      lname: "",
      age: 18,
      gpa: 0,
      major_dept_id: 1,
    });
    setEditingStudent(null);
    setIsFormOpen(false);
    setErrors({});
  };

  const handleEdit = (student: any) => {
    setEditingStudent({
      student_id: student.student_id,
      fname: student.fname,
      lname: student.lname,
      age: student.age,
      gpa: parseFloat(student.gpa),
      major_dept_id: student.major_dept_id,
    });
    setFormData({
      student_id: student.student_id,
      fname: student.fname,
      lname: student.lname,
      age: student.age,
      gpa: parseFloat(student.gpa),
      major_dept_id: student.major_dept_id,
    });
    setIsFormOpen(true);
  };

  // ============================================
  // SQL INJECTION PREVENTION - Validation Flow
  // ============================================
  // Step 1: Manual cleansing removes dangerous characters (sanitizeStringInput)
  // Step 2: Zod schema validates structure and types (studentSchema.parse)
  // Step 3: Supabase client uses parameterized queries (automatic)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      // LAYER 1: Manual cleansing - Remove single quotes from string inputs
      const cleansedData = {
        ...formData,
        fname: sanitizeStringInput(formData.fname),  // Manual cleansing on First Name
        lname: sanitizeStringInput(formData.lname),  // Manual cleansing on Last Name
      };

      // LAYER 2: Zod validation - Validates types, lengths, and required fields (Lines 28-34)
      const validatedData = studentSchema.parse(cleansedData);
      
      // LAYER 3: Supabase parameterized queries (automatic in mutations)
      if (editingStudent) {
        updateMutation.mutate({ ...validatedData, student_id: editingStudent.student_id });
      } else {
        createMutation.mutate(validatedData);
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(newErrors);
      }
    }
  };

  const handleTransferClick = (student: any) => {
    setTransferStudent({
      id: student.student_id,
      name: `${student.fname} ${student.lname}`,
      currentMajor: student.department?.dept_name || "Unknown"
    });
    setTransferDialogOpen(true);
  };

  const handleTransferSubmit = () => {
    if (!transferStudent || !newMajorId) {
      toast.error("Please select a new major");
      return;
    }
    transferMajorMutation.mutate({
      studentId: transferStudent.id,
      newMajorDeptId: parseInt(newMajorId)
    });
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Student Manager</h1>
          <p className="text-muted-foreground">Create, update, and delete student records</p>
        </div>
        {!isFormOpen && (
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Student
          </Button>
        )}
      </div>

      {isFormOpen && (
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{editingStudent ? "Edit Student" : "Add New Student"}</CardTitle>
                <CardDescription>
                  {editingStudent ? "Update student information" : "Enter new student details"}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={resetForm}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fname">First Name</Label>
                  <Input
                    id="fname"
                    value={formData.fname}
                    onChange={(e) => setFormData({ ...formData, fname: e.target.value })}
                    placeholder="John"
                  />
                  {errors.fname && <p className="text-sm text-destructive">{errors.fname}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lname">Last Name</Label>
                  <Input
                    id="lname"
                    value={formData.lname}
                    onChange={(e) => setFormData({ ...formData, lname: e.target.value })}
                    placeholder="Doe"
                  />
                  {errors.lname && <p className="text-sm text-destructive">{errors.lname}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) })}
                    min="1"
                    max="120"
                  />
                  {errors.age && <p className="text-sm text-destructive">{errors.age}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gpa">GPA</Label>
                  <Input
                    id="gpa"
                    type="number"
                    step="0.01"
                    value={formData.gpa}
                    onChange={(e) => setFormData({ ...formData, gpa: parseFloat(e.target.value) })}
                    min="0"
                    max="4"
                  />
                  {errors.gpa && <p className="text-sm text-destructive">{errors.gpa}</p>}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="major_dept_id">Major Department</Label>
                  <Select
                    value={formData.major_dept_id.toString()}
                    onValueChange={(value) =>
                      setFormData({ ...formData, major_dept_id: parseInt(value) })
                    }
                  >
                    <SelectTrigger id="major_dept_id">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments?.map((dept) => (
                        <SelectItem key={dept.dept_id} value={dept.dept_id.toString()}>
                          {dept.dept_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.major_dept_id && (
                    <p className="text-sm text-destructive">{errors.major_dept_id}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingStudent ? "Update Student" : "Create Student"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>All Students</CardTitle>
          <CardDescription>View and manage all registered students</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>GPA</TableHead>
                  <TableHead>Major</TableHead>
                  <TableHead>Enrolled</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students?.map((student) => (
                  <TableRow key={student.student_id}>
                    <TableCell className="font-medium">{student.student_id}</TableCell>
                    <TableCell>
                      {student.fname} {student.lname}
                    </TableCell>
                    <TableCell>{student.age}</TableCell>
                    <TableCell>{parseFloat(String(student.gpa)).toFixed(2)}</TableCell>
                    <TableCell>{student.department?.dept_name}</TableCell>
                    <TableCell>{new Date(student.enroll_date).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleTransferClick(student)}
                          title="Transfer Major (Transaction Demo)"
                        >
                          <ArrowRightLeft className="h-4 w-4 text-primary" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(student)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(Number(student.student_id))}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* PHASE 2: Transfer Major Dialog - Demonstrates Atomic Transaction */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Student Major</DialogTitle>
            <DialogDescription>
              This operation demonstrates an atomic database transaction. The student's major will be updated
              and logged in a single, all-or-nothing operation.
            </DialogDescription>
          </DialogHeader>
          {transferStudent && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Student</Label>
                <Input value={transferStudent.name} disabled />
              </div>
              <div className="space-y-2">
                <Label>Current Major</Label>
                <Input value={transferStudent.currentMajor} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-major">New Major</Label>
                <Select value={newMajorId} onValueChange={setNewMajorId}>
                  <SelectTrigger id="new-major">
                    <SelectValue placeholder="Select new major" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments?.map((dept) => (
                      <SelectItem key={dept.dept_id} value={dept.dept_id.toString()}>
                        {dept.dept_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-lg bg-muted p-4 text-sm">
                <p className="font-semibold mb-2">Transaction Details:</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>Updates student record (Step 1)</li>
                  <li>Creates audit log entry (Step 2)</li>
                  <li>Commits both or rolls back on error</li>
                  <li>Uses READ COMMITTED isolation level</li>
                </ul>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleTransferSubmit} disabled={!newMajorId || transferMajorMutation.isPending}>
              {transferMajorMutation.isPending ? "Processing..." : "Transfer Major"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Students;
