// Generado desde el proyecto de Supabase (generate_typescript_types). No editar a mano:
// si cambia el esquema, volvé a generarlo.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      exercises: {
        Row: {
          created_at: string;
          id: string;
          muscle_group: string;
          name: string;
          rep_unit: string;
          slug: string;
          steps: string[];
          video_url: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          muscle_group: string;
          name: string;
          rep_unit?: string;
          slug: string;
          steps?: string[];
          video_url?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          muscle_group?: string;
          name?: string;
          rep_unit?: string;
          slug?: string;
          steps?: string[];
          video_url?: string | null;
        };
        Relationships: [];
      };
      routine_exercises: {
        Row: {
          exercise_id: string;
          position: number;
          reps: number;
          rest_seconds: number;
          routine_id: string;
          sets: number;
          weight_kg: number | null;
        };
        Insert: {
          exercise_id: string;
          position: number;
          reps: number;
          rest_seconds?: number;
          routine_id: string;
          sets: number;
          weight_kg?: number | null;
        };
        Update: {
          exercise_id?: string;
          position?: number;
          reps?: number;
          rest_seconds?: number;
          routine_id?: string;
          sets?: number;
          weight_kg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "routine_exercises_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "routine_exercises_routine_id_fkey";
            columns: ["routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["id"];
          },
        ];
      };
      routines: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          level: Database["public"]["Enums"]["training_level"];
          name: string;
          position: number;
          slug: string;
        };
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          level: Database["public"]["Enums"]["training_level"];
          name: string;
          position?: number;
          slug: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          level?: Database["public"]["Enums"]["training_level"];
          name?: string;
          position?: number;
          slug?: string;
        };
        Relationships: [];
      };
      set_logs: {
        Row: {
          created_at: string;
          exercise_id: string;
          id: string;
          reps: number;
          session_id: string;
          set_number: number;
          weight_kg: number | null;
        };
        Insert: {
          created_at?: string;
          exercise_id: string;
          id?: string;
          reps: number;
          session_id: string;
          set_number: number;
          weight_kg?: number | null;
        };
        Update: {
          created_at?: string;
          exercise_id?: string;
          id?: string;
          reps?: number;
          session_id?: string;
          set_number?: number;
          weight_kg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "set_logs_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "set_logs_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sessions: {
        Row: {
          completed_at: string | null;
          created_at: string;
          id: string;
          notes: string | null;
          routine_id: string;
          scheduled_date: string;
          status: Database["public"]["Enums"]["workout_status"];
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          routine_id: string;
          scheduled_date: string;
          status?: Database["public"]["Enums"]["workout_status"];
          user_id?: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          routine_id?: string;
          scheduled_date?: string;
          status?: Database["public"]["Enums"]["workout_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sessions_routine_id_fkey";
            columns: ["routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      exercise_progress: {
        Row: {
          day: string | null;
          exercise_id: string | null;
          exercise_name: string | null;
          max_reps: number | null;
          max_weight_kg: number | null;
          sets: number | null;
          volume_kg: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "set_logs_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      admin_delete_user: { Args: { target: string }; Returns: undefined };
      admin_list_users: {
        Args: never;
        Returns: {
          banned: boolean;
          created_at: string;
          email: string;
          id: string;
          is_admin: boolean;
          last_sign_in_at: string;
          last_workout: string;
          provider: string;
          sessions_done: number;
          sessions_pending: number;
        }[];
      };
      admin_set_admin: { Args: { make_admin: boolean; target: string }; Returns: undefined };
      admin_set_banned: { Args: { banned: boolean; target: string }; Returns: undefined };
      is_admin: { Args: never; Returns: boolean };
    };
    Enums: {
      training_level: "principiante" | "intermedio" | "pro";
      workout_status: "pendiente" | "hecho" | "salteado";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];
