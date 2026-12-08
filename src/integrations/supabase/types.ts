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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      access_logs: {
        Row: {
          created_at: string
          event_type: string
          hospital_id: string | null
          id: string
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string
          hospital_id?: string | null
          id?: string
          patient_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          hospital_id?: string | null
          id?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_logs_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      care_item_logs: {
        Row: {
          actual_at: string | null
          care_item_id: string
          created_at: string
          created_by: string
          hospital_id: string
          id: string
          note: string | null
          patient_id: string
          schedule_id: string | null
          scheduled_for: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          actual_at?: string | null
          care_item_id: string
          created_at?: string
          created_by?: string
          hospital_id: string
          id?: string
          note?: string | null
          patient_id: string
          schedule_id?: string | null
          scheduled_for: string
          status: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          actual_at?: string | null
          care_item_id?: string
          created_at?: string
          created_by?: string
          hospital_id?: string
          id?: string
          note?: string | null
          patient_id?: string
          schedule_id?: string | null
          scheduled_for?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_item_logs_care_item_id_fkey"
            columns: ["care_item_id"]
            isOneToOne: false
            referencedRelation: "care_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_item_logs_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_item_logs_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "care_item_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      care_item_schedules: {
        Row: {
          care_item_id: string
          created_at: string
          created_by: string
          fixed_time: string | null
          hospital_id: string
          id: string
          interval_hours: number | null
          is_active: boolean
          patient_id: string
          timezone: string
          updated_at: string
          updated_by: string | null
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          care_item_id: string
          created_at?: string
          created_by?: string
          fixed_time?: string | null
          hospital_id: string
          id?: string
          interval_hours?: number | null
          is_active?: boolean
          patient_id: string
          timezone?: string
          updated_at?: string
          updated_by?: string | null
          weekdays?: number[]
        }
        Update: {
          care_item_id?: string
          created_at?: string
          created_by?: string
          fixed_time?: string | null
          hospital_id?: string
          id?: string
          interval_hours?: number | null
          is_active?: boolean
          patient_id?: string
          timezone?: string
          updated_at?: string
          updated_by?: string | null
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "care_item_schedules_care_item_id_fkey"
            columns: ["care_item_id"]
            isOneToOne: false
            referencedRelation: "care_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_item_schedules_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      care_items: {
        Row: {
          care_plan_id: string
          continuous_use: boolean
          created_at: string
          created_by: string
          dose: string | null
          end_date: string | null
          hospital_id: string
          id: string
          instructions: string | null
          item_type: string
          location: string | null
          material: string | null
          module_id: string | null
          patient_id: string
          route: string | null
          start_date: string
          status: string
          title: string
          updated_at: string
          updated_by: string | null
          warning_signs: string | null
        }
        ComputedFields: never
        Insert: {
          care_plan_id: string
          continuous_use?: boolean
          created_at?: string
          created_by?: string
          dose?: string | null
          end_date?: string | null
          hospital_id: string
          id?: string
          instructions?: string | null
          item_type: string
          location?: string | null
          material?: string | null
          module_id?: string | null
          patient_id: string
          route?: string | null
          start_date: string
          status?: string
          title: string
          updated_at?: string
          updated_by?: string | null
          warning_signs?: string | null
        }
        Update: {
          care_plan_id?: string
          continuous_use?: boolean
          created_at?: string
          created_by?: string
          dose?: string | null
          end_date?: string | null
          hospital_id?: string
          id?: string
          instructions?: string | null
          item_type?: string
          location?: string | null
          material?: string | null
          module_id?: string | null
          patient_id?: string
          route?: string | null
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          warning_signs?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_items_care_plan_id_fkey"
            columns: ["care_plan_id"]
            isOneToOne: false
            referencedRelation: "care_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_items_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_items_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "therapy_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      care_plan_template_items: {
        Row: {
          continuous_use: boolean
          created_at: string
          created_by: string
          default_duration_days: number | null
          default_start_offset_days: number
          dose: string | null
          id: string
          instructions: string | null
          item_type: string
          location: string | null
          material: string | null
          module_id: string | null
          route: string | null
          sort_order: number
          template_id: string
          title: string
          updated_at: string
          updated_by: string | null
          warning_signs: string | null
        }
        ComputedFields: never
        Insert: {
          continuous_use?: boolean
          created_at?: string
          created_by?: string
          default_duration_days?: number | null
          default_start_offset_days?: number
          dose?: string | null
          id?: string
          instructions?: string | null
          item_type: string
          location?: string | null
          material?: string | null
          module_id?: string | null
          route?: string | null
          sort_order?: number
          template_id: string
          title: string
          updated_at?: string
          updated_by?: string | null
          warning_signs?: string | null
        }
        Update: {
          continuous_use?: boolean
          created_at?: string
          created_by?: string
          default_duration_days?: number | null
          default_start_offset_days?: number
          dose?: string | null
          id?: string
          instructions?: string | null
          item_type?: string
          location?: string | null
          material?: string | null
          module_id?: string | null
          route?: string | null
          sort_order?: number
          template_id?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          warning_signs?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_plan_template_items_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "therapy_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_plan_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "care_plan_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      care_plan_templates: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          discharge_type: string
          hospital_id: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          description?: string | null
          discharge_type: string
          hospital_id: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          discharge_type?: string
          hospital_id?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_plan_templates_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      care_plans: {
        Row: {
          created_at: string
          created_by: string
          discharge_date: string
          hospital_id: string
          id: string
          notes: string | null
          patient_id: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          discharge_date: string
          hospital_id: string
          id?: string
          notes?: string | null
          patient_id: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          discharge_date?: string
          hospital_id?: string
          id?: string
          notes?: string | null
          patient_id?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_plans_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      care_team: {
        Row: {
          created_at: string
          created_by: string
          hospital_id: string
          id: string
          invited_by: string
          patient_id: string
          relationship: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          hospital_id: string
          id?: string
          invited_by?: string
          patient_id: string
          relationship: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          hospital_id?: string
          id?: string
          invited_by?: string
          patient_id?: string
          relationship?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_team_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          hospital_id: string
          id: string
          patient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          hospital_id: string
          id?: string
          patient_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          hospital_id?: string
          id?: string
          patient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_marks: {
        Row: {
          created_at: string
          guide_step_id: string
          hospital_id: string | null
          id: string
          mark_date: string
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guide_step_id: string
          hospital_id?: string | null
          id?: string
          mark_date: string
          patient_id?: string
        }
        Update: {
          created_at?: string
          guide_step_id?: string
          hospital_id?: string | null
          id?: string
          mark_date?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_marks_guide_step_id_fkey"
            columns: ["guide_step_id"]
            isOneToOne: false
            referencedRelation: "guide_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_marks_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          accepted_at: string
          created_at: string
          hospital_id: string | null
          id: string
          privacy_version: string
          terms_version: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          privacy_version: string
          terms_version: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted_at?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          privacy_version?: string
          terms_version?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      guide_steps: {
        Row: {
          created_at: string
          created_by: string | null
          guide_id: string
          id: string
          instruction: string
          step_order: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          guide_id: string
          id?: string
          instruction: string
          step_order: number
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          guide_id?: string
          id?: string
          instruction?: string
          step_order?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "guide_steps_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          content_type: string
          created_at: string
          created_by: string | null
          description: string | null
          hospital_id: string | null
          id: string
          is_active: boolean
          module_id: string | null
          responsible: string | null
          reviewed_on: string | null
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          content_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          module_id?: string | null
          responsible?: string | null
          reviewed_on?: string | null
          slug: string
          title: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          content_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          module_id?: string | null
          responsible?: string | null
          reviewed_on?: string | null
          slug?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "guides_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guides_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "therapy_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      homecare_companies: {
        Row: {
          admin_user_id: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          admin_user_id?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      hospital_modules: {
        Row: {
          enabled_at: string
          enabled_by: string | null
          hospital_id: string
          id: string
          module_id: string
        }
        ComputedFields: never
        Insert: {
          enabled_at?: string
          enabled_by?: string | null
          hospital_id: string
          id?: string
          module_id: string
        }
        Update: {
          enabled_at?: string
          enabled_by?: string | null
          hospital_id?: string
          id?: string
          module_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_modules_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_modules_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "therapy_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          admin_user_id: string | null
          contact_phone: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          admin_user_id?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      incident_reports: {
        Row: {
          care_plan_id: string | null
          created_at: string
          created_by: string
          hospital_id: string
          id: string
          incident_type: string
          note: string | null
          patient_id: string
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          started_at: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          care_plan_id?: string | null
          created_at?: string
          created_by?: string
          hospital_id: string
          id?: string
          incident_type: string
          note?: string | null
          patient_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          started_at: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          care_plan_id?: string | null
          created_at?: string
          created_by?: string
          hospital_id?: string
          id?: string
          incident_type?: string
          note?: string | null
          patient_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          started_at?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "incident_reports_care_plan_id_fkey"
            columns: ["care_plan_id"]
            isOneToOne: false
            referencedRelation: "care_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incident_reports_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_checkins: {
        Row: {
          alert_flag: boolean
          care_plan_id: string
          checkin_day: number
          completed_at: string | null
          created_at: string
          created_by: string
          due_date: string
          hospital_id: string
          id: string
          patient_id: string
          responses: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          alert_flag?: boolean
          care_plan_id: string
          checkin_day: number
          completed_at?: string | null
          created_at?: string
          created_by?: string
          due_date: string
          hospital_id: string
          id?: string
          patient_id: string
          responses?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          alert_flag?: boolean
          care_plan_id?: string
          checkin_day?: number
          completed_at?: string | null
          created_at?: string
          created_by?: string
          due_date?: string
          hospital_id?: string
          id?: string
          patient_id?: string
          responses?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_checkins_care_plan_id_fkey"
            columns: ["care_plan_id"]
            isOneToOne: false
            referencedRelation: "care_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_checkins_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_homecare: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          company_id: string
          id: string
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          company_id: string
          id?: string
          patient_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          company_id?: string
          id?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_homecare_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "homecare_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_invites: {
        Row: {
          care_plan_id: string | null
          company_id: string | null
          created_at: string
          created_by: string
          discharge_date: string | null
          hospital_id: string | null
          id: string
          module_id: string | null
          notes: string | null
          patient_name: string | null
          redeemed_at: string | null
          redeemed_by: string | null
          revoked_at: string | null
          revoked_by: string | null
          template_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          care_plan_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by: string
          discharge_date?: string | null
          hospital_id?: string | null
          id?: string
          module_id?: string | null
          notes?: string | null
          patient_name?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          template_id?: string | null
          token?: string
        }
        Update: {
          care_plan_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string
          discharge_date?: string | null
          hospital_id?: string | null
          id?: string
          module_id?: string | null
          notes?: string | null
          patient_name?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          template_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_invites_care_plan_id_fkey"
            columns: ["care_plan_id"]
            isOneToOne: false
            referencedRelation: "care_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invites_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "homecare_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invites_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invites_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "therapy_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invites_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "care_plan_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_therapies: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          hospital_id: string | null
          id: string
          module_id: string
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          hospital_id?: string | null
          id?: string
          module_id: string
          patient_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          hospital_id?: string | null
          id?: string
          module_id?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_therapies_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_therapies_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "therapy_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          hospital_id: string | null
          hospital_origem: string | null
          id: string
          nome: string | null
          tipo_sonda: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hospital_id?: string | null
          hospital_origem?: string | null
          id?: string
          nome?: string | null
          tipo_sonda?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hospital_id?: string | null
          hospital_origem?: string | null
          id?: string
          nome?: string | null
          tipo_sonda?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          is_active: boolean
          last_used_at: string | null
          p256dh: string
          platform: string | null
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          p256dh: string
          platform?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          p256dh?: string
          platform?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          answer: string | null
          answered_at: string | null
          answered_by: string | null
          content: string
          created_at: string
          hospital_id: string | null
          id: string
          is_ai_answer: boolean | null
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          content: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          is_ai_answer?: boolean | null
          patient_id: string
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          content?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          is_ai_answer?: boolean | null
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      readmissions: {
        Row: {
          created_at: string
          hospital_id: string
          id: string
          notes: string | null
          patient_id: string
          readmission_date: string
          reason: string | null
          registered_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hospital_id: string
          id?: string
          notes?: string | null
          patient_id: string
          readmission_date: string
          reason?: string | null
          registered_by: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          hospital_id?: string
          id?: string
          notes?: string | null
          patient_id?: string
          readmission_date?: string
          reason?: string | null
          registered_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "readmissions_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      therapy_modules: {
        Row: {
          created_at: string
          description: string | null
          emoji: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_views: {
        Row: {
          completion_percent: number
          created_at: string
          hospital_id: string | null
          id: string
          patient_id: string
          video_id: string
          video_title: string
          watched_seconds: number
        }
        ComputedFields: never
        Insert: {
          completion_percent?: number
          created_at?: string
          hospital_id?: string | null
          id?: string
          patient_id: string
          video_id: string
          video_title: string
          watched_seconds?: number
        }
        Update: {
          completion_percent?: number
          created_at?: string
          hospital_id?: string | null
          id?: string
          patient_id?: string
          video_id?: string
          video_title?: string
          watched_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "video_views_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          category: string
          created_at: string
          description: string | null
          duration_seconds: number
          emoji: string | null
          hospital_id: string | null
          id: string
          is_active: boolean
          module_slugs: string[]
          sort_order: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          duration_seconds?: number
          emoji?: string | null
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          module_slugs?: string[]
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          duration_seconds?: number
          emoji?: string | null
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          module_slugs?: string[]
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_hospital_content: {
        Args: { _hospital_id: string }
        Returns: boolean
      }
      can_access_patient_care: {
        Args: { _hospital_id: string; _patient_id: string }
        Returns: boolean
      }
      create_care_plan_from_invite: {
        Args: { _invite_id: string; _patient_id: string }
        Returns: string
      }
      get_invite_preview: {
        Args: { _token: string }
        Returns: {
          company_name: string
          hospital_name: string
          module_name: string
          patient_name: string
          reason: string
          valid: boolean
        }[]
      }
      get_my_hospital_contact: {
        Args: Record<PropertyKey, never>
        Returns: {
          contact_phone: string
          hospital_id: string
          name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_homecare_admin_of: { Args: { _company_id: string }; Returns: boolean }
      is_hospital_admin_of: { Args: { _hospital_id: string }; Returns: boolean }
      save_care_item_with_schedules: {
        Args: {
          _item: Json
          _item_id: string
          _plan_id: string
          _schedules: Json
        }
        Returns: string
      }
      set_hospital_contact_phone: {
        Args: { _hospital_id: string; _phone: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "patient" | "hospital_admin" | "homecare_admin"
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
      app_role: ["patient", "hospital_admin", "homecare_admin"],
    },
  },
} as const
