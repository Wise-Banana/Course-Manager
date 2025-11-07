export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      course: {
        Row: {
          course_code: string
          course_id: number
          credits: number
          offered_by_dept_id: number
          taught_by_faculty_id: number | null
          title: string
        }
        Insert: {
          course_code: string
          course_id?: number
          credits: number
          offered_by_dept_id: number
          taught_by_faculty_id?: number | null
          title: string
        }
        Update: {
          course_code?: string
          course_id?: number
          credits?: number
          offered_by_dept_id?: number
          taught_by_faculty_id?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_offered_by_dept_id_fkey"
            columns: ["offered_by_dept_id"]
            isOneToOne: false
            referencedRelation: "department"
            referencedColumns: ["dept_id"]
          },
          {
            foreignKeyName: "course_taught_by_faculty_id_fkey"
            columns: ["taught_by_faculty_id"]
            isOneToOne: false
            referencedRelation: "faculty"
            referencedColumns: ["faculty_id"]
          },
        ]
      }
      department: {
        Row: {
          dept_id: number
          dept_name: string
        }
        Insert: {
          dept_id?: number
          dept_name: string
        }
        Update: {
          dept_id?: number
          dept_name?: string
        }
        Relationships: []
      }
      enrollment: {
        Row: {
          course_id: number
          grade: string | null
          student_id: number
        }
        Insert: {
          course_id: number
          grade?: string | null
          student_id: number
        }
        Update: {
          course_id?: number
          grade?: string | null
          student_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "course"
            referencedColumns: ["course_id"]
          },
          {
            foreignKeyName: "enrollment_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student"
            referencedColumns: ["student_id"]
          },
        ]
      }
      faculty: {
        Row: {
          dept_id: number
          faculty_id: number
          fname: string
          lname: string
        }
        Insert: {
          dept_id: number
          faculty_id?: number
          fname: string
          lname: string
        }
        Update: {
          dept_id?: number
          faculty_id?: number
          fname?: string
          lname?: string
        }
        Relationships: [
          {
            foreignKeyName: "faculty_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "department"
            referencedColumns: ["dept_id"]
          },
        ]
      }
      student: {
        Row: {
          age: number
          enroll_date: string
          fname: string
          gpa: number
          lname: string
          major_dept_id: number
          student_id: number
        }
        Insert: {
          age: number
          enroll_date?: string
          fname: string
          gpa: number
          lname: string
          major_dept_id: number
          student_id?: number
        }
        Update: {
          age?: number
          enroll_date?: string
          fname?: string
          gpa?: number
          lname?: string
          major_dept_id?: number
          student_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_major_dept_id_fkey"
            columns: ["major_dept_id"]
            isOneToOne: false
            referencedRelation: "department"
            referencedColumns: ["dept_id"]
          },
        ]
      }
      transfer_log: {
        Row: {
          log_id: number
          new_major_dept_id: number
          notes: string | null
          old_major_dept_id: number
          student_id: number
          transfer_date: string
        }
        Insert: {
          log_id?: number
          new_major_dept_id: number
          notes?: string | null
          old_major_dept_id: number
          student_id: number
          transfer_date?: string
        }
        Update: {
          log_id?: number
          new_major_dept_id?: number
          notes?: string | null
          old_major_dept_id?: number
          student_id?: number
          transfer_date?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      transfer_student_major: {
        Args: { p_new_major_dept_id: number; p_student_id: number }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
