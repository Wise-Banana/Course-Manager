-- Phase 1: Performance Enhancement - Create Indexes

-- Composite index on Student table for optimized report filtering
-- This B-tree index speeds up queries filtering by major, GPA, and age
CREATE INDEX idx_student_report_filter 
ON public.student (major_dept_id, gpa, age);

-- Index on Department name for optimized dropdown population and ordering
CREATE INDEX idx_department_name 
ON public.department (dept_name);

-- Phase 2: Transaction Support - Create Transfer Log Table

-- Create transfer_log table to demonstrate multi-step atomic transactions
CREATE TABLE public.transfer_log (
  log_id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL,
  old_major_dept_id INTEGER NOT NULL,
  new_major_dept_id INTEGER NOT NULL,
  transfer_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT
);

-- Enable Row Level Security on transfer_log
ALTER TABLE public.transfer_log ENABLE ROW LEVEL SECURITY;

-- Allow public read access to transfer logs
CREATE POLICY "Allow public read access on transfer_log" 
ON public.transfer_log 
FOR SELECT 
USING (true);

-- Allow public insert on transfer_log
CREATE POLICY "Allow public insert on transfer_log" 
ON public.transfer_log 
FOR INSERT 
WITH CHECK (true);

-- Create index on transfer_log for student lookup
CREATE INDEX idx_transfer_log_student 
ON public.transfer_log (student_id);

COMMENT ON TABLE public.transfer_log IS 'Logs all student major transfer operations for audit trail and transaction demonstration';
COMMENT ON INDEX idx_student_report_filter IS 'Composite index optimizing Student Report WHERE clauses on major, GPA, and age';
COMMENT ON INDEX idx_department_name IS 'Index optimizing Department dropdown queries and sorting';