import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search } from "lucide-react";

const Report = () => {
  const [filters, setFilters] = useState({
    minAge: "",
    maxAge: "",
    minGPA: "",
    maxGPA: "",
    majorDeptId: "all",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    minAge: "",
    maxAge: "",
    minGPA: "",
    maxGPA: "",
    majorDeptId: "all",
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("department")
        .select("*")
        .order("dept_name");
      if (error) throw error;
      return data;
    },
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
  });

  const { data: students, isLoading } = useQuery({
    queryKey: ["student-report", appliedFilters],
    queryFn: async () => {
      let query = supabase
        .from("student")
        .select("*, department:major_dept_id(dept_name)")
        .order("student_id");

      // Apply age filters
      if (appliedFilters.minAge && appliedFilters.maxAge) {
        query = query.gte("age", parseInt(appliedFilters.minAge));
        query = query.lte("age", parseInt(appliedFilters.maxAge));
      }

      // Apply GPA filters
      if (appliedFilters.minGPA && appliedFilters.maxGPA) {
        query = query.gte("gpa", parseFloat(appliedFilters.minGPA));
        query = query.lte("gpa", parseFloat(appliedFilters.maxGPA));
      }

      // Apply Major filter
      if (appliedFilters.majorDeptId && appliedFilters.majorDeptId !== "all") {
        query = query.eq("major_dept_id", parseInt(appliedFilters.majorDeptId));
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: true,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedFilters(filters);
  };

  const handleReset = () => {
    setFilters({
      minAge: "",
      maxAge: "",
      minGPA: "",
      maxGPA: "",
      majorDeptId: "all",
    });
    setAppliedFilters({
      minAge: "",
      maxAge: "",
      minGPA: "",
      maxGPA: "",
      majorDeptId: "all",
    });
  };

  const averageGPA = students?.length
    ? (students.reduce((sum, s) => sum + parseFloat(String(s.gpa)), 0) / students.length).toFixed(2)
    : "0.00";

  const averageAge = students?.length
    ? (students.reduce((sum, s) => sum + Number(s.age), 0) / students.length).toFixed(1)
    : "0";

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Student Report</h1>
        <p className="text-muted-foreground">Filter and analyze student data by age and GPA ranges</p>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Filter Criteria</CardTitle>
          <CardDescription>
            Enter age, GPA ranges, and major to filter student records
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minAge">Min Age</Label>
                <Input
                  id="minAge"
                  type="number"
                  value={filters.minAge}
                  onChange={(e) => setFilters({ ...filters, minAge: e.target.value })}
                  placeholder="18"
                  min="1"
                  max="120"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxAge">Max Age</Label>
                <Input
                  id="maxAge"
                  type="number"
                  value={filters.maxAge}
                  onChange={(e) => setFilters({ ...filters, maxAge: e.target.value })}
                  placeholder="25"
                  min="1"
                  max="120"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minGPA">Min GPA</Label>
                <Input
                  id="minGPA"
                  type="number"
                  step="0.01"
                  value={filters.minGPA}
                  onChange={(e) => setFilters({ ...filters, minGPA: e.target.value })}
                  placeholder="0.00"
                  min="0"
                  max="4"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxGPA">Max GPA</Label>
                <Input
                  id="maxGPA"
                  type="number"
                  step="0.01"
                  value={filters.maxGPA}
                  onChange={(e) => setFilters({ ...filters, maxGPA: e.target.value })}
                  placeholder="4.00"
                  min="0"
                  max="4"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="major">Filter by Major</Label>
                <Select
                  value={filters.majorDeptId}
                  onValueChange={(value) => setFilters({ ...filters, majorDeptId: value })}
                >
                  <SelectTrigger id="major">
                    <SelectValue placeholder="All Majors" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Majors</SelectItem>
                    {departments?.map((dept) => (
                      <SelectItem key={dept.dept_id} value={String(dept.dept_id)}>
                        {dept.dept_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit">
                <Search className="h-4 w-4 mr-2" />
                Apply Filters
              </Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Students</CardDescription>
            <CardTitle className="text-4xl">{students?.length || 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Average GPA</CardDescription>
            <CardTitle className="text-4xl">{averageGPA}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Average Age</CardDescription>
            <CardTitle className="text-4xl">{averageAge}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Filtered Results</CardTitle>
          <CardDescription>
            {students?.length
              ? `Showing ${students.length} student${students.length !== 1 ? "s" : ""}`
              : "No students match the current filters"}
          </CardDescription>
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : students?.length ? (
                  students.map((student) => (
                    <TableRow key={student.student_id}>
                      <TableCell className="font-medium">{student.student_id}</TableCell>
                      <TableCell>
                        {student.fname} {student.lname}
                      </TableCell>
                      <TableCell>{student.age}</TableCell>
                      <TableCell>{parseFloat(String(student.gpa)).toFixed(2)}</TableCell>
                      <TableCell>{student.department?.dept_name}</TableCell>
                      <TableCell>{new Date(student.enroll_date).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No students found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Report;
