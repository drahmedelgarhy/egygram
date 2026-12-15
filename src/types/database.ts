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
      channel_post_unlocks: {
        Row: {
          message_id: string
          stars_paid: number
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          stars_paid: number
          unlocked_at?: string
          user_id: string
        }
        Update: {
          message_id?: string
          stars_paid?: number
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_post_unlocks_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_post_unlocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          likes_count: number
          parent_comment_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_comment_id?: string | null
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_comment_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          account_user_id: string
          bucket: string
          created_at: string
          delta_amount: number
          description: string
          id: string
          idempotency_key: string
          reference_id: string | null
          reference_type: string
        }
        ComputedFields: never
        Insert: {
          account_user_id: string
          bucket: string
          created_at?: string
          delta_amount: number
          description: string
          id?: string
          idempotency_key: string
          reference_id?: string | null
          reference_type: string
        }
        Update: {
          account_user_id?: string
          bucket?: string
          created_at?: string
          delta_amount?: number
          description?: string
          id?: string
          idempotency_key?: string
          reference_id?: string | null
          reference_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_account_user_id_fkey"
            columns: ["account_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_locked_secrets: {
        Row: {
          message_id: string
          secret_body: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          secret_body: string
        }
        Update: {
          message_id?: string
          secret_body?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_locked_secrets_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          label: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          label?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_views: {
        Row: {
          message_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          message_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_views_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          audio_url: string | null
          body: string
          created_at: string
          id: string
          locked_preview_text: string | null
          locked_stars_cost: number | null
          media_url: string | null
          reactions_json: NonNullable<Json>
          sender_id: string
          thread_id: string
          topic_id: string | null
          topic_slug: string | null
          views_count: number
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          body: string
          created_at?: string
          id?: string
          locked_preview_text?: string | null
          locked_stars_cost?: number | null
          media_url?: string | null
          reactions_json?: NonNullable<Json>
          sender_id: string
          thread_id: string
          topic_id?: string | null
          topic_slug?: string | null
          views_count?: number
        }
        Update: {
          audio_url?: string | null
          body?: string
          created_at?: string
          id?: string
          locked_preview_text?: string | null
          locked_stars_cost?: number | null
          media_url?: string | null
          reactions_json?: NonNullable<Json>
          sender_id?: string
          thread_id?: string
          topic_id?: string | null
          topic_slug?: string | null
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "thread_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      page_members: {
        Row: {
          created_at: string
          id: string
          page_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          page_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          page_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_members_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          avatar_url: string | null
          bio: string
          category: string
          created_at: string
          followers_count: number
          handle: string
          id: string
          name: string
          owner_id: string
          posts_count: number
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string
          category?: string
          created_at?: string
          followers_count?: number
          handle: string
          id?: string
          name: string
          owner_id: string
          posts_count?: number
          updated_at?: string
          verified?: boolean
        }
        Update: {
          avatar_url?: string | null
          bio?: string
          category?: string
          created_at?: string
          followers_count?: number
          handle?: string
          id?: string
          name?: string
          owner_id?: string
          posts_count?: number
          updated_at?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "pages_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_saves: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_saves_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_saves_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          author_type: string
          author_user_id: string
          body: string
          campaign_id: string | null
          comments_count: number
          created_at: string
          gifts_stars_total: number
          id: string
          kind: string
          likes_count: number
          location: string | null
          media_urls: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_type: string
          author_user_id: string
          body: string
          campaign_id?: string | null
          comments_count?: number
          created_at?: string
          gifts_stars_total?: number
          id?: string
          kind?: string
          likes_count?: number
          location?: string | null
          media_urls?: string[]
          updated_at?: string
        }
        Update: {
          author_id?: string
          author_type?: string
          author_user_id?: string
          body?: string
          campaign_id?: string | null
          comments_count?: number
          created_at?: string
          gifts_stars_total?: number
          id?: string
          kind?: string
          likes_count?: number
          location?: string | null
          media_urls?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ad_rewards_enabled: boolean
          auto_subtitles: boolean
          avatar_url: string | null
          bio: string
          created_at: string
          followers_count: number
          following_count: number
          full_name: string
          handle: string
          id: string
          online_status_visible: boolean
          posts_count: number
          private_account: boolean
          two_factor_enabled: boolean
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          ad_rewards_enabled?: boolean
          auto_subtitles?: boolean
          avatar_url?: string | null
          bio?: string
          created_at?: string
          followers_count?: number
          following_count?: number
          full_name: string
          handle: string
          id: string
          online_status_visible?: boolean
          posts_count?: number
          private_account?: boolean
          two_factor_enabled?: boolean
          updated_at?: string
          verified?: boolean
        }
        Update: {
          ad_rewards_enabled?: boolean
          auto_subtitles?: boolean
          avatar_url?: string | null
          bio?: string
          created_at?: string
          followers_count?: number
          following_count?: number
          full_name?: string
          handle?: string
          id?: string
          online_status_visible?: boolean
          posts_count?: number
          private_account?: boolean
          two_factor_enabled?: boolean
          updated_at?: string
          verified?: boolean
        }
        Relationships: []
      }
      reel_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          reel_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          reel_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          reel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reel_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reel_comments_reel_id_fkey"
            columns: ["reel_id"]
            isOneToOne: false
            referencedRelation: "reels"
            referencedColumns: ["id"]
          },
        ]
      }
      reel_likes: {
        Row: {
          created_at: string
          reel_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reel_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          reel_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reel_likes_reel_id_fkey"
            columns: ["reel_id"]
            isOneToOne: false
            referencedRelation: "reels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reel_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reels: {
        Row: {
          author_id: string
          author_type: string
          author_user_id: string
          auto_subtitles_json: NonNullable<Json>
          caption: string
          comments_count: number
          created_at: string
          creator_rpm_pct: number
          duration_sec: number
          id: string
          likes_count: number
          poster_url: string
          shares_count: number
          stars_earned: number
          title: string
          video_url: string | null
          views_count: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_type: string
          author_user_id: string
          auto_subtitles_json?: NonNullable<Json>
          caption?: string
          comments_count?: number
          created_at?: string
          creator_rpm_pct?: number
          duration_sec?: number
          id?: string
          likes_count?: number
          poster_url: string
          shares_count?: number
          stars_earned?: number
          title: string
          video_url?: string | null
          views_count?: number
        }
        Update: {
          author_id?: string
          author_type?: string
          author_user_id?: string
          auto_subtitles_json?: NonNullable<Json>
          caption?: string
          comments_count?: number
          created_at?: string
          creator_rpm_pct?: number
          duration_sec?: number
          id?: string
          likes_count?: number
          poster_url?: string
          shares_count?: number
          stars_earned?: number
          title?: string
          video_url?: string | null
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "reels_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          author_id: string
          author_type: string
          author_user_id: string
          caption: string
          created_at: string
          expires_at: string
          id: string
          is_highlighted: boolean
          media_url: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_type: string
          author_user_id: string
          caption?: string
          created_at?: string
          expires_at?: string
          id?: string
          is_highlighted?: boolean
          media_url: string
          views_count?: number
        }
        Update: {
          author_id?: string
          author_type?: string
          author_user_id?: string
          caption?: string
          created_at?: string
          expires_at?: string
          id?: string
          is_highlighted?: boolean
          media_url?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "stories_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_views: {
        Row: {
          story_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          story_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          story_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_members: {
        Row: {
          joined_at: string
          last_read_at: string
          muted: boolean
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          last_read_at?: string
          muted?: boolean
          role?: string
          thread_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          last_read_at?: string
          muted?: boolean
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_members_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_topics: {
        Row: {
          created_at: string
          id: string
          slug: string
          thread_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          slug: string
          thread_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          slug?: string
          thread_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_topics_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      threads: {
        Row: {
          ad_revenue_enabled: boolean
          avatar_url: string | null
          created_at: string
          description: string
          id: string
          kind: string
          member_count: number
          owner_id: string
          title: string
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          ad_revenue_enabled?: boolean
          avatar_url?: string | null
          created_at?: string
          description?: string
          id?: string
          kind: string
          member_count?: number
          owner_id: string
          title: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          ad_revenue_enabled?: boolean
          avatar_url?: string | null
          created_at?: string
          description?: string
          id?: string
          kind?: string
          member_count?: number
          owner_id?: string
          title?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "threads_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_accounts: {
        Row: {
          advertiser_credit_cents: number
          creator_usd_cents: number
          stars_balance: number
          updated_at: string
          user_id: string
          viewer_usd_cents: number
        }
        ComputedFields: never
        Insert: {
          advertiser_credit_cents?: number
          creator_usd_cents?: number
          stars_balance?: number
          updated_at?: string
          user_id: string
          viewer_usd_cents?: number
        }
        Update: {
          advertiser_credit_cents?: number
          creator_usd_cents?: number
          stars_balance?: number
          updated_at?: string
          user_id?: string
          viewer_usd_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "wallet_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      can_post_in_thread: {
        Args: { p_thread_id: string; p_user_id: string }
        Returns: boolean
      }
      can_publish_as_page: {
        Args: { p_page_id: string; p_user_id: string }
        Returns: boolean
      }
      check_handle_available: { Args: { p_handle: string }; Returns: boolean }
      find_profile_by_handle: {
        Args: { p_handle: string }
        Returns: {
          avatar_url: string
          full_name: string
          handle: string
          id: string
        }[]
      }
      get_ranked_feed: {
        Args: {
          p_cursor_id?: string
          p_cursor_score?: number
          p_limit?: number
          p_mood?: string
        }
        Returns: {
          author_avatar: string
          author_handle: string
          author_id: string
          author_name: string
          author_type: string
          author_user_id: string
          author_verified: boolean
          body: string
          campaign_id: string
          comments_count: number
          created_at: string
          gifts_stars_total: number
          id: string
          kind: string
          liked_by_me: boolean
          likes_count: number
          location: string
          media_urls: string[]
          page_category: string
          rank_score: number
          saved_by_me: boolean
        }[]
      }
      is_page_manager: {
        Args: { p_page_id: string; p_user_id: string }
        Returns: boolean
      }
      is_thread_member: {
        Args: { p_thread_id: string; p_user_id: string }
        Returns: boolean
      }
      start_direct_thread: {
        Args: { p_target_handle: string }
        Returns: string
      }
      unlock_star_message: { Args: { p_message_id: string }; Returns: Json }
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
