/**
 * Supabase database type scaffold for Arthaprakriya Advisors LLP.
 *
 * No live Supabase connection is configured in this workspace, so exact column
 * definitions could not be introspected yet. Once connected, regenerate this
 * file directly from the existing schema (without modifying the database):
 *
 *   npx supabase gen types typescript --project-id <YOUR_PROJECT_ID> > src/lib/database.types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type GenericRow = Record<string, unknown>;

export interface GenericTable {
  Row: GenericRow;
  Insert: GenericRow;
  Update: GenericRow;
  Relationships: [];
}

export interface GenericView {
  Row: GenericRow;
  Relationships: [];
}

export type ProfileRole = 'admin' | 'student' | (string & {});

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: ProfileRole | null;
          [key: string]: unknown;
        };
        Insert: {
          id?: string;
          role?: ProfileRole | null;
          [key: string]: unknown;
        };
        Update: {
          id?: string;
          role?: ProfileRole | null;
          [key: string]: unknown;
        };
        Relationships: [];
      };
      streams: GenericTable;
      states: GenericTable;
      cities: GenericTable;
      courses: GenericTable;
      colleges: GenericTable;
      college_images: GenericTable;
      college_courses: GenericTable;
      college_ranks: GenericTable;
      saved_colleges: GenericTable;
      counsellors: GenericTable;
      counselling_requests: GenericTable;
      announcements: GenericTable;
      admin_notifications: GenericTable;
      admin_push_subscriptions: GenericTable;
    };
    Views: {
      public_colleges: GenericView;
      public_college_courses: GenericView;
      public_college_ranks: GenericView;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_active_user: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      admin_list_users: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_set_user_active: {
        Args: {
          target: string;
          active: boolean;
        };
        Returns: undefined;
      };
      admin_delete_counselling_requests: {
        Args: {
          target_id?: string | null;
        };
        Returns: number;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type TableName = keyof Database['public']['Tables'];
export type ViewName = keyof Database['public']['Views'];
export type FunctionName = keyof Database['public']['Functions'];

export const STORAGE_BUCKETS = {
  collegeMedia: 'college-media',
  collegePrivate: 'college-private',
  counsellorPhotos: 'counsellor-photos',
  cityImages: 'city-images',
} as const;

export type StorageBucket =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];
