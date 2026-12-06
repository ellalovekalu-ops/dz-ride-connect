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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          created_at: string
          customer_id: string
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          distance_km: number | null
          driver_id: string | null
          fare: number | null
          id: string
          payment_method: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_location: string
          status: string
          vehicle_id: string | null
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          destination: string
          destination_lat?: number | null
          destination_lng?: number | null
          distance_km?: number | null
          driver_id?: string | null
          fare?: number | null
          id?: string
          payment_method?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_location: string
          status?: string
          vehicle_id?: string | null
          vehicle_type: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          destination?: string
          destination_lat?: number | null
          destination_lng?: number | null
          distance_km?: number | null
          driver_id?: string | null
          fare?: number | null
          id?: string
          payment_method?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_location?: string
          status?: string
          vehicle_id?: string | null
          vehicle_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_assignments: {
        Row: {
          created_at: string
          driver_id: string
          id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          id?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_assignments_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_assignments_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_locations: {
        Row: {
          accuracy_m: number
          created_at: string
          driver_id: string
          is_online: boolean
          latitude: number
          longitude: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m: number
          created_at?: string
          driver_id: string
          is_online?: boolean
          latitude: number
          longitude: number
          updated_at?: string
        }
        Update: {
          accuracy_m?: number
          created_at?: string
          driver_id?: string
          is_online?: boolean
          latitude?: number
          longitude?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_locations_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_payout_accounts: {
        Row: {
          created_at: string
          driver_id: string
          paystack_subaccount_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          paystack_subaccount_code: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          paystack_subaccount_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_payout_accounts_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fare_change_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_per_km: number
          previous_per_km: number
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_per_km: number
          previous_per_km: number
          vehicle_type: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_per_km?: number
          previous_per_km?: number
          vehicle_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "fare_change_history_vehicle_type_fkey"
            columns: ["vehicle_type"]
            isOneToOne: false
            referencedRelation: "fare_settings"
            referencedColumns: ["vehicle_type"]
          },
        ]
      }
      fare_settings: {
        Row: {
          created_at: string
          per_km: number
          updated_at: string
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          per_km: number
          updated_at?: string
          vehicle_type: string
        }
        Update: {
          created_at?: string
          per_km?: number
          updated_at?: string
          vehicle_type?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_kobo: number
          booking_id: string
          created_at: string
          currency: string
          id: string
          mode: string
          paystack_access_code: string | null
          paystack_authorization_url: string | null
          paystack_reference: string
          paystack_transaction_id: number | null
          status: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          booking_id: string
          created_at?: string
          currency?: string
          id?: string
          mode: string
          paystack_access_code?: string | null
          paystack_authorization_url?: string | null
          paystack_reference: string
          paystack_transaction_id?: number | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          amount_kobo?: number
          booking_id?: string
          created_at?: string
          currency?: string
          id?: string
          mode?: string
          paystack_access_code?: string | null
          paystack_authorization_url?: string | null
          paystack_reference?: string
          paystack_transaction_id?: number | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          driver_license_number: string | null
          full_name: string | null
          id: string
          phone: string | null
          role: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_license_number?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          role?: string
          verification_status?: string
        }
        Update: {
          created_at?: string
          driver_license_number?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: string
          verification_status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          make: string | null
          model: string | null
          owner_id: string
          plate_number: string
          vehicle_type: string
          verification_status: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          make?: string | null
          model?: string | null
          owner_id: string
          plate_number: string
          vehicle_type: string
          verification_status?: string
          year?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          make?: string | null
          model?: string | null
          owner_id?: string
          plate_number?: string
          vehicle_type?: string
          verification_status?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_booking: {
        Args: { _booking_id: string }
        Returns: {
          created_at: string
          customer_id: string
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          distance_km: number | null
          driver_id: string | null
          fare: number | null
          id: string
          payment_method: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_location: string
          status: string
          vehicle_id: string | null
          vehicle_type: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_booking: {
        Args: { _booking_id: string }
        Returns: {
          created_at: string
          customer_id: string
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          distance_km: number | null
          driver_id: string | null
          fare: number | null
          id: string
          payment_method: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_location: string
          status: string
          vehicle_id: string | null
          vehicle_type: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_booking: {
        Args: { _booking_id: string }
        Returns: {
          created_at: string
          customer_id: string
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          distance_km: number | null
          driver_id: string | null
          fare: number | null
          id: string
          payment_method: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_location: string
          status: string
          vehicle_id: string | null
          vehicle_type: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      find_driver_by_phone: {
        Args: { _phone: string }
        Returns: {
          full_name: string
          id: string
        }[]
      }
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      save_fare_rates: {
        Args: { _bike: number; _car: number; _keke: number }
        Returns: undefined
      }
      start_booking: {
        Args: { _booking_id: string }
        Returns: {
          created_at: string
          customer_id: string
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          distance_km: number | null
          driver_id: string | null
          fare: number | null
          id: string
          payment_method: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_location: string
          status: string
          vehicle_id: string | null
          vehicle_type: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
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
    Enums: {},
  },
} as const
