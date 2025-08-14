export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          subscription_status: string
          subscription_expires_at: string | null
          preferences: Json
          writing_stats: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          subscription_status?: string
          subscription_expires_at?: string | null
          preferences?: Json
          writing_stats?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          subscription_status?: string
          subscription_expires_at?: string | null
          preferences?: Json
          writing_stats?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          project_type: Database['public']['Enums']['project_type']
          genre: Database['public']['Enums']['project_genre']
          target_word_count: number | null
          current_word_count: number | null
          status: string
          cover_image_url: string | null
          metadata: Json
          worldbuilding: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          project_type?: Database['public']['Enums']['project_type']
          genre?: Database['public']['Enums']['project_genre']
          target_word_count?: number | null
          current_word_count?: number | null
          status?: string
          cover_image_url?: string | null
          metadata?: Json
          worldbuilding?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          project_type?: Database['public']['Enums']['project_type']
          genre?: Database['public']['Enums']['project_genre']
          target_word_count?: number | null
          current_word_count?: number | null
          status?: string
          cover_image_url?: string | null
          metadata?: Json
          worldbuilding?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      documents: {
        Row: {
          id: string
          project_id: string
          parent_id: string | null
          title: string
          content: string | null
          document_type: Database['public']['Enums']['document_type']
          order_index: number
          word_count: number | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          parent_id?: string | null
          title: string
          content?: string | null
          document_type?: Database['public']['Enums']['document_type']
          order_index?: number
          word_count?: number | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          parent_id?: string | null
          title?: string
          content?: string | null
          document_type?: Database['public']['Enums']['document_type']
          order_index?: number
          word_count?: number | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          }
        ]
      }
      characters: {
        Row: {
          id: string
          project_id: string
          name: string
          aliases: string[] | null
          role: Database['public']['Enums']['character_role']
          description: string | null
          traits: string[] | null
          dialogue_style: string | null
          first_appearance_document_id: string | null
          first_appearance_position: number | null
          mention_count: number | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          name: string
          aliases?: string[] | null
          role?: Database['public']['Enums']['character_role']
          description?: string | null
          traits?: string[] | null
          dialogue_style?: string | null
          first_appearance_document_id?: string | null
          first_appearance_position?: number | null
          mention_count?: number | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          name?: string
          aliases?: string[] | null
          role?: Database['public']['Enums']['character_role']
          description?: string | null
          traits?: string[] | null
          dialogue_style?: string | null
          first_appearance_document_id?: string | null
          first_appearance_position?: number | null
          mention_count?: number | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "characters_first_appearance_document_id_fkey"
            columns: ["first_appearance_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "characters_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          }
        ]
      }
      character_relationships: {
        Row: {
          id: string
          project_id: string
          character_a_id: string
          character_b_id: string
          relationship_type: string
          description: string | null
          strength: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          character_a_id: string
          character_b_id: string
          relationship_type: string
          description?: string | null
          strength?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          character_a_id?: string
          character_b_id?: string
          relationship_type?: string
          description?: string | null
          strength?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_relationships_character_a_id_fkey"
            columns: ["character_a_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_relationships_character_b_id_fkey"
            columns: ["character_b_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_relationships_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          }
        ]
      }
      locations: {
        Row: {
          id: string
          project_id: string
          name: string
          description: string | null
          location_type: string | null
          parent_location_id: string | null
          first_appearance_document_id: string | null
          first_appearance_position: number | null
          mention_count: number | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          name: string
          description?: string | null
          location_type?: string | null
          parent_location_id?: string | null
          first_appearance_document_id?: string | null
          first_appearance_position?: number | null
          mention_count?: number | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          name?: string
          description?: string | null
          location_type?: string | null
          parent_location_id?: string | null
          first_appearance_document_id?: string | null
          first_appearance_position?: number | null
          mention_count?: number | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_first_appearance_document_id_fkey"
            columns: ["first_appearance_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locations_parent_location_id_fkey"
            columns: ["parent_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          }
        ]
      }
      text_segments: {
        Row: {
          id: string
          document_id: string
          start_position: number
          end_position: number
          content: string
          authorship_type: Database['public']['Enums']['authorship_type']
          ai_model: string | null
          ai_prompt: string | null
          confidence_score: number | null
          user_reviewed: boolean | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          document_id: string
          start_position: number
          end_position: number
          content: string
          authorship_type?: Database['public']['Enums']['authorship_type']
          ai_model?: string | null
          ai_prompt?: string | null
          confidence_score?: number | null
          user_reviewed?: boolean | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          document_id?: string
          start_position?: number
          end_position?: number
          content?: string
          authorship_type?: Database['public']['Enums']['authorship_type']
          ai_model?: string | null
          ai_prompt?: string | null
          confidence_score?: number | null
          user_reviewed?: boolean | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "text_segments_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          }
        ]
      }
      import_jobs: {
        Row: {
          id: string
          user_id: string
          file_name: string
          file_url: string
          file_size: number
          status: string
          progress_percentage: number | null
          current_stage: string | null
          error_message: string | null
          analysis_result: Json | null
          project_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          file_name: string
          file_url: string
          file_size: number
          status?: string
          progress_percentage?: number | null
          current_stage?: string | null
          error_message?: string | null
          analysis_result?: Json | null
          project_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          file_name?: string
          file_url?: string
          file_size?: number
          status?: string
          progress_percentage?: number | null
          current_stage?: string | null
          error_message?: string | null
          analysis_result?: Json | null
          project_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      ai_usage: {
        Row: {
          id: string
          user_id: string
          service_type: string
          tokens_used: number
          input_tokens: number
          output_tokens: number
          cost_usd: number
          request_metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          service_type: string
          tokens_used?: number
          input_tokens?: number
          output_tokens?: number
          cost_usd?: number
          request_metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          service_type?: string
          tokens_used?: number
          input_tokens?: number
          output_tokens?: number
          cost_usd?: number
          request_metadata?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      usage_alerts: {
        Row: {
          id: string
          user_id: string
          alert_type: string
          level: string
          message: string
          current_value: number
          limit_value: number
          percentage: number
          metadata: Json
          created_at: string
          acknowledged_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          alert_type: string
          level: string
          message: string
          current_value: number
          limit_value: number
          percentage: number
          metadata?: Json
          created_at?: string
          acknowledged_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          alert_type?: string
          level?: string
          message?: string
          current_value?: number
          limit_value?: number
          percentage?: number
          metadata?: Json
          created_at?: string
          acknowledged_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usage_alerts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      chat_sessions: {
        Row: {
          id: string
          project_id: string
          user_id: string
          title: string | null
          mode: string
          context: Json
          tags: string[]
          is_bookmarked: boolean
          is_archived: boolean
          archived_at: string | null
          category: string | null
          search_vector: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          user_id: string
          title?: string | null
          mode?: string
          context?: Json
          tags?: string[]
          is_bookmarked?: boolean
          is_archived?: boolean
          archived_at?: string | null
          category?: string | null
          search_vector?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          user_id?: string
          title?: string | null
          mode?: string
          context?: Json
          tags?: string[]
          is_bookmarked?: boolean
          is_archived?: boolean
          archived_at?: string | null
          category?: string | null
          search_vector?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      chat_messages: {
        Row: {
          id: string
          session_id: string
          role: string
          content: string
          context: Json
          actions: Json
          metadata: Json
          search_vector: string | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          role: string
          content: string
          context?: Json
          actions?: Json
          metadata?: Json
          search_vector?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          role?: string
          content?: string
          context?: Json
          actions?: Json
          metadata?: Json
          search_vector?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          }
        ]
      }
      chat_exports: {
        Row: {
          id: string
          session_id: string
          user_id: string
          export_type: 'markdown' | 'pdf' | 'json'
          file_url: string | null
          file_size: number | null
          status: 'pending' | 'processing' | 'completed' | 'failed'
          error_message: string | null
          created_at: string
          expires_at: string
        }
        Insert: {
          id?: string
          session_id: string
          user_id: string
          export_type: 'markdown' | 'pdf' | 'json'
          file_url?: string | null
          file_size?: number | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          created_at?: string
          expires_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          user_id?: string
          export_type?: 'markdown' | 'pdf' | 'json'
          file_url?: string | null
          file_size?: number | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          created_at?: string
          expires_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_exports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_exports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      ai_response_feedback: {
        Row: {
          id: string
          message_id: string
          session_id: string
          user_id: string
          rating: 'positive' | 'negative'
          feedback_text: string | null
          context: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          message_id: string
          session_id: string
          user_id?: string
          rating: 'positive' | 'negative'
          feedback_text?: string | null
          context?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          message_id?: string
          session_id?: string
          user_id?: string
          rating?: 'positive' | 'negative'
          feedback_text?: string | null
          context?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_response_feedback_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_response_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      user_ai_preferences: {
        Row: {
          id: string
          user_id: string
          response_quality_settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          response_quality_settings?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          response_quality_settings?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_ai_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      project_type: 'novel' | 'short_story' | 'serial' | 'screenplay' | 'poetry'
      project_genre: 'fantasy' | 'romance' | 'mystery' | 'thriller' | 'sci_fi' | 'horror' | 'historical' | 'contemporary' | 'young_adult' | 'literary' | 'adventure' | 'comedy' | 'drama' | 'action' | 'slice_of_life' | 'other'
      document_type: 'part' | 'chapter' | 'scene' | 'note'
      character_role: 'protagonist' | 'antagonist' | 'supporting' | 'minor'
      authorship_type: 'human' | 'ai_assisted' | 'ai_generated'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Helper types for easier usage
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Project = Database['public']['Tables']['projects']['Row']
export type Document = Database['public']['Tables']['documents']['Row']
export type Character = Database['public']['Tables']['characters']['Row']
export type CharacterRelationship = Database['public']['Tables']['character_relationships']['Row']
export type Location = Database['public']['Tables']['locations']['Row']
export type TextSegment = Database['public']['Tables']['text_segments']['Row']
export type ImportJob = Database['public']['Tables']['import_jobs']['Row']
export type AIUsage = Database['public']['Tables']['ai_usage']['Row']
export type UsageAlert = Database['public']['Tables']['usage_alerts']['Row']
export type AIResponseFeedback = Database['public']['Tables']['ai_response_feedback']['Row']
export type UserAIPreferences = Database['public']['Tables']['user_ai_preferences']['Row']
export type ChatSession = Database['public']['Tables']['chat_sessions']['Row']
export type ChatMessage = Database['public']['Tables']['chat_messages']['Row']
export type ChatExport = Database['public']['Tables']['chat_exports']['Row']

export type ProjectType = Database['public']['Enums']['project_type']
export type ProjectGenre = Database['public']['Enums']['project_genre']
export type DocumentType = Database['public']['Enums']['document_type']
export type CharacterRole = Database['public']['Enums']['character_role']
export type AuthorshipType = Database['public']['Enums']['authorship_type']