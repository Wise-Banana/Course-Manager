import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Users, BarChart3, BookOpen, GraduationCap } from "lucide-react";

const Dashboard = () => {
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [studentsRes, coursesRes, departmentsRes, facultyRes] = await Promise.all([
        supabase.from("student").select("*", { count: "exact", head: true }),
        supabase.from("course").select("*", { count: "exact", head: true }),
        supabase.from("department").select("*", { count: "exact", head: true }),
        supabase.from("faculty").select("*", { count: "exact", head: true }),
      ]);

      return {
        students: studentsRes.count || 0,
        courses: coursesRes.count || 0,
        departments: departmentsRes.count || 0,
        faculty: facultyRes.count || 0,
      };
    },
  });

  const { data: recentStudents } = useQuery({
    queryKey: ["recent-students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("student")
        .select("*, department:major_dept_id(dept_name)")
        .order("enroll_date", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          University Course Management System
        </h1>
        <p className="text-muted-foreground mt-2">
          Welcome to the comprehensive student and course management platform
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Total Students</CardDescription>
              <Users className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="text-4xl">{stats?.students || 0}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Total Courses</CardDescription>
              <BookOpen className="h-5 w-5 text-accent" />
            </div>
            <CardTitle className="text-4xl">{stats?.courses || 0}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Departments</CardDescription>
              <GraduationCap className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="text-4xl">{stats?.departments || 0}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Faculty Members</CardDescription>
              <Users className="h-5 w-5 text-accent" />
            </div>
            <CardTitle className="text-4xl">{stats?.faculty || 0}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage students and view reports</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              className="w-full justify-start"
              variant="outline"
              onClick={() => navigate("/students")}
            >
              <Users className="h-4 w-4 mr-2" />
              Manage Students (CRUD Operations)
            </Button>
            <Button
              className="w-full justify-start"
              variant="outline"
              onClick={() => navigate("/report")}
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              View Student Reports (Filter by Age/GPA)
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Recent Enrollments</CardTitle>
            <CardDescription>Latest students added to the system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentStudents?.map((student) => (
                <div
                  key={student.student_id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div>
                    <p className="font-medium">
                      {student.fname} {student.lname}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {student.department?.dept_name}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">GPA: {parseFloat(String(student.gpa)).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(student.enroll_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
        <CardHeader>
          <CardTitle>System Features</CardTitle>
          <CardDescription>Comprehensive course management capabilities</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              <span>Complete CRUD operations on student records with validation</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              <span>Dynamic department dropdowns populated from database</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              <span>Advanced filtering by age and GPA ranges using BETWEEN queries</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              <span>Real-time updates reflected across all views</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              <span>Secure parameterized queries preventing SQL injection</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
