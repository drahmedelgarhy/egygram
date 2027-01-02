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
      ad_account_invitations: {
        Row: {
          ad_account_id: string
          created_at: string
          expires_at: string
          id: string
          invite_token: string
          invited_by: string
          invitee_identifier: string
          role: string
          status: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          created_at?: string
          expires_at?: string
          id?: string
          invite_token?: string
          invited_by: string
          invitee_identifier: string
          role: string
          status?: string
          target_user_id?: string | null
        }
        Update: {
          ad_account_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          invite_token?: string
          invited_by?: string
          invitee_identifier?: string
          role?: string
          status?: string
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_account_invitations_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_account_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_account_invitations_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_account_members: {
        Row: {
          ad_account_id: string
          created_at: string
          id: string
          invited_by: string | null
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          role: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ad_account_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_account_members_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_account_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_account_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_accounts: {
        Row: {
          account_code: string
          ad_balance_cents: number
          billing_threshold_cents: number
          business_address: string
          business_name: string
          country_code: string
          created_at: string
          currency: string
          escrow_reserved_cents: number
          id: string
          industry: string
          onboarding_completed: boolean
          opportunity_score: number
          owner_user_id: string
          restriction_reason: string
          spend_cap_cents: number
          status: string
          tax_id: string
          terms_accepted_at: string | null
          timezone: string
          updated_at: string
          website_url: string
        }
        ComputedFields: never
        Insert: {
          account_code: string
          ad_balance_cents?: number
          billing_threshold_cents?: number
          business_address?: string
          business_name?: string
          country_code?: string
          created_at?: string
          currency?: string
          escrow_reserved_cents?: number
          id?: string
          industry?: string
          onboarding_completed?: boolean
          opportunity_score?: number
          owner_user_id: string
          restriction_reason?: string
          spend_cap_cents?: number
          status?: string
          tax_id?: string
          terms_accepted_at?: string | null
          timezone?: string
          updated_at?: string
          website_url?: string
        }
        Update: {
          account_code?: string
          ad_balance_cents?: number
          billing_threshold_cents?: number
          business_address?: string
          business_name?: string
          country_code?: string
          created_at?: string
          currency?: string
          escrow_reserved_cents?: number
          id?: string
          industry?: string
          onboarding_completed?: boolean
          opportunity_score?: number
          owner_user_id?: string
          restriction_reason?: string
          spend_cap_cents?: number
          status?: string
          tax_id?: string
          terms_accepted_at?: string | null
          timezone?: string
          updated_at?: string
          website_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_accounts_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_appeals: {
        Row: {
          ad_account_id: string
          appeal_reason: string
          campaign_id: string
          created_at: string
          id: string
          resolved_at: string | null
          reviewer_id: string | null
          reviewer_note: string
          status: string
          submitted_by: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          appeal_reason: string
          campaign_id: string
          created_at?: string
          id?: string
          resolved_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string
          status?: string
          submitted_by: string
        }
        Update: {
          ad_account_id?: string
          appeal_reason?: string
          campaign_id?: string
          created_at?: string
          id?: string
          resolved_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string
          status?: string
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_appeals_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_appeals_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_appeals_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_appeals_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_audiences: {
        Row: {
          ad_account_id: string
          age_max: number
          age_min: number
          audience_type: string
          cities: string[]
          countries: string[]
          created_at: string
          device_types: string[]
          estimated_size: number
          excluded_countries: string[]
          gender: string
          id: string
          interests: string[]
          name: string
          owner_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          age_max?: number
          age_min?: number
          audience_type?: string
          cities?: string[]
          countries?: string[]
          created_at?: string
          device_types?: string[]
          estimated_size?: number
          excluded_countries?: string[]
          gender?: string
          id?: string
          interests?: string[]
          name: string
          owner_user_id: string
          updated_at?: string
        }
        Update: {
          ad_account_id?: string
          age_max?: number
          age_min?: number
          audience_type?: string
          cities?: string[]
          countries?: string[]
          created_at?: string
          device_types?: string[]
          estimated_size?: number
          excluded_countries?: string[]
          gender?: string
          id?: string
          interests?: string[]
          name?: string
          owner_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_audiences_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_audiences_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_audit_logs: {
        Row: {
          action: string
          actor_role: string
          actor_user_id: string | null
          ad_account_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_role?: string
          actor_user_id?: string | null
          ad_account_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_role?: string
          actor_user_id?: string | null
          ad_account_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ad_audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_audit_logs_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_campaigns: {
        Row: {
          ab_test_enabled: boolean
          ad_account_id: string | null
          ad_text: string
          advertiser_avatar: string | null
          advertiser_handle: string
          advertiser_id: string
          advertiser_name: string
          advertiser_type: string
          advertiser_user_id: string
          age_range: string
          app_store_url: string
          archived_at: string | null
          attribution_setting: string
          audience_interest: string
          audience_location: string
          bid_strategy: string
          blocked_bots_count: number
          brand_domain: string
          budget_cents: number
          budget_strategy: string
          budget_type: string
          campaign_goal: string
          clicks_count: number
          conversions_count: number
          conversions_value_cents: number
          cpm_cents: number
          created_at: string
          creator_share_pct: number
          cta_label: string
          daily_cap_cents: number | null
          delivery_note: string
          destination_url: string
          device_target: string
          end_at: string | null
          escrow_reserved_cents: number
          gender_target: string
          human_views_count: number
          id: string
          image_url: string | null
          lead_form_fields: string[]
          lead_form_title: string
          leads_count: number
          moderation_notes: string
          objective: string
          placement: string
          placements: string[]
          platform_share_pct: number
          policy_flags: string[]
          post_id: string | null
          reach_count: number
          rejection_reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          spent_cents: number
          spent_micro_usd: number
          start_at: string
          status: string
          target_countries: string[]
          title: string
          updated_at: string
          viewer_reward_cents: number
          viewer_share_pct: number
        }
        ComputedFields: never
        Insert: {
          ab_test_enabled?: boolean
          ad_account_id?: string | null
          ad_text: string
          advertiser_avatar?: string | null
          advertiser_handle: string
          advertiser_id: string
          advertiser_name: string
          advertiser_type?: string
          advertiser_user_id: string
          age_range?: string
          app_store_url?: string
          archived_at?: string | null
          attribution_setting?: string
          audience_interest?: string
          audience_location?: string
          bid_strategy?: string
          blocked_bots_count?: number
          brand_domain?: string
          budget_cents: number
          budget_strategy?: string
          budget_type?: string
          campaign_goal?: string
          clicks_count?: number
          conversions_count?: number
          conversions_value_cents?: number
          cpm_cents?: number
          created_at?: string
          creator_share_pct?: number
          cta_label?: string
          daily_cap_cents?: number | null
          delivery_note?: string
          destination_url?: string
          device_target?: string
          end_at?: string | null
          escrow_reserved_cents?: number
          gender_target?: string
          human_views_count?: number
          id?: string
          image_url?: string | null
          lead_form_fields?: string[]
          lead_form_title?: string
          leads_count?: number
          moderation_notes?: string
          objective?: string
          placement?: string
          placements?: string[]
          platform_share_pct?: number
          policy_flags?: string[]
          post_id?: string | null
          reach_count?: number
          rejection_reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          spent_cents?: number
          spent_micro_usd?: number
          start_at?: string
          status?: string
          target_countries?: string[]
          title: string
          updated_at?: string
          viewer_reward_cents?: number
          viewer_share_pct?: number
        }
        Update: {
          ab_test_enabled?: boolean
          ad_account_id?: string | null
          ad_text?: string
          advertiser_avatar?: string | null
          advertiser_handle?: string
          advertiser_id?: string
          advertiser_name?: string
          advertiser_type?: string
          advertiser_user_id?: string
          age_range?: string
          app_store_url?: string
          archived_at?: string | null
          attribution_setting?: string
          audience_interest?: string
          audience_location?: string
          bid_strategy?: string
          blocked_bots_count?: number
          brand_domain?: string
          budget_cents?: number
          budget_strategy?: string
          budget_type?: string
          campaign_goal?: string
          clicks_count?: number
          conversions_count?: number
          conversions_value_cents?: number
          cpm_cents?: number
          created_at?: string
          creator_share_pct?: number
          cta_label?: string
          daily_cap_cents?: number | null
          delivery_note?: string
          destination_url?: string
          device_target?: string
          end_at?: string | null
          escrow_reserved_cents?: number
          gender_target?: string
          human_views_count?: number
          id?: string
          image_url?: string | null
          lead_form_fields?: string[]
          lead_form_title?: string
          leads_count?: number
          moderation_notes?: string
          objective?: string
          placement?: string
          placements?: string[]
          platform_share_pct?: number
          policy_flags?: string[]
          post_id?: string | null
          reach_count?: number
          rejection_reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          spent_cents?: number
          spent_micro_usd?: number
          start_at?: string
          status?: string
          target_countries?: string[]
          title?: string
          updated_at?: string
          viewer_reward_cents?: number
          viewer_share_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_campaigns_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_campaigns_advertiser_user_id_fkey"
            columns: ["advertiser_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_campaigns_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_campaigns_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_click_log: {
        Row: {
          ad_account_id: string
          ad_set_id: string
          campaign_id: string
          click_window_key: string
          cost_micro_usd: number
          country_code: string
          created_at: string
          creative_id: string
          device_type: string
          id: string
          placement: string
          token_id: string
          viewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          ad_set_id: string
          campaign_id: string
          click_window_key: string
          cost_micro_usd?: number
          country_code?: string
          created_at?: string
          creative_id: string
          device_type?: string
          id?: string
          placement: string
          token_id: string
          viewer_id?: string | null
        }
        Update: {
          ad_account_id?: string
          ad_set_id?: string
          campaign_id?: string
          click_window_key?: string
          cost_micro_usd?: number
          country_code?: string
          created_at?: string
          creative_id?: string
          device_type?: string
          id?: string
          placement?: string
          token_id?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_click_log_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_click_log_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_click_log_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_click_log_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "ad_creatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_click_log_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: true
            referencedRelation: "ad_delivery_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_click_log_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_creatives: {
        Row: {
          ad_account_id: string | null
          ad_set_id: string
          campaign_id: string
          carousel_cards: NonNullable<Json>
          clicks_count: number
          conversions_count: number
          conversions_value_cents: number
          created_at: string
          cta_label: string
          delivery_note: string
          description: string
          destination_url: string
          existing_post_id: string | null
          format: string
          headline: string
          id: string
          identity_avatar: string
          identity_handle: string
          identity_name: string
          impressions_count: number
          lead_form_title: string
          media_url: string
          media_urls: string[]
          name: string
          owner_user_id: string
          pixel_id: string | null
          policy_flags: string[]
          primary_text: string
          reach_count: number
          results_count: number
          spent_cents: number
          spent_micro_usd: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id?: string | null
          ad_set_id: string
          campaign_id: string
          carousel_cards?: NonNullable<Json>
          clicks_count?: number
          conversions_count?: number
          conversions_value_cents?: number
          created_at?: string
          cta_label?: string
          delivery_note?: string
          description?: string
          destination_url?: string
          existing_post_id?: string | null
          format?: string
          headline?: string
          id?: string
          identity_avatar?: string
          identity_handle?: string
          identity_name?: string
          impressions_count?: number
          lead_form_title?: string
          media_url?: string
          media_urls?: string[]
          name: string
          owner_user_id: string
          pixel_id?: string | null
          policy_flags?: string[]
          primary_text?: string
          reach_count?: number
          results_count?: number
          spent_cents?: number
          spent_micro_usd?: number
          status?: string
          updated_at?: string
        }
        Update: {
          ad_account_id?: string | null
          ad_set_id?: string
          campaign_id?: string
          carousel_cards?: NonNullable<Json>
          clicks_count?: number
          conversions_count?: number
          conversions_value_cents?: number
          created_at?: string
          cta_label?: string
          delivery_note?: string
          description?: string
          destination_url?: string
          existing_post_id?: string | null
          format?: string
          headline?: string
          id?: string
          identity_avatar?: string
          identity_handle?: string
          identity_name?: string
          impressions_count?: number
          lead_form_title?: string
          media_url?: string
          media_urls?: string[]
          name?: string
          owner_user_id?: string
          pixel_id?: string | null
          policy_flags?: string[]
          primary_text?: string
          reach_count?: number
          results_count?: number
          spent_cents?: number
          spent_micro_usd?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_creatives_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_creatives_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_creatives_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_creatives_existing_post_id_fkey"
            columns: ["existing_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_creatives_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_creatives_pixel_id_fkey"
            columns: ["pixel_id"]
            isOneToOne: false
            referencedRelation: "ad_pixels"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_daily_metrics: {
        Row: {
          ad_account_id: string
          ad_set_id: string
          age_bucket: string
          campaign_id: string
          clicks: number
          conversion_value_cents: number
          conversions: number
          country_code: string
          creative_id: string
          device_type: string
          gender: string
          id: string
          impressions: number
          invalid_blocked: number
          leads: number
          metric_date: string
          placement: string
          reach: number
          spent_micro_usd: number
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          ad_set_id: string
          age_bucket?: string
          campaign_id: string
          clicks?: number
          conversion_value_cents?: number
          conversions?: number
          country_code?: string
          creative_id: string
          device_type?: string
          gender?: string
          id?: string
          impressions?: number
          invalid_blocked?: number
          leads?: number
          metric_date?: string
          placement?: string
          reach?: number
          spent_micro_usd?: number
        }
        Update: {
          ad_account_id?: string
          ad_set_id?: string
          age_bucket?: string
          campaign_id?: string
          clicks?: number
          conversion_value_cents?: number
          conversions?: number
          country_code?: string
          creative_id?: string
          device_type?: string
          gender?: string
          id?: string
          impressions?: number
          invalid_blocked?: number
          leads?: number
          metric_date?: string
          placement?: string
          reach?: number
          spent_micro_usd?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_daily_metrics_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_daily_metrics_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_daily_metrics_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_daily_metrics_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "ad_creatives"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_delivery_tokens: {
        Row: {
          ad_account_id: string
          ad_set_id: string
          age_bucket: string
          campaign_id: string
          clearing_cpm_micro_usd: number
          click_at: string | null
          click_cost_micro_usd: number
          country_code: string
          creative_id: string
          device_type: string
          expires_at: string
          gender: string
          id: string
          impression_at: string | null
          impression_cost_micro_usd: number
          invalid_traffic_reason: string
          ip_hash: string
          issued_at: string
          placement: string
          token_secret: string
          ua_hash: string
          viewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          ad_set_id: string
          age_bucket?: string
          campaign_id: string
          clearing_cpm_micro_usd?: number
          click_at?: string | null
          click_cost_micro_usd?: number
          country_code?: string
          creative_id: string
          device_type?: string
          expires_at?: string
          gender?: string
          id?: string
          impression_at?: string | null
          impression_cost_micro_usd?: number
          invalid_traffic_reason?: string
          ip_hash?: string
          issued_at?: string
          placement: string
          token_secret?: string
          ua_hash?: string
          viewer_id?: string | null
        }
        Update: {
          ad_account_id?: string
          ad_set_id?: string
          age_bucket?: string
          campaign_id?: string
          clearing_cpm_micro_usd?: number
          click_at?: string | null
          click_cost_micro_usd?: number
          country_code?: string
          creative_id?: string
          device_type?: string
          expires_at?: string
          gender?: string
          id?: string
          impression_at?: string | null
          impression_cost_micro_usd?: number
          invalid_traffic_reason?: string
          ip_hash?: string
          issued_at?: string
          placement?: string
          token_secret?: string
          ua_hash?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_delivery_tokens_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_delivery_tokens_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_delivery_tokens_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_delivery_tokens_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "ad_creatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_delivery_tokens_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_impression_log: {
        Row: {
          ad_account_id: string
          ad_set_id: string
          campaign_id: string
          cost_micro_usd: number
          country_code: string
          created_at: string
          creative_id: string
          device_type: string
          dwell_ms: number
          id: string
          placement: string
          token_id: string
          viewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          ad_set_id: string
          campaign_id: string
          cost_micro_usd: number
          country_code?: string
          created_at?: string
          creative_id: string
          device_type?: string
          dwell_ms?: number
          id?: string
          placement: string
          token_id: string
          viewer_id?: string | null
        }
        Update: {
          ad_account_id?: string
          ad_set_id?: string
          campaign_id?: string
          cost_micro_usd?: number
          country_code?: string
          created_at?: string
          creative_id?: string
          device_type?: string
          dwell_ms?: number
          id?: string
          placement?: string
          token_id?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_impression_log_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_impression_log_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_impression_log_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_impression_log_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "ad_creatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_impression_log_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: true
            referencedRelation: "ad_delivery_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_impression_log_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_invoices: {
        Row: {
          ad_account_id: string
          amount_cents: number
          campaign_title: string
          created_at: string
          currency: string
          entry_type: string
          id: string
          invoice_number: string
          owner_user_id: string
          payment_intent_id: string | null
          payment_method_label: string
          status: string
          subtotal_cents: number
          tax_id: string
          vat_cents: number
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          amount_cents: number
          campaign_title?: string
          created_at?: string
          currency?: string
          entry_type: string
          id?: string
          invoice_number: string
          owner_user_id: string
          payment_intent_id?: string | null
          payment_method_label?: string
          status?: string
          subtotal_cents?: number
          tax_id?: string
          vat_cents?: number
        }
        Update: {
          ad_account_id?: string
          amount_cents?: number
          campaign_title?: string
          created_at?: string
          currency?: string
          entry_type?: string
          id?: string
          invoice_number?: string
          owner_user_id?: string
          payment_intent_id?: string | null
          payment_method_label?: string
          status?: string
          subtotal_cents?: number
          tax_id?: string
          vat_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_invoices_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_invoices_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_invoices_payment_intent_id_fkey"
            columns: ["payment_intent_id"]
            isOneToOne: false
            referencedRelation: "ad_payment_intents"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_leads: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          lead_email: string
          lead_name: string
          lead_note: string
          lead_phone: string
          status: string
          submitter_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          lead_email?: string
          lead_name: string
          lead_note?: string
          lead_phone: string
          status?: string
          submitter_user_id?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          lead_email?: string
          lead_name?: string
          lead_note?: string
          lead_phone?: string
          status?: string
          submitter_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_leads_submitter_user_id_fkey"
            columns: ["submitter_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_moderation_decisions: {
        Row: {
          ad_account_id: string | null
          campaign_id: string
          created_at: string
          decision: string
          id: string
          is_automated: boolean
          note: string
          policy_flags: string[]
          reason_code: string
          reviewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id?: string | null
          campaign_id: string
          created_at?: string
          decision: string
          id?: string
          is_automated?: boolean
          note?: string
          policy_flags?: string[]
          reason_code?: string
          reviewer_id?: string | null
        }
        Update: {
          ad_account_id?: string | null
          campaign_id?: string
          created_at?: string
          decision?: string
          id?: string
          is_automated?: boolean
          note?: string
          policy_flags?: string[]
          reason_code?: string
          reviewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_moderation_decisions_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_moderation_decisions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_moderation_decisions_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_payment_intents: {
        Row: {
          ad_account_id: string
          amount_cents: number
          checkout_url: string | null
          created_at: string
          currency: string
          failure_reason: string
          fawry_reference_code: string | null
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          owner_user_id: string
          provider: string
          provider_intent_id: string | null
          save_card: boolean
          status: string
          updated_at: string
          usd_equivalent_cents: number
          webhook_verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          amount_cents: number
          checkout_url?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string
          fawry_reference_code?: string | null
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          owner_user_id: string
          provider: string
          provider_intent_id?: string | null
          save_card?: boolean
          status?: string
          updated_at?: string
          usd_equivalent_cents: number
          webhook_verified_at?: string | null
        }
        Update: {
          ad_account_id?: string
          amount_cents?: number
          checkout_url?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string
          fawry_reference_code?: string | null
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          owner_user_id?: string
          provider?: string
          provider_intent_id?: string | null
          save_card?: boolean
          status?: string
          updated_at?: string
          usd_equivalent_cents?: number
          webhook_verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_payment_intents_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_payment_intents_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_payment_methods: {
        Row: {
          ad_account_id: string
          created_at: string
          exp_month: number | null
          exp_year: number | null
          gateway_provider: string
          holder_name: string
          id: string
          is_default: boolean
          label: string
          last4: string
          method_type: string
          owner_user_id: string
          provider_token_ref: string
          status: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          gateway_provider?: string
          holder_name?: string
          id?: string
          is_default?: boolean
          label: string
          last4?: string
          method_type: string
          owner_user_id: string
          provider_token_ref?: string
          status?: string
        }
        Update: {
          ad_account_id?: string
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          gateway_provider?: string
          holder_name?: string
          id?: string
          is_default?: boolean
          label?: string
          last4?: string
          method_type?: string
          owner_user_id?: string
          provider_token_ref?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_payment_methods_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_payment_methods_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_pixel_events: {
        Row: {
          ad_account_id: string
          attributed_ad_set_id: string | null
          attributed_campaign_id: string | null
          attributed_creative_id: string | null
          consent_granted: boolean
          created_at: string
          currency: string
          domain: string
          egclid: string | null
          event_id: string
          event_name: string
          id: string
          ip_hash: string
          is_valid: boolean
          metadata: NonNullable<Json>
          page_url: string
          pixel_id: string
          source: string
          ua_hash: string
          validation_error: string
          value_cents: number
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          attributed_ad_set_id?: string | null
          attributed_campaign_id?: string | null
          attributed_creative_id?: string | null
          consent_granted?: boolean
          created_at?: string
          currency?: string
          domain?: string
          egclid?: string | null
          event_id: string
          event_name: string
          id?: string
          ip_hash?: string
          is_valid?: boolean
          metadata?: NonNullable<Json>
          page_url?: string
          pixel_id: string
          source?: string
          ua_hash?: string
          validation_error?: string
          value_cents?: number
        }
        Update: {
          ad_account_id?: string
          attributed_ad_set_id?: string | null
          attributed_campaign_id?: string | null
          attributed_creative_id?: string | null
          consent_granted?: boolean
          created_at?: string
          currency?: string
          domain?: string
          egclid?: string | null
          event_id?: string
          event_name?: string
          id?: string
          ip_hash?: string
          is_valid?: boolean
          metadata?: NonNullable<Json>
          page_url?: string
          pixel_id?: string
          source?: string
          ua_hash?: string
          validation_error?: string
          value_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_pixel_events_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_pixel_events_attributed_ad_set_id_fkey"
            columns: ["attributed_ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_pixel_events_attributed_campaign_id_fkey"
            columns: ["attributed_campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_pixel_events_attributed_creative_id_fkey"
            columns: ["attributed_creative_id"]
            isOneToOne: false
            referencedRelation: "ad_creatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_pixel_events_egclid_fkey"
            columns: ["egclid"]
            isOneToOne: false
            referencedRelation: "ad_delivery_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_pixel_events_pixel_id_fkey"
            columns: ["pixel_id"]
            isOneToOne: false
            referencedRelation: "ad_pixels"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_pixels: {
        Row: {
          ad_account_id: string
          capi_token_hash: string
          created_at: string
          domain: string
          events_count: number
          id: string
          last_event_at: string | null
          name: string
          owner_user_id: string
          pixel_code: string
          require_consent: boolean
          status: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          capi_token_hash?: string
          created_at?: string
          domain?: string
          events_count?: number
          id?: string
          last_event_at?: string | null
          name: string
          owner_user_id: string
          pixel_code: string
          require_consent?: boolean
          status?: string
        }
        Update: {
          ad_account_id?: string
          capi_token_hash?: string
          created_at?: string
          domain?: string
          events_count?: number
          id?: string
          last_event_at?: string | null
          name?: string
          owner_user_id?: string
          pixel_code?: string
          require_consent?: boolean
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_pixels_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_pixels_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_reach_dedup: {
        Row: {
          ad_set_id: string
          campaign_id: string
          creative_id: string
          first_seen_date: string
          viewer_key: string
        }
        ComputedFields: never
        Insert: {
          ad_set_id: string
          campaign_id: string
          creative_id: string
          first_seen_date?: string
          viewer_key: string
        }
        Update: {
          ad_set_id?: string
          campaign_id?: string
          creative_id?: string
          first_seen_date?: string
          viewer_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_reach_dedup_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_reach_dedup_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_reach_dedup_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "ad_creatives"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_sets: {
        Row: {
          ad_account_id: string | null
          age_max: number
          age_min: number
          age_range: string
          attribution_setting: string
          audience_id: string | null
          bid_strategy: string
          budget_cents: number
          budget_type: string
          campaign_id: string
          cities: string[]
          clicks_count: number
          conversions_count: number
          conversions_value_cents: number
          countries: string[]
          created_at: string
          delivery_note: string
          device_types: string[]
          excluded_audience_ids: string[]
          excluded_countries: string[]
          frequency_cap_count: number
          frequency_cap_window_hours: number
          gender: string
          id: string
          impressions_count: number
          interests: string
          name: string
          optimization_goal: string
          owner_user_id: string
          placements: string[]
          reach_count: number
          results_count: number
          schedule_end: string | null
          schedule_start: string
          spent_cents: number
          spent_micro_usd: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id?: string | null
          age_max?: number
          age_min?: number
          age_range?: string
          attribution_setting?: string
          audience_id?: string | null
          bid_strategy?: string
          budget_cents?: number
          budget_type?: string
          campaign_id: string
          cities?: string[]
          clicks_count?: number
          conversions_count?: number
          conversions_value_cents?: number
          countries?: string[]
          created_at?: string
          delivery_note?: string
          device_types?: string[]
          excluded_audience_ids?: string[]
          excluded_countries?: string[]
          frequency_cap_count?: number
          frequency_cap_window_hours?: number
          gender?: string
          id?: string
          impressions_count?: number
          interests?: string
          name: string
          optimization_goal?: string
          owner_user_id: string
          placements?: string[]
          reach_count?: number
          results_count?: number
          schedule_end?: string | null
          schedule_start?: string
          spent_cents?: number
          spent_micro_usd?: number
          status?: string
          updated_at?: string
        }
        Update: {
          ad_account_id?: string | null
          age_max?: number
          age_min?: number
          age_range?: string
          attribution_setting?: string
          audience_id?: string | null
          bid_strategy?: string
          budget_cents?: number
          budget_type?: string
          campaign_id?: string
          cities?: string[]
          clicks_count?: number
          conversions_count?: number
          conversions_value_cents?: number
          countries?: string[]
          created_at?: string
          delivery_note?: string
          device_types?: string[]
          excluded_audience_ids?: string[]
          excluded_countries?: string[]
          frequency_cap_count?: number
          frequency_cap_window_hours?: number
          gender?: string
          id?: string
          impressions_count?: number
          interests?: string
          name?: string
          optimization_goal?: string
          owner_user_id?: string
          placements?: string[]
          reach_count?: number
          results_count?: number
          schedule_end?: string | null
          schedule_start?: string
          spent_cents?: number
          spent_micro_usd?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_sets_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_sets_audience_id_fkey"
            columns: ["audience_id"]
            isOneToOne: false
            referencedRelation: "ad_audiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_sets_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_sets_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_verified_views: {
        Row: {
          attention_score: number
          campaign_id: string
          created_at: string
          id: string
          reward_cents: number
          reward_micro_usd: number
          view_duration_ms: number
          view_window_key: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          attention_score: number
          campaign_id: string
          created_at?: string
          id?: string
          reward_cents: number
          reward_micro_usd?: number
          view_duration_ms: number
          view_window_key: string
          viewer_id: string
        }
        Update: {
          attention_score?: number
          campaign_id?: string
          created_at?: string
          id?: string
          reward_cents?: number
          reward_micro_usd?: number
          view_duration_ms?: number
          view_window_key?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_verified_views_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_verified_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_wallet_transactions: {
        Row: {
          actor_user_id: string | null
          ad_account_id: string
          amount_cents: number
          amount_micro_usd: number
          balance_after_cents: number
          created_at: string
          currency: string
          description: string
          escrow_after_cents: number
          id: string
          idempotency_key: string
          owner_user_id: string
          reference_id: string
          reference_type: string
          tx_type: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          ad_account_id: string
          amount_cents: number
          amount_micro_usd?: number
          balance_after_cents: number
          created_at?: string
          currency?: string
          description?: string
          escrow_after_cents: number
          id?: string
          idempotency_key: string
          owner_user_id: string
          reference_id: string
          reference_type: string
          tx_type: string
        }
        Update: {
          actor_user_id?: string | null
          ad_account_id?: string
          amount_cents?: number
          amount_micro_usd?: number
          balance_after_cents?: number
          created_at?: string
          currency?: string
          description?: string
          escrow_after_cents?: number
          id?: string
          idempotency_key?: string
          owner_user_id?: string
          reference_id?: string
          reference_type?: string
          tx_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_wallet_transactions_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_wallet_transactions_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_wallet_transactions_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_message_replies: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          message_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name: string
          body: string
          created_at?: string
          id?: string
          message_id: string
          thread_id: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          message_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_message_replies_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_message_replies_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_message_replies_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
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
      close_friends: {
        Row: {
          created_at: string
          friend_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "close_friends_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "close_friends_user_id_fkey"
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
          is_removed: boolean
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
          is_removed?: boolean
          likes_count?: number
          parent_comment_id?: string | null
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_removed?: boolean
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
      content_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          resolution_note: string
          reviewed_by: string | null
          status: string
          target_id: string
          target_label: string
          target_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id: string
          resolution_note?: string
          reviewed_by?: string | null
          status?: string
          target_id: string
          target_label?: string
          target_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolution_note?: string
          reviewed_by?: string | null
          status?: string
          target_id?: string
          target_label?: string
          target_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      gift_catalog: {
        Row: {
          accent_color: string
          created_at: string
          id: string
          name: string
          remaining_stock: number | null
          stars_cost: number
          tier: string
          total_edition: number | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          created_at?: string
          id: string
          name: string
          remaining_stock?: number | null
          stars_cost: number
          tier: string
          total_edition?: number | null
        }
        Update: {
          accent_color?: string
          created_at?: string
          id?: string
          name?: string
          remaining_stock?: number | null
          stars_cost?: number
          tier?: string
          total_edition?: number | null
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          account_user_id: string
          bucket: string
          created_at: string
          delta_amount: number
          delta_micro_usd: number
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
          delta_micro_usd?: number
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
          delta_micro_usd?: number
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
      live_messages: {
        Row: {
          body: string
          combo_count: number
          created_at: string
          gift_id: string | null
          gift_name: string | null
          gift_stars: number
          id: string
          message_type: string
          sender_avatar: string | null
          sender_id: string
          sender_name: string
          stream_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          combo_count?: number
          created_at?: string
          gift_id?: string | null
          gift_name?: string | null
          gift_stars?: number
          id?: string
          message_type?: string
          sender_avatar?: string | null
          sender_id: string
          sender_name?: string
          stream_id: string
        }
        Update: {
          body?: string
          combo_count?: number
          created_at?: string
          gift_id?: string | null
          gift_name?: string | null
          gift_stars?: number
          id?: string
          message_type?: string
          sender_avatar?: string | null
          sender_id?: string
          sender_name?: string
          stream_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_messages_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          category: string
          cover_url: string | null
          created_at: string
          ended_at: string | null
          host_avatar: string | null
          host_handle: string
          host_id: string
          host_name: string
          host_verified: boolean
          id: string
          likes_count: number
          started_at: string
          status: string
          title: string
          total_stars_earned: number
          viewer_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          cover_url?: string | null
          created_at?: string
          ended_at?: string | null
          host_avatar?: string | null
          host_handle?: string
          host_id: string
          host_name?: string
          host_verified?: boolean
          id?: string
          likes_count?: number
          started_at?: string
          status?: string
          title?: string
          total_stars_earned?: number
          viewer_count?: number
        }
        Update: {
          category?: string
          cover_url?: string | null
          created_at?: string
          ended_at?: string | null
          host_avatar?: string | null
          host_handle?: string
          host_id?: string
          host_name?: string
          host_verified?: boolean
          id?: string
          likes_count?: number
          started_at?: string
          status?: string
          title?: string
          total_stars_earned?: number
          viewer_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_host_id_fkey"
            columns: ["host_id"]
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
      notifications: {
        Row: {
          actor_id: string | null
          body: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          is_read: boolean
          kind: string
          recipient_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          is_read?: boolean
          kind: string
          recipient_id: string
          title: string
        }
        Update: {
          actor_id?: string | null
          body?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          is_read?: boolean
          kind?: string
          recipient_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      owned_gifts: {
        Row: {
          created_at: string
          edition_label: string
          gift_id: string
          gift_name: string
          id: string
          owner_user_id: string
          post_id: string | null
          sender_user_id: string
          serial_number: number
          stars_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edition_label: string
          gift_id: string
          gift_name: string
          id?: string
          owner_user_id: string
          post_id?: string | null
          sender_user_id: string
          serial_number: number
          stars_cost: number
        }
        Update: {
          created_at?: string
          edition_label?: string
          gift_id?: string
          gift_name?: string
          id?: string
          owner_user_id?: string
          post_id?: string | null
          sender_user_id?: string
          serial_number?: number
          stars_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "owned_gifts_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "gift_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "owned_gifts_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "owned_gifts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "owned_gifts_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      page_shop_items: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          image_url: string
          is_active: boolean
          page_id: string
          price_label: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string
          is_active?: boolean
          page_id: string
          price_label: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string
          is_active?: boolean
          page_id?: string
          price_label?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_shop_items_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          avatar_url: string | null
          bio: string
          category: string
          cover_url: string
          created_at: string
          followers_count: number
          handle: string
          headline: string
          id: string
          location: string
          name: string
          owner_id: string
          pinned_gift_id: string
          posts_count: number
          social_links: NonNullable<Json>
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string
          category?: string
          cover_url?: string
          created_at?: string
          followers_count?: number
          handle: string
          headline?: string
          id?: string
          location?: string
          name: string
          owner_id: string
          pinned_gift_id?: string
          posts_count?: number
          social_links?: NonNullable<Json>
          updated_at?: string
          verified?: boolean
        }
        Update: {
          avatar_url?: string | null
          bio?: string
          category?: string
          cover_url?: string
          created_at?: string
          followers_count?: number
          handle?: string
          headline?: string
          id?: string
          location?: string
          name?: string
          owner_id?: string
          pinned_gift_id?: string
          posts_count?: number
          social_links?: NonNullable<Json>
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
      payment_orders: {
        Row: {
          amount_cents: number
          checkout_url: string | null
          created_at: string
          currency: string
          id: string
          metadata: NonNullable<Json>
          paid_at: string | null
          provider: string
          provider_order_id: string | null
          purpose: string
          stars_amount: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          checkout_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          provider: string
          provider_order_id?: string | null
          purpose: string
          stars_amount?: number
          status?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          checkout_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          provider?: string
          provider_order_id?: string | null
          purpose?: string
          stars_amount?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_requests: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          kyc_document_last4: string
          kyc_full_name: string
          kyc_status: string
          payout_destination: string
          payout_rail: string
          source_bucket: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          kyc_document_last4: string
          kyc_full_name: string
          kyc_status?: string
          payout_destination: string
          payout_rail: string
          source_bucket: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          kyc_document_last4?: string
          kyc_full_name?: string
          kyc_status?: string
          payout_destination?: string
          payout_rail?: string
          source_bucket?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_pricing_config: {
        Row: {
          auto_mod_keywords: string[]
          base_cpm_micro_usd: number
          click_multiplier: number
          cpc_micro_usd: number
          cpi_micro_usd: number
          cpl_micro_usd: number
          creator_share_bps: number
          feature_flags: NonNullable<Json>
          id: string
          lead_multiplier: number
          stars_usd_cents_per_100: number
          updated_at: string
          viewer_share_bps: number
        }
        ComputedFields: never
        Insert: {
          auto_mod_keywords?: string[]
          base_cpm_micro_usd?: number
          click_multiplier?: number
          cpc_micro_usd?: number
          cpi_micro_usd?: number
          cpl_micro_usd?: number
          creator_share_bps?: number
          feature_flags?: NonNullable<Json>
          id?: string
          lead_multiplier?: number
          stars_usd_cents_per_100?: number
          updated_at?: string
          viewer_share_bps?: number
        }
        Update: {
          auto_mod_keywords?: string[]
          base_cpm_micro_usd?: number
          click_multiplier?: number
          cpc_micro_usd?: number
          cpi_micro_usd?: number
          cpl_micro_usd?: number
          creator_share_bps?: number
          feature_flags?: NonNullable<Json>
          id?: string
          lead_multiplier?: number
          stars_usd_cents_per_100?: number
          updated_at?: string
          viewer_share_bps?: number
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          broadcast_banner: string
          creator_share_pct: number
          id: string
          maintenance_mode: boolean
          min_payout_cents: number
          platform_share_pct: number
          stars_conversion_bonus_pct: number
          updated_at: string
          usd_to_egp_rate: number
          viewer_share_pct: number
        }
        ComputedFields: never
        Insert: {
          broadcast_banner?: string
          creator_share_pct?: number
          id?: string
          maintenance_mode?: boolean
          min_payout_cents?: number
          platform_share_pct?: number
          stars_conversion_bonus_pct?: number
          updated_at?: string
          usd_to_egp_rate?: number
          viewer_share_pct?: number
        }
        Update: {
          broadcast_banner?: string
          creator_share_pct?: number
          id?: string
          maintenance_mode?: boolean
          min_payout_cents?: number
          platform_share_pct?: number
          stars_conversion_bonus_pct?: number
          updated_at?: string
          usd_to_egp_rate?: number
          viewer_share_pct?: number
        }
        Relationships: []
      }
      platform_treasury: {
        Row: {
          id: string
          platform_revenue_cents: number
          total_blocked_bots: number
          total_verified_views: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          platform_revenue_cents?: number
          total_blocked_bots?: number
          total_verified_views?: number
          updated_at?: string
        }
        Update: {
          id?: string
          platform_revenue_cents?: number
          total_blocked_bots?: number
          total_verified_views?: number
          updated_at?: string
        }
        Relationships: []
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
      post_poll_votes: {
        Row: {
          created_at: string
          option_index: number
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "post_polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_polls: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          options: NonNullable<Json>
          post_id: string
          question: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string
          id?: string
          options?: NonNullable<Json>
          post_id: string
          question: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          options?: NonNullable<Json>
          post_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_polls_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reposts: {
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
            foreignKeyName: "post_reposts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_reposts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_saves: {
        Row: {
          collection_name: string
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          collection_name?: string
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          collection_name?: string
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
          is_removed: boolean
          kind: string
          likes_count: number
          location: string | null
          media_urls: string[]
          quoted_post_id: string | null
          reposts_count: number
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
          is_removed?: boolean
          kind?: string
          likes_count?: number
          location?: string | null
          media_urls?: string[]
          quoted_post_id?: string | null
          reposts_count?: number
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
          is_removed?: boolean
          kind?: string
          likes_count?: number
          location?: string | null
          media_urls?: string[]
          quoted_post_id?: string | null
          reposts_count?: number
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
          {
            foreignKeyName: "posts_quoted_post_id_fkey"
            columns: ["quoted_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ad_interests: string[]
          ad_rewards_enabled: boolean
          auto_subtitles: boolean
          avatar_url: string | null
          badges: string[]
          bio: string
          birth_year: number | null
          category: string
          city: string
          comments_control: string
          country_code: string
          cover_url: string
          created_at: string
          deleted_at: string | null
          external_links: NonNullable<Json>
          followers_count: number
          following_count: number
          full_name: string
          gender: string | null
          handle: string
          headline: string
          hidden_words: string[]
          hide_like_counts: boolean
          id: string
          is_deleted: boolean
          is_suspended: boolean
          last_active_date: string | null
          location: string
          mentions_control: string
          online_status_visible: boolean
          personalized_ads_consent: boolean
          personalized_ads_consented_at: string | null
          pinned_gift_id: string
          pinned_post_ids: string[]
          platform_role: string
          posts_count: number
          private_account: boolean
          sleep_mode_enabled: boolean
          social_links: NonNullable<Json>
          streak_days: number
          two_factor_enabled: boolean
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          ad_interests?: string[]
          ad_rewards_enabled?: boolean
          auto_subtitles?: boolean
          avatar_url?: string | null
          badges?: string[]
          bio?: string
          birth_year?: number | null
          category?: string
          city?: string
          comments_control?: string
          country_code?: string
          cover_url?: string
          created_at?: string
          deleted_at?: string | null
          external_links?: NonNullable<Json>
          followers_count?: number
          following_count?: number
          full_name: string
          gender?: string | null
          handle: string
          headline?: string
          hidden_words?: string[]
          hide_like_counts?: boolean
          id: string
          is_deleted?: boolean
          is_suspended?: boolean
          last_active_date?: string | null
          location?: string
          mentions_control?: string
          online_status_visible?: boolean
          personalized_ads_consent?: boolean
          personalized_ads_consented_at?: string | null
          pinned_gift_id?: string
          pinned_post_ids?: string[]
          platform_role?: string
          posts_count?: number
          private_account?: boolean
          sleep_mode_enabled?: boolean
          social_links?: NonNullable<Json>
          streak_days?: number
          two_factor_enabled?: boolean
          updated_at?: string
          verified?: boolean
        }
        Update: {
          ad_interests?: string[]
          ad_rewards_enabled?: boolean
          auto_subtitles?: boolean
          avatar_url?: string | null
          badges?: string[]
          bio?: string
          birth_year?: number | null
          category?: string
          city?: string
          comments_control?: string
          country_code?: string
          cover_url?: string
          created_at?: string
          deleted_at?: string | null
          external_links?: NonNullable<Json>
          followers_count?: number
          following_count?: number
          full_name?: string
          gender?: string | null
          handle?: string
          headline?: string
          hidden_words?: string[]
          hide_like_counts?: boolean
          id?: string
          is_deleted?: boolean
          is_suspended?: boolean
          last_active_date?: string | null
          location?: string
          mentions_control?: string
          online_status_visible?: boolean
          personalized_ads_consent?: boolean
          personalized_ads_consented_at?: string | null
          pinned_gift_id?: string
          pinned_post_ids?: string[]
          platform_role?: string
          posts_count?: number
          private_account?: boolean
          sleep_mode_enabled?: boolean
          social_links?: NonNullable<Json>
          streak_days?: number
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
      status_notes: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          mood_tag: string
          note_text: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          mood_tag?: string
          note_text: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          mood_tag?: string
          note_text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_notes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          audience: string
          author_id: string
          author_type: string
          author_user_id: string
          caption: string
          created_at: string
          expires_at: string
          filter_id: string
          id: string
          is_archived: boolean
          is_highlighted: boolean
          likes_count: number
          media_type: string
          media_url: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          audience?: string
          author_id: string
          author_type: string
          author_user_id: string
          caption?: string
          created_at?: string
          expires_at?: string
          filter_id?: string
          id?: string
          is_archived?: boolean
          is_highlighted?: boolean
          likes_count?: number
          media_type?: string
          media_url: string
          views_count?: number
        }
        Update: {
          audience?: string
          author_id?: string
          author_type?: string
          author_user_id?: string
          caption?: string
          created_at?: string
          expires_at?: string
          filter_id?: string
          id?: string
          is_archived?: boolean
          is_highlighted?: boolean
          likes_count?: number
          media_type?: string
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
      story_highlight_items: {
        Row: {
          caption: string
          created_at: string
          highlight_id: string
          id: string
          media_type: string
          media_url: string
          story_id: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          highlight_id: string
          id?: string
          media_type?: string
          media_url: string
          story_id?: string | null
        }
        Update: {
          caption?: string
          created_at?: string
          highlight_id?: string
          id?: string
          media_type?: string
          media_url?: string
          story_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "story_highlight_items_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "story_highlights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_highlight_items_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_highlights: {
        Row: {
          cover_url: string
          created_at: string
          id: string
          sort_order: number
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string
          created_at?: string
          id?: string
          sort_order?: number
          title: string
          user_id: string
        }
        Update: {
          cover_url?: string
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_highlights_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_likes: {
        Row: {
          created_at: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_likes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_replies: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          story_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_replies_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_replies_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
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
          allow_comments: boolean
          allow_reactions: boolean
          avatar_url: string | null
          category: string
          content_protection: boolean
          created_at: string
          description: string
          handle: string | null
          id: string
          invite_code: string | null
          is_public: boolean
          kind: string
          member_count: number
          owner_id: string
          requires_approval: boolean
          show_admin_signature: boolean
          slow_mode_sec: number
          star_reactions_enabled: boolean
          title: string
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          ad_revenue_enabled?: boolean
          allow_comments?: boolean
          allow_reactions?: boolean
          avatar_url?: string | null
          category?: string
          content_protection?: boolean
          created_at?: string
          description?: string
          handle?: string | null
          id?: string
          invite_code?: string | null
          is_public?: boolean
          kind: string
          member_count?: number
          owner_id: string
          requires_approval?: boolean
          show_admin_signature?: boolean
          slow_mode_sec?: number
          star_reactions_enabled?: boolean
          title: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          ad_revenue_enabled?: boolean
          allow_comments?: boolean
          allow_reactions?: boolean
          avatar_url?: string | null
          category?: string
          content_protection?: boolean
          created_at?: string
          description?: string
          handle?: string | null
          id?: string
          invite_code?: string | null
          is_public?: boolean
          kind?: string
          member_count?: number
          owner_id?: string
          requires_approval?: boolean
          show_admin_signature?: boolean
          slow_mode_sec?: number
          star_reactions_enabled?: boolean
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
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_mutes: {
        Row: {
          created_at: string
          muted_id: string
          muter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          muted_id: string
          muter_id: string
        }
        Update: {
          created_at?: string
          muted_id?: string
          muter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_mutes_muted_id_fkey"
            columns: ["muted_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_mutes_muter_id_fkey"
            columns: ["muter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_nearby_presence: {
        Row: {
          area_label: string
          coarse_lat: number | null
          coarse_lng: number | null
          discoverable: boolean
          expires_at: string | null
          radius_m: number
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          area_label?: string
          coarse_lat?: number | null
          coarse_lng?: number | null
          discoverable?: boolean
          expires_at?: string | null
          radius_m?: number
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          area_label?: string
          coarse_lat?: number | null
          coarse_lng?: number | null
          discoverable?: boolean
          expires_at?: string | null
          radius_m?: number
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_nearby_presence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_push_tokens: {
        Row: {
          expo_push_token: string
          id: string
          platform: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expo_push_token: string
          id?: string
          platform?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          expo_push_token?: string
          id?: string
          platform?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vault_memories: {
        Row: {
          album_name: string
          caption: string
          created_at: string
          duration_sec: number
          filter_id: string
          id: string
          is_favorite: boolean
          is_secret: boolean
          media_type: string
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_name?: string
          caption?: string
          created_at?: string
          duration_sec?: number
          filter_id?: string
          id?: string
          is_favorite?: boolean
          is_secret?: boolean
          media_type?: string
          storage_path: string
          user_id: string
        }
        Update: {
          album_name?: string
          caption?: string
          created_at?: string
          duration_sec?: number
          filter_id?: string
          id?: string
          is_favorite?: boolean
          is_secret?: boolean
          media_type?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_memories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          category: string
          created_at: string
          id: string
          proof_note: string
          requester_id: string
          review_note: string
          reviewed_by: string | null
          status: string
          target_handle: string
          target_id: string
          target_name: string
          target_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          proof_note?: string
          requester_id: string
          review_note?: string
          reviewed_by?: string | null
          status?: string
          target_handle: string
          target_id: string
          target_name: string
          target_type: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          proof_note?: string
          requester_id?: string
          review_note?: string
          reviewed_by?: string | null
          status?: string
          target_handle?: string
          target_id?: string
          target_name?: string
          target_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_accounts: {
        Row: {
          advertiser_credit_cents: number
          creator_micro_usd: number
          creator_usd_cents: number
          stars_balance: number
          updated_at: string
          user_id: string
          viewer_micro_usd: number
          viewer_usd_cents: number
        }
        ComputedFields: never
        Insert: {
          advertiser_credit_cents?: number
          creator_micro_usd?: number
          creator_usd_cents?: number
          stars_balance?: number
          updated_at?: string
          user_id: string
          viewer_micro_usd?: number
          viewer_usd_cents?: number
        }
        Update: {
          advertiser_credit_cents?: number
          creator_micro_usd?: number
          creator_usd_cents?: number
          stars_balance?: number
          updated_at?: string
          user_id?: string
          viewer_micro_usd?: number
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
      weekly_challenges: {
        Row: {
          created_at: string
          description: string
          ends_at: string
          entries_count: number
          hashtag: string
          id: string
          is_active: boolean
          prize_gift_id: string
          prize_label: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          ends_at?: string
          entries_count?: number
          hashtag: string
          id: string
          is_active?: boolean
          prize_gift_id?: string
          prize_label: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string
          entries_count?: number
          hashtag?: string
          id?: string
          is_active?: boolean
          prize_gift_id?: string
          prize_label?: string
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_ad_account_invitation: {
        Args: { p_invite_token: string }
        Returns: Json
      }
      accept_ad_account_terms: {
        Args: { p_ad_account_id: string }
        Returns: Json
      }
      add_thread_topic: {
        Args: { p_slug: string; p_thread_id: string }
        Returns: Json
      }
      admin_adjust_user_wallet: {
        Args: {
          p_bucket: string
          p_delta: number
          p_reason: string
          p_user_id: string
        }
        Returns: Json
      }
      admin_get_ads_moderation_queue: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_get_dashboard_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_get_reported_thread_messages: {
        Args: { p_report_id: string }
        Returns: Json
      }
      admin_manage_user: {
        Args: { p_action: string; p_user_id: string; p_value?: string }
        Returns: Json
      }
      admin_moderate_ad_campaign: {
        Args: {
          p_campaign_id: string
          p_decision: string
          p_note?: string
          p_reason_code?: string
        }
        Returns: Json
      }
      admin_moderate_post: {
        Args: { p_note?: string; p_post_id: string; p_removed: boolean }
        Returns: Json
      }
      admin_resolve_ad_appeal: {
        Args: { p_appeal_id: string; p_decision: string; p_note?: string }
        Returns: Json
      }
      admin_review_campaign: {
        Args: { p_campaign_id: string; p_decision: string; p_note?: string }
        Returns: Json
      }
      admin_review_payout: {
        Args: { p_decision: string; p_note?: string; p_payout_id: string }
        Returns: Json
      }
      admin_review_report: {
        Args: {
          p_decision: string
          p_note?: string
          p_remove_target?: boolean
          p_report_id: string
        }
        Returns: Json
      }
      admin_review_verification: {
        Args: { p_decision: string; p_note?: string; p_request_id: string }
        Returns: Json
      }
      admin_set_ad_account_restriction: {
        Args: { p_ad_account_id: string; p_reason?: string; p_status: string }
        Returns: Json
      }
      admin_toggle_verified: {
        Args: {
          p_target_id: string
          p_target_type: string
          p_verified: boolean
        }
        Returns: Json
      }
      admin_update_platform_settings: {
        Args: {
          p_broadcast_banner: string
          p_creator_share_pct: number
          p_maintenance_mode: boolean
          p_min_payout_cents: number
          p_stars_bonus_pct: number
          p_usd_to_egp_rate?: number
        }
        Returns: Json
      }
      admin_update_pricing_and_flags: {
        Args: {
          p_auto_mod_keywords: string[]
          p_base_cpm_micro_usd: number
          p_cpc_micro_usd: number
          p_cpi_micro_usd: number
          p_cpl_micro_usd: number
          p_creator_share_bps: number
          p_feature_flags: Json
          p_viewer_share_bps: number
        }
        Returns: Json
      }
      admin_upsert_gift: {
        Args: {
          p_id: string
          p_name: string
          p_remaining_stock?: number
          p_stars_cost: number
          p_tier: string
          p_total_edition?: number
        }
        Returns: Json
      }
      bootstrap_first_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      can_manage_ad_account: {
        Args: { p_account_id: string; p_user_id: string }
        Returns: boolean
      }
      can_post_in_thread: {
        Args: { p_thread_id: string; p_user_id: string }
        Returns: boolean
      }
      can_publish_as_page: {
        Args: { p_page_id: string; p_user_id: string }
        Returns: boolean
      }
      can_read_ad_account: {
        Args: { p_account_id: string; p_user_id: string }
        Returns: boolean
      }
      can_write_ad_campaigns: {
        Args: { p_account_id: string; p_user_id: string }
        Returns: boolean
      }
      check_handle_available: { Args: { p_handle: string }; Returns: boolean }
      convert_viewer_usd_to_stars: {
        Args: { p_usd_cents?: number }
        Returns: Json
      }
      create_ad_campaign: {
        Args: {
          p_ad_text: string
          p_advertiser_avatar: string
          p_advertiser_handle: string
          p_advertiser_id: string
          p_advertiser_name: string
          p_advertiser_type: string
          p_audience_interest: string
          p_audience_location: string
          p_brand_domain: string
          p_budget_cents: number
          p_cta_label: string
          p_image_url: string
          p_objective: string
          p_placement: string
          p_title: string
          p_viewer_reward_cents: number
        }
        Returns: Json
      }
      create_ad_credit_invoice: {
        Args: {
          p_amount_cents: number
          p_currency: string
          p_payment_method_label: string
        }
        Returns: {
          ad_account_id: string
          amount_cents: number
          campaign_title: string
          created_at: string
          currency: string
          entry_type: string
          id: string
          invoice_number: string
          owner_user_id: string
          payment_intent_id: string | null
          payment_method_label: string
          status: string
          subtotal_cents: number
          tax_id: string
          vat_cents: number
        }
        SetofOptions: {
          from: "*"
          to: "ad_invoices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_new_ad_account: {
        Args: {
          p_accept_terms?: boolean
          p_business_name: string
          p_country_code?: string
          p_currency?: string
          p_industry?: string
          p_tax_id?: string
          p_timezone?: string
        }
        Returns: {
          account_code: string
          ad_balance_cents: number
          billing_threshold_cents: number
          business_address: string
          business_name: string
          country_code: string
          created_at: string
          currency: string
          escrow_reserved_cents: number
          id: string
          industry: string
          onboarding_completed: boolean
          opportunity_score: number
          owner_user_id: string
          restriction_reason: string
          spend_cap_cents: number
          status: string
          tax_id: string
          terms_accepted_at: string | null
          timezone: string
          updated_at: string
          website_url: string
        }
        SetofOptions: {
          from: "*"
          to: "ad_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_smart_ad_campaign: {
        Args: {
          p_ad_text: string
          p_advertiser_avatar: string
          p_advertiser_handle: string
          p_advertiser_id: string
          p_advertiser_name: string
          p_advertiser_type: string
          p_age_range: string
          p_app_store_url?: string
          p_audience_interest: string
          p_brand_domain: string
          p_budget_cents: number
          p_budget_type: string
          p_campaign_goal: string
          p_cta_label: string
          p_destination_url?: string
          p_device_target: string
          p_gender_target: string
          p_image_url: string
          p_lead_form_title?: string
          p_placements: string[]
          p_target_countries: string[]
          p_title: string
        }
        Returns: Json
      }
      credit_paid_order: {
        Args: { p_order_id: string; p_provider_order_id?: string }
        Returns: Json
      }
      delete_draft_ad_campaign: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: Json }
      ensure_my_ad_account: {
        Args: { p_business_name?: string }
        Returns: {
          account_code: string
          ad_balance_cents: number
          billing_threshold_cents: number
          business_address: string
          business_name: string
          country_code: string
          created_at: string
          currency: string
          escrow_reserved_cents: number
          id: string
          industry: string
          onboarding_completed: boolean
          opportunity_score: number
          owner_user_id: string
          restriction_reason: string
          spend_cap_cents: number
          status: string
          tax_id: string
          terms_accepted_at: string | null
          timezone: string
          updated_at: string
          website_url: string
        }
        SetofOptions: {
          from: "*"
          to: "ad_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      estimate_target_audience_size: {
        Args: {
          p_age_max?: number
          p_age_min?: number
          p_cities?: string[]
          p_countries?: string[]
          p_gender?: string
        }
        Returns: Json
      }
      evaluate_ad_policy_violations: {
        Args: { p_destination_url?: string; p_text: string; p_title: string }
        Returns: string[]
      }
      find_nearby_people: {
        Args: {
          p_radius_m?: number
          p_viewer_lat?: number
          p_viewer_lng?: number
        }
        Returns: {
          area_label: string
          avatar_url: string
          bio: string
          distance_bucket_m: number
          full_name: string
          handle: string
          last_active_label: string
          user_id: string
          verified: boolean
        }[]
      }
      find_profile_by_handle: {
        Args: { p_handle: string }
        Returns: {
          avatar_url: string
          full_name: string
          handle: string
          id: string
        }[]
      }
      get_ad_account_role: {
        Args: { p_account_id: string; p_user_id: string }
        Returns: string
      }
      get_ad_currency_fx_rate: { Args: { p_currency: string }; Returns: number }
      get_ads_analytics_report: {
        Args: {
          p_ad_account_id: string
          p_breakdown?: string
          p_end_date?: string
          p_start_date?: string
        }
        Returns: Json
      }
      get_public_ad_render_meta: {
        Args: { p_campaign_ids: string[] }
        Returns: {
          app_store_url: string
          brand_domain: string
          campaign_goal: string
          cta_label: string
          destination_url: string
          id: string
          lead_form_title: string
        }[]
      }
      get_public_seo_entity: {
        Args: { p_identifier: string; p_kind: string }
        Returns: Json
      }
      get_public_seo_sitemap_batch: {
        Args: { p_limit?: number; p_section?: string }
        Returns: Json
      }
      create_support_ticket_v1: {
        Args: {
          p_subject: string
          p_body: string
          p_category?: string
          p_priority?: string
          p_source?: string
          p_ad_account_id?: string | null
          p_related_campaign_id?: string | null
          p_related_payment_intent_id?: string | null
          p_attachment_url?: string
        }
        Returns: Json
      }
      get_user_support_tickets_v1: {
        Args: { p_ad_account_id?: string | null }
        Returns: Json
      }
      mark_support_ticket_read_v1: {
        Args: { p_ticket_id: string }
        Returns: Json
      }
      reply_support_ticket_user_v1: {
        Args: {
          p_ticket_id: string
          p_body: string
          p_attachment_url?: string
        }
        Returns: Json
      }
      update_support_ticket_status_user_v1: {
        Args: {
          p_ticket_id: string
          p_action: string
        }
        Returns: Json
      }
      admin_get_support_tickets_v1: {
        Args: {
          p_status?: string
          p_category?: string
          p_source?: string
        }
        Returns: Json
      }
      admin_reply_and_manage_support_ticket_v1: {
        Args: {
          p_ticket_id: string
          p_body?: string
          p_new_status?: string | null
          p_new_priority?: string | null
          p_is_internal_note?: boolean
          p_attachment_url?: string
        }
        Returns: Json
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
      ingest_pixel_event_service: {
        Args: {
          p_consent_granted?: boolean
          p_currency?: string
          p_domain?: string
          p_egclid?: string
          p_event_id: string
          p_event_name: string
          p_ip_hash?: string
          p_metadata?: Json
          p_page_url?: string
          p_pixel_code: string
          p_source?: string
          p_ua_hash?: string
          p_value_cents?: number
        }
        Returns: Json
      }
      invite_or_assign_ad_account_member: {
        Args: { p_ad_account_id: string; p_identifier: string; p_role: string }
        Returns: Json
      }
      is_campaign_deliverable: {
        Args: { p_campaign_id: string }
        Returns: boolean
      }
      is_page_manager: {
        Args: { p_page_id: string; p_user_id: string }
        Returns: boolean
      }
      is_platform_admin: { Args: { p_user_id: string }; Returns: boolean }
      is_thread_member: {
        Args: { p_thread_id: string; p_user_id: string }
        Returns: boolean
      }
      like_live_stream: {
        Args: { p_delta?: number; p_stream_id: string }
        Returns: number
      }
      list_my_ad_accounts: { Args: Record<PropertyKey, never>; Returns: Json }
      publish_ad_campaign_drafts: {
        Args: { p_campaign_ids: string[] }
        Returns: Json
      }
      record_daily_checkin: { Args: Record<PropertyKey, never>; Returns: Json }
      record_pixel_test_event: { Args: { p_pixel_id: string }; Returns: Json }
      record_verified_ad_view: {
        Args: {
          p_attention_signals?: Json
          p_campaign_id: string
          p_host_creator_id?: string
          p_view_duration_ms: number
        }
        Returns: Json
      }
      remove_ad_account_member: {
        Args: { p_ad_account_id: string; p_member_user_id: string }
        Returns: Json
      }
      report_thread_safety: {
        Args: { p_details?: string; p_reason?: string; p_thread_id: string }
        Returns: Json
      }
      send_collectible_gift: {
        Args: {
          p_gift_id: string
          p_post_id?: string
          p_recipient_user_id?: string
        }
        Returns: Json
      }
      send_live_gift: {
        Args: { p_combo_count?: number; p_gift_id: string; p_stream_id: string }
        Returns: Json
      }
      serve_targeted_ads: {
        Args: {
          p_city?: string
          p_country?: string
          p_device?: string
          p_include_self_for_test?: boolean
          p_limit?: number
          p_placement?: string
        }
        Returns: Json
      }
      settle_ad_delivery_event_service: {
        Args: {
          p_allow_sandbox_self?: boolean
          p_event_type: string
          p_ip_hash?: string
          p_token_id: string
          p_token_secret: string
          p_ua_hash?: string
          p_viewer_id: string
        }
        Returns: Json
      }
      settle_ad_payment_intent_service: {
        Args: {
          p_card_brand?: string
          p_card_last4?: string
          p_card_token_ref?: string
          p_failure_reason?: string
          p_intent_id: string
          p_outcome: string
          p_provider_tx_id?: string
        }
        Returns: Json
      }
      start_direct_thread: {
        Args: { p_target_handle: string }
        Returns: string
      }
      stop_campaign_and_refund_escrow: {
        Args: { p_campaign_id: string; p_target_status?: string }
        Returns: Json
      }
      submit_ad_campaign_appeal: {
        Args: { p_appeal_reason: string; p_campaign_id: string }
        Returns: Json
      }
      submit_ad_lead: {
        Args: {
          p_campaign_id: string
          p_lead_email?: string
          p_lead_name: string
          p_lead_note?: string
          p_lead_phone: string
        }
        Returns: Json
      }
      submit_payout_request: {
        Args: {
          p_amount_cents: number
          p_kyc_document_last4: string
          p_kyc_full_name: string
          p_payout_destination: string
          p_payout_rail: string
          p_source_bucket: string
        }
        Returns: Json
      }
      toggle_ad_campaign_pause: {
        Args: { p_campaign_id: string; p_paused: boolean }
        Returns: Json
      }
      unlock_star_message: { Args: { p_message_id: string }; Returns: Json }
      update_ad_account_business_profile: {
        Args: {
          p_accept_terms?: boolean
          p_ad_account_id: string
          p_business_address?: string
          p_business_name: string
          p_country_code?: string
          p_currency?: string
          p_industry?: string
          p_spend_cap_cents?: number
          p_tax_id?: string
          p_timezone?: string
          p_website_url?: string
        }
        Returns: {
          account_code: string
          ad_balance_cents: number
          billing_threshold_cents: number
          business_address: string
          business_name: string
          country_code: string
          created_at: string
          currency: string
          escrow_reserved_cents: number
          id: string
          industry: string
          onboarding_completed: boolean
          opportunity_score: number
          owner_user_id: string
          restriction_reason: string
          spend_cap_cents: number
          status: string
          tax_id: string
          terms_accepted_at: string | null
          timezone: string
          updated_at: string
          website_url: string
        }
        SetofOptions: {
          from: "*"
          to: "ad_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_my_nearby_presence: {
        Args: {
          p_area_label?: string
          p_discoverable: boolean
          p_duration_hours?: number
          p_lat?: number
          p_lng?: number
          p_radius_m?: number
          p_visibility?: string
        }
        Returns: Json
      }
      update_thread_settings: {
        Args: {
          p_allow_comments?: boolean
          p_allow_reactions?: boolean
          p_avatar_url?: string
          p_category?: string
          p_content_protection?: boolean
          p_description?: string
          p_handle?: string
          p_is_public?: boolean
          p_regenerate_invite?: boolean
          p_requires_approval?: boolean
          p_show_admin_signature?: boolean
          p_slow_mode_sec?: number
          p_star_reactions_enabled?: boolean
          p_thread_id: string
          p_title?: string
        }
        Returns: Json
      }
      upsert_ad_campaign_hierarchy: { Args: { p_payload: Json }; Returns: Json }
      vote_in_poll: {
        Args: { p_option_index: number; p_poll_id: string }
        Returns: Json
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
