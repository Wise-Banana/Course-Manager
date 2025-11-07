import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { studentId, newMajorDeptId } = await req.json();

    if (!studentId || !newMajorDeptId) {
      return new Response(
        JSON.stringify({ error: 'studentId and newMajorDeptId are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for transaction support
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // PHASE 2: ATOMIC TRANSACTION DEMONSTRATION
    // Execute multi-step operation as a single atomic transaction
    // Isolation Level: READ COMMITTED (PostgreSQL default)
    // This prevents lost updates and ensures data consistency
    
    const { data, error } = await supabase.rpc('transfer_student_major', {
      p_student_id: studentId,
      p_new_major_dept_id: newMajorDeptId
    });

    if (error) {
      console.error('Transaction error:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to transfer major', details: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Major transferred successfully',
        logId: data
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});