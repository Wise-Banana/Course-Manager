-- Phase 2: Create Database Function for Atomic Transaction

-- This function demonstrates a multi-step atomic transaction
-- with proper error handling and rollback capability
CREATE OR REPLACE FUNCTION public.transfer_student_major(
  p_student_id INTEGER,
  p_new_major_dept_id INTEGER
) 
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_major_dept_id INTEGER;
  v_log_id INTEGER;
BEGIN
  -- BEGIN TRANSACTION (implicit in function with exception handling)
  
  -- ACTION 1: Get current major and validate student exists
  SELECT major_dept_id INTO v_old_major_dept_id
  FROM student
  WHERE student_id = p_student_id;
  
  IF v_old_major_dept_id IS NULL THEN
    RAISE EXCEPTION 'Student with ID % not found', p_student_id;
  END IF;
  
  -- Validate new department exists
  IF NOT EXISTS (SELECT 1 FROM department WHERE dept_id = p_new_major_dept_id) THEN
    RAISE EXCEPTION 'Department with ID % not found', p_new_major_dept_id;
  END IF;
  
  -- ACTION 2: Update student's major (First critical operation)
  UPDATE student
  SET major_dept_id = p_new_major_dept_id
  WHERE student_id = p_student_id;
  
  -- ACTION 3: Log the transfer (Second critical operation for audit trail)
  INSERT INTO transfer_log (
    student_id,
    old_major_dept_id,
    new_major_dept_id,
    notes
  ) VALUES (
    p_student_id,
    v_old_major_dept_id,
    p_new_major_dept_id,
    'Major transfer completed via atomic transaction'
  )
  RETURNING log_id INTO v_log_id;
  
  -- ACTION 4: COMMIT (automatic if no exception)
  -- If any error occurs above, automatic ROLLBACK happens
  
  RETURN v_log_id;
  
EXCEPTION
  WHEN OTHERS THEN
    -- ACTION 4 (ERROR PATH): ROLLBACK (automatic)
    -- Re-raise the exception with context
    RAISE EXCEPTION 'Transaction failed and rolled back: %', SQLERRM;
END;
$$;

COMMENT ON FUNCTION public.transfer_student_major IS 'Atomically transfers a student to a new major with full audit logging. Demonstrates ACID transaction properties with automatic rollback on error.';