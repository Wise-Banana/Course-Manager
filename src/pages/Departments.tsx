import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, X } from "lucide-react";
import { z } from "zod";

const departmentSchema = z.object({
  dept_name: z.string().min(1, "Department name is required").max(100),
});

type DepartmentFormData = z.infer<typeof departmentSchema> & { dept_id?: number };

const Departments = () => {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentFormData | null>(null);
  const [formData, setFormData] = useState<DepartmentFormData>({
    dept_name: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("department")
        .select("*")
        .order("dept_id");
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Omit<DepartmentFormData, "dept_id">) => {
      const { error } = await supabase.from("department").insert([
        {
          dept_name: data.dept_name,
        }
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department created successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create department: " + error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: DepartmentFormData) => {
      const { dept_id, ...updateData } = data;
      const { error } = await supabase
        .from("department")
        .update(updateData)
        .eq("dept_id", dept_id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department updated successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update department: " + error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (deptId: number) => {
      const { error } = await supabase.from("department").delete().eq("dept_id", deptId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete department: " + error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      dept_name: "",
    });
    setEditingDepartment(null);
    setIsFormOpen(false);
    setErrors({});
  };

  const handleEdit = (department: any) => {
    setEditingDepartment({
      dept_id: department.dept_id,
      dept_name: department.dept_name,
    });
    setFormData({
      dept_id: department.dept_id,
      dept_name: department.dept_name,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      const validatedData = departmentSchema.parse(formData);
      if (editingDepartment) {
        updateMutation.mutate({ ...validatedData, dept_id: editingDepartment.dept_id });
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
          <h1 className="text-3xl font-bold text-foreground">Department Manager</h1>
          <p className="text-muted-foreground">Create, update, and delete department records</p>
        </div>
        {!isFormOpen && (
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Department
          </Button>
        )}
      </div>

      {isFormOpen && (
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{editingDepartment ? "Edit Department" : "Add New Department"}</CardTitle>
                <CardDescription>
                  {editingDepartment ? "Update department information" : "Enter new department details"}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={resetForm}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="dept_name">Department Name</Label>
                <Input
                  id="dept_name"
                  value={formData.dept_name}
                  onChange={(e) => setFormData({ ...formData, dept_name: e.target.value })}
                  placeholder="Computer Science"
                />
                {errors.dept_name && <p className="text-sm text-destructive">{errors.dept_name}</p>}
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingDepartment ? "Update Department" : "Create Department"}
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
          <CardTitle>All Departments</CardTitle>
          <CardDescription>View and manage all departments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Department Name</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {departments?.map((department) => (
                  <TableRow key={department.dept_id}>
                    <TableCell className="font-medium">{department.dept_id}</TableCell>
                    <TableCell>{department.dept_name}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(department)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(Number(department.dept_id))}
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

export default Departments;
