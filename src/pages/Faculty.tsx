import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, X } from "lucide-react";
import { z } from "zod";

const facultySchema = z.object({
  fname: z.string().min(1, "First name is required").max(50),
  lname: z.string().min(1, "Last name is required").max(50),
  dept_id: z.number().min(1, "Department is required"),
});

type FacultyFormData = z.infer<typeof facultySchema> & { faculty_id?: number };

const Faculty = () => {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<FacultyFormData | null>(null);
  const [formData, setFormData] = useState<FacultyFormData>({
    fname: "",
    lname: "",
    dept_id: 1,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: faculty } = useQuery({
    queryKey: ["faculty"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faculty")
        .select("*, department:dept_id(dept_name)")
        .order("faculty_id");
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
    mutationFn: async (data: Omit<FacultyFormData, "faculty_id">) => {
      const { error } = await supabase.from("faculty").insert([
        {
          fname: data.fname,
          lname: data.lname,
          dept_id: data.dept_id,
        }
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Faculty member created successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create faculty member: " + error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: FacultyFormData) => {
      const { faculty_id, ...updateData } = data;
      const { error } = await supabase
        .from("faculty")
        .update(updateData)
        .eq("faculty_id", faculty_id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Faculty member updated successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update faculty member: " + error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (facultyId: number) => {
      const { error } = await supabase.from("faculty").delete().eq("faculty_id", facultyId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      toast.success("Faculty member deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete faculty member: " + error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      fname: "",
      lname: "",
      dept_id: 1,
    });
    setEditingFaculty(null);
    setIsFormOpen(false);
    setErrors({});
  };

  const handleEdit = (facultyMember: any) => {
    setEditingFaculty({
      faculty_id: facultyMember.faculty_id,
      fname: facultyMember.fname,
      lname: facultyMember.lname,
      dept_id: facultyMember.dept_id,
    });
    setFormData({
      faculty_id: facultyMember.faculty_id,
      fname: facultyMember.fname,
      lname: facultyMember.lname,
      dept_id: facultyMember.dept_id,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      const validatedData = facultySchema.parse(formData);
      if (editingFaculty) {
        updateMutation.mutate({ ...validatedData, faculty_id: editingFaculty.faculty_id });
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

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Faculty Manager</h1>
          <p className="text-muted-foreground">Create, update, and delete faculty records</p>
        </div>
        {!isFormOpen && (
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Faculty
          </Button>
        )}
      </div>

      {isFormOpen && (
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{editingFaculty ? "Edit Faculty" : "Add New Faculty"}</CardTitle>
                <CardDescription>
                  {editingFaculty ? "Update faculty information" : "Enter new faculty details"}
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
                    placeholder="Jane"
                  />
                  {errors.fname && <p className="text-sm text-destructive">{errors.fname}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lname">Last Name</Label>
                  <Input
                    id="lname"
                    value={formData.lname}
                    onChange={(e) => setFormData({ ...formData, lname: e.target.value })}
                    placeholder="Smith"
                  />
                  {errors.lname && <p className="text-sm text-destructive">{errors.lname}</p>}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="dept_id">Department</Label>
                  <Select
                    value={formData.dept_id.toString()}
                    onValueChange={(value) =>
                      setFormData({ ...formData, dept_id: parseInt(value) })
                    }
                  >
                    <SelectTrigger id="dept_id">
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
                  {errors.dept_id && (
                    <p className="text-sm text-destructive">{errors.dept_id}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingFaculty ? "Update Faculty" : "Create Faculty"}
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
          <CardTitle>All Faculty</CardTitle>
          <CardDescription>View and manage all faculty members</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {faculty?.map((facultyMember) => (
                  <TableRow key={facultyMember.faculty_id}>
                    <TableCell className="font-medium">{facultyMember.faculty_id}</TableCell>
                    <TableCell>
                      {facultyMember.fname} {facultyMember.lname}
                    </TableCell>
                    <TableCell>{facultyMember.department?.dept_name}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(facultyMember)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(Number(facultyMember.faculty_id))}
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
    </div>
  );
};

export default Faculty;
