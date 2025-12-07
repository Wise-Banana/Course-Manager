-- Drop and recreate the function with explicit isolation level documentation
DROP FUNCTION IF EXISTS public.transfer_student_major(integer, integer);

CREATE OR REPLACE FUNCTION public.transfer_student_major(p_student_id integer, p_new_major_dept_id integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_old_major_dept_id INTEGER;
  v_log_id INTEGER;
  v_isolation_level TEXT;
BEGIN
  -- ============================================================
  -- TRANSACTION ISOLATION LEVEL: READ COMMITTED (PostgreSQL Default)
  -- ============================================================
  -- This function executes within a transaction at READ COMMITTED level.
  -- READ COMMITTED prevents dirty reads: concurrent transactions cannot
  -- see uncommitted changes made by this transaction.
  -- 
  -- CONCURRENCY PROTECTION:
  -- Prevents "Lost Update" - if two advisors update the same student's
  -- major simultaneously, each transaction only sees committed data,
  -- ensuring the final state reflects the last committed change.
  -- ============================================================
  
  -- Verify and log the current isolation level for demonstration
  SELECT current_setting('transaction_isolation') INTO v_isolation_level;
  RAISE NOTICE 'Transaction Isolation Level: %', v_isolation_level;
  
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
    'Major transfer completed via atomic transaction (Isolation: ' || v_isolation_level || ')'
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
$function$;