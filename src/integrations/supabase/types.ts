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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      cameras: {
        Row: {
          ai_enabled: boolean
          brand: string
          channel: number | null
          code: string
          created_at: string
          id: string
          ip_address: string | null
          name: string
          nvr_id: string | null
          password: string | null
          snapshot_url: string | null
          status: string
          stream_url: string | null
          updated_at: string
          username: string | null
          zone: string
        }
        Insert: {
          ai_enabled?: boolean
          brand?: string
          channel?: number | null
          code: string
          created_at?: string
          id?: string
          ip_address?: string | null
          name: string
          nvr_id?: string | null
          password?: string | null
          snapshot_url?: string | null
          status?: string
          stream_url?: string | null
          updated_at?: string
          username?: string | null
          zone: string
        }
        Update: {
          ai_enabled?: boolean
          brand?: string
          channel?: number | null
          code?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          name?: string
          nvr_id?: string | null
          password?: string | null
          snapshot_url?: string | null
          status?: string
          stream_url?: string | null
          updated_at?: string
          username?: string | null
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "cameras_nvr_id_fkey"
            columns: ["nvr_id"]
            isOneToOne: false
            referencedRelation: "nvrs"
            referencedColumns: ["id"]
          },
        ]
      }
      detection_events: {
        Row: {
          camera_id: string | null
          confidence: number | null
          details: string | null
          id: string
          occurred_at: string
          payload: Json
          snapshot_url: string | null
          title: string
          type: string
          vehicle_id: string | null
          worker_id: string | null
        }
        Insert: {
          camera_id?: string | null
          confidence?: number | null
          details?: string | null
          id?: string
          occurred_at?: string
          payload?: Json
          snapshot_url?: string | null
          title: string
          type: string
          vehicle_id?: string | null
          worker_id?: string | null
        }
        Update: {
          camera_id?: string | null
          confidence?: number | null
          details?: string | null
          id?: string
          occurred_at?: string
          payload?: Json
          snapshot_url?: string | null
          title?: string
          type?: string
          vehicle_id?: string | null
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "detection_events_camera_id_fkey"
            columns: ["camera_id"]
            isOneToOne: false
            referencedRelation: "cameras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detection_events_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detection_events_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      material_events: {
        Row: {
          activity: string
          batch_code: string
          camera_id: string | null
          id: string
          material: string
          occurred_at: string
          quantity: number
          shift: string
          unit: string
          vehicle_id: string | null
        }
        Insert: {
          activity: string
          batch_code: string
          camera_id?: string | null
          id?: string
          material: string
          occurred_at?: string
          quantity: number
          shift?: string
          unit?: string
          vehicle_id?: string | null
        }
        Update: {
          activity?: string
          batch_code?: string
          camera_id?: string | null
          id?: string
          material?: string
          occurred_at?: string
          quantity?: number
          shift?: string
          unit?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "material_events_camera_id_fkey"
            columns: ["camera_id"]
            isOneToOne: false
            referencedRelation: "cameras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_events_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      nvrs: {
        Row: {
          base_url: string
          channels: number
          created_at: string
          id: string
          kind: string
          last_checked_at: string | null
          last_error: string | null
          name: string
          password: string | null
          status: string
          username: string | null
        }
        Insert: {
          base_url: string
          channels?: number
          created_at?: string
          id?: string
          kind?: string
          last_checked_at?: string | null
          last_error?: string | null
          name: string
          password?: string | null
          status?: string
          username?: string | null
        }
        Update: {
          base_url?: string
          channels?: number
          created_at?: string
          id?: string
          kind?: string
          last_checked_at?: string | null
          last_error?: string | null
          name?: string
          password?: string | null
          status?: string
          username?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          username: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          username: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          username?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          ai_model: string
          id: number
          keep_logs: boolean
          recording_destination: string
          recording_path: string
          retention_days: number
          save_snapshots: boolean
          updated_at: string
        }
        Insert: {
          ai_model?: string
          id?: number
          keep_logs?: boolean
          recording_destination?: string
          recording_path?: string
          retention_days?: number
          save_snapshots?: boolean
          updated_at?: string
        }
        Update: {
          ai_model?: string
          id?: number
          keep_logs?: boolean
          recording_destination?: string
          recording_path?: string
          retention_days?: number
          save_snapshots?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          created_at: string
          id: string
          plate: string
          purpose: string
          status: string
          type: string
          vendor: string
        }
        Insert: {
          created_at?: string
          id?: string
          plate: string
          purpose: string
          status?: string
          type: string
          vendor: string
        }
        Update: {
          created_at?: string
          id?: string
          plate?: string
          purpose?: string
          status?: string
          type?: string
          vendor?: string
        }
        Relationships: []
      }
      workers: {
        Row: {
          created_at: string
          id: string
          name: string
          reference_photo: string | null
          role: string
          shift: string
          status: string
          worker_code: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          reference_photo?: string | null
          role: string
          shift?: string
          status?: string
          worker_code: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          reference_photo?: string | null
          role?: string
          shift?: string
          status?: string
          worker_code?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "operator" | "viewer"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "operator", "viewer"],
    },
  },
} as const
