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

const courseSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  course_code: z.string().min(1, "Course code is required").max(20),
  credits: z.number().min(1).max(10),
  offered_by_dept_id: z.number().min(1, "Department is required"),
  taught_by_faculty_id: z.number().nullable(),
});

type CourseFormData = z.infer<typeof courseSchema> & { course_id?: number };

const Courses = () => {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseFormData | null>(null);
  const [formData, setFormData] = useState<CourseFormData>({
    title: "",
    course_code: "",
    credits: 3,
    offered_by_dept_id: 1,
    taught_by_faculty_id: null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: courses } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course")
        .select(`
          *,
          department:offered_by_dept_id(dept_name),
          faculty:taught_by_faculty_id(fname, lname)
        `)
        .order("course_id");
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

  const { data: faculty } = useQuery({
    queryKey: ["faculty"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faculty")
        .select("faculty_id, fname, lname")
        .order("lname");
      if (error) throw error;
      return data;
    },
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const createMutation = useMutation({
    mutationFn: async (data: Omit<CourseFormData, "course_id">) => {
      const { error } = await supabase.from("course").insert([
        {
          title: data.title,
          course_code: data.course_code,
          credits: data.credits,
          offered_by_dept_id: data.offered_by_dept_id,
          taught_by_faculty_id: data.taught_by_faculty_id,
        }
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      toast.success("Course created successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create course: " + error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      const { course_id, ...updateData } = data;
      const { error } = await supabase
        .from("course")
        .update(updateData)
        .eq("course_id", course_id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["faculty"] });
      toast.success("Course updated successfully");
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update course: " + error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (courseId: number) => {
      const { error } = await supabase.from("course").delete().eq("course_id", courseId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Course deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete course: " + error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      course_code: "",
      credits: 3,
      offered_by_dept_id: 1,
      taught_by_faculty_id: null,
    });
    setEditingCourse(null);
    setIsFormOpen(false);
    setErrors({});
  };

  const handleEdit = (course: any) => {
    setEditingCourse({
      course_id: course.course_id,
      title: course.title,
      course_code: course.course_code,
      credits: course.credits,
      offered_by_dept_id: course.offered_by_dept_id,
      taught_by_faculty_id: course.taught_by_faculty_id,
    });
    setFormData({
      course_id: course.course_id,
      title: course.title,
      course_code: course.course_code,
      credits: course.credits,
      offered_by_dept_id: course.offered_by_dept_id,
      taught_by_faculty_id: course.taught_by_faculty_id,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      const validatedData = courseSchema.parse(formData);
      if (editingCourse) {
        updateMutation.mutate({ ...validatedData, course_id: editingCourse.course_id });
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
          <h1 className="text-3xl font-bold text-foreground">Course Manager</h1>
          <p className="text-muted-foreground">Create, update, and delete course records</p>
        </div>
        {!isFormOpen && (
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Course
          </Button>
        )}
      </div>

      {isFormOpen && (
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{editingCourse ? "Edit Course" : "Add New Course"}</CardTitle>
                <CardDescription>
                  {editingCourse ? "Update course information" : "Enter new course details"}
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
                  <Label htmlFor="title">Course Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Introduction to Computer Science"
                  />
                  {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="course_code">Course Code</Label>
                  <Input
                    id="course_code"
                    value={formData.course_code}
                    onChange={(e) => setFormData({ ...formData, course_code: e.target.value })}
                    placeholder="CS101"
                  />
                  {errors.course_code && <p className="text-sm text-destructive">{errors.course_code}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="credits">Credits</Label>
                  <Input
                    id="credits"
                    type="number"
                    value={formData.credits}
                    onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) })}
                    min="1"
                    max="10"
                  />
                  {errors.credits && <p className="text-sm text-destructive">{errors.credits}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="offered_by_dept_id">Offered By Department</Label>
                  <Select
                    value={formData.offered_by_dept_id.toString()}
                    onValueChange={(value) =>
                      setFormData({ ...formData, offered_by_dept_id: parseInt(value) })
                    }
                  >
                    <SelectTrigger id="offered_by_dept_id">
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
                  {errors.offered_by_dept_id && (
                    <p className="text-sm text-destructive">{errors.offered_by_dept_id}</p>
                  )}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="taught_by_faculty_id">Taught By (Optional)</Label>
                  <Select
                    value={formData.taught_by_faculty_id?.toString() || "none"}
                    onValueChange={(value) =>
                      setFormData({ 
                        ...formData, 
                        taught_by_faculty_id: value === "none" ? null : parseInt(value) 
                      })
                    }
                  >
                    <SelectTrigger id="taught_by_faculty_id">
                      <SelectValue placeholder="Select faculty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not Assigned</SelectItem>
                      {faculty?.map((f) => (
                        <SelectItem key={f.faculty_id} value={f.faculty_id.toString()}>
                          {f.fname} {f.lname}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.taught_by_faculty_id && (
                    <p className="text-sm text-destructive">{errors.taught_by_faculty_id}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingCourse ? "Update Course" : "Create Course"}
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
          <CardTitle>All Courses</CardTitle>
          <CardDescription>View and manage all courses</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Credits</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Faculty</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {courses?.map((course) => (
                  <TableRow key={course.course_id}>
                    <TableCell className="font-medium">{course.course_id}</TableCell>
                    <TableCell>{course.course_code}</TableCell>
                    <TableCell>{course.title}</TableCell>
                    <TableCell>{course.credits}</TableCell>
                    <TableCell>{course.department?.dept_name}</TableCell>
                    <TableCell>
                      {course.faculty ? `${course.faculty.fname} ${course.faculty.lname}` : "Unassigned"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(course)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(Number(course.course_id))}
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

export default Courses;
