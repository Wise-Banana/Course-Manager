-- Create Department table
CREATE TABLE public.department (
  dept_id SERIAL PRIMARY KEY,
  dept_name VARCHAR(100) NOT NULL UNIQUE
);

-- Create Faculty table
CREATE TABLE public.faculty (
  faculty_id SERIAL PRIMARY KEY,
  fname VARCHAR(50) NOT NULL,
  lname VARCHAR(50) NOT NULL,
  dept_id INTEGER NOT NULL REFERENCES public.department(dept_id) ON DELETE CASCADE
);

-- Create Student table
CREATE TABLE public.student (
  student_id SERIAL PRIMARY KEY,
  fname VARCHAR(50) NOT NULL,
  lname VARCHAR(50) NOT NULL,
  age INTEGER NOT NULL CHECK (age > 0 AND age < 120),
  gpa DECIMAL(3,2) NOT NULL CHECK (gpa >= 0.0 AND gpa <= 4.0),
  enroll_date DATE NOT NULL DEFAULT CURRENT_DATE,
  major_dept_id INTEGER NOT NULL REFERENCES public.department(dept_id) ON DELETE RESTRICT
);

-- Create Course table
CREATE TABLE public.course (
  course_id SERIAL PRIMARY KEY,
  course_code VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0),
  taught_by_faculty_id INTEGER REFERENCES public.faculty(faculty_id) ON DELETE SET NULL,
  offered_by_dept_id INTEGER NOT NULL REFERENCES public.department(dept_id) ON DELETE CASCADE
);

-- Create Enrollment table (composite PK)
CREATE TABLE public.enrollment (
  student_id INTEGER NOT NULL REFERENCES public.student(student_id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES public.course(course_id) ON DELETE CASCADE,
  grade VARCHAR(2),
  PRIMARY KEY (student_id, course_id)
);

-- Enable Row Level Security on all tables
ALTER TABLE public.department ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no authentication required for this app)
CREATE POLICY "Allow public read access on department" ON public.department FOR SELECT USING (true);
CREATE POLICY "Allow public insert on department" ON public.department FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on department" ON public.department FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on department" ON public.department FOR DELETE USING (true);

CREATE POLICY "Allow public read access on faculty" ON public.faculty FOR SELECT USING (true);
CREATE POLICY "Allow public insert on faculty" ON public.faculty FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on faculty" ON public.faculty FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on faculty" ON public.faculty FOR DELETE USING (true);

CREATE POLICY "Allow public read access on student" ON public.student FOR SELECT USING (true);
CREATE POLICY "Allow public insert on student" ON public.student FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on student" ON public.student FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on student" ON public.student FOR DELETE USING (true);

CREATE POLICY "Allow public read access on course" ON public.course FOR SELECT USING (true);
CREATE POLICY "Allow public insert on course" ON public.course FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on course" ON public.course FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on course" ON public.course FOR DELETE USING (true);

CREATE POLICY "Allow public read access on enrollment" ON public.enrollment FOR SELECT USING (true);
CREATE POLICY "Allow public insert on enrollment" ON public.enrollment FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on enrollment" ON public.enrollment FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on enrollment" ON public.enrollment FOR DELETE USING (true);

-- Seed Department data
INSERT INTO public.department (dept_name) VALUES
  ('Computer Science'),
  ('Mathematics'),
  ('Physics'),
  ('Biology'),
  ('Chemistry'),
  ('English Literature'),
  ('History');

-- Seed Faculty data
INSERT INTO public.faculty (fname, lname, dept_id) VALUES
  ('Alice', 'Johnson', 1),
  ('Bob', 'Smith', 1),
  ('Carol', 'Williams', 2),
  ('David', 'Brown', 3),
  ('Emma', 'Davis', 4),
  ('Frank', 'Miller', 5),
  ('Grace', 'Wilson', 6),
  ('Henry', 'Moore', 7);

-- Seed Course data
INSERT INTO public.course (course_code, title, credits, taught_by_faculty_id, offered_by_dept_id) VALUES
  ('CS101', 'Introduction to Programming', 3, 1, 1),
  ('CS201', 'Data Structures', 4, 2, 1),
  ('CS348', 'Database Management', 4, 1, 1),
  ('MATH101', 'Calculus I', 4, 3, 2),
  ('MATH201', 'Linear Algebra', 3, 3, 2),
  ('PHYS101', 'General Physics', 4, 4, 3),
  ('BIO101', 'Introduction to Biology', 3, 5, 4),
  ('CHEM101', 'General Chemistry', 4, 6, 5),
  ('ENG201', 'American Literature', 3, 7, 6),
  ('HIST101', 'World History', 3, 8, 7);

-- Seed Student data with varied ages and GPAs for testing filters
INSERT INTO public.student (fname, lname, age, gpa, enroll_date, major_dept_id) VALUES
  ('John', 'Doe', 19, 3.75, '2023-09-01', 1),
  ('Jane', 'Smith', 20, 3.92, '2023-09-01', 1),
  ('Michael', 'Johnson', 21, 3.45, '2022-09-01', 2),
  ('Emily', 'Williams', 18, 3.88, '2024-01-15', 1),
  ('David', 'Brown', 22, 2.95, '2021-09-01', 3),
  ('Sarah', 'Davis', 19, 3.67, '2023-09-01', 4),
  ('James', 'Miller', 20, 3.21, '2023-01-15', 5),
  ('Lisa', 'Wilson', 23, 3.99, '2020-09-01', 2),
  ('Robert', 'Moore', 21, 3.54, '2022-01-15', 1),
  ('Jessica', 'Taylor', 19, 3.81, '2023-09-01', 6);

-- Seed Enrollment data
INSERT INTO public.enrollment (student_id, course_id, grade) VALUES
  (1, 1, 'A'),
  (1, 2, 'A-'),
  (2, 1, 'A+'),
  (2, 3, 'A'),
  (3, 4, 'B+'),
  (3, 5, 'B'),
  (4, 1, 'A'),
  (5, 6, 'C+'),
  (6, 7, 'A-'),
  (7, 8, 'B'),
  (8, 4, 'A+'),
  (8, 5, 'A'),
  (9, 2, 'B+'),
  (10, 9, 'A-');