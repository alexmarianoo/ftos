export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      agent_runs: {
        Row: {
          agent_name: string;
          finished_at: string | null;
          id: string;
          items_found: number;
          items_upserted: number;
          metadata: Json;
          region: string | null;
          run_type: string;
          started_at: string;
          status: string;
          summary: string | null;
        };
        Insert: {
          agent_name: string;
          finished_at?: string | null;
          id?: string;
          items_found?: number;
          items_upserted?: number;
          metadata?: Json;
          region?: string | null;
          run_type: string;
          started_at?: string;
          status?: string;
          summary?: string | null;
        };
        Update: {
          agent_name?: string;
          finished_at?: string | null;
          id?: string;
          items_found?: number;
          items_upserted?: number;
          metadata?: Json;
          region?: string | null;
          run_type?: string;
          started_at?: string;
          status?: string;
          summary?: string | null;
        };
        Relationships: [];
      };
      approved_users: {
        Row: {
          created_at: string;
          email: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      cities: {
        Row: {
          census_year: number | null;
          county_name: string | null;
          created_at: string;
          geoid: string;
          id: string;
          latitude: number | null;
          location: unknown;
          longitude: number | null;
          median_household_income: number | null;
          name: string;
          per_capita_income: number | null;
          population: number | null;
          state_code: string;
          state_name: string | null;
          updated_at: string;
        };
        Insert: {
          census_year?: number | null;
          county_name?: string | null;
          created_at?: string;
          geoid: string;
          id?: string;
          latitude?: number | null;
          location?: unknown;
          longitude?: number | null;
          median_household_income?: number | null;
          name: string;
          per_capita_income?: number | null;
          population?: number | null;
          state_code: string;
          state_name?: string | null;
          updated_at?: string;
        };
        Update: {
          census_year?: number | null;
          county_name?: string | null;
          created_at?: string;
          geoid?: string;
          id?: string;
          latitude?: number | null;
          location?: unknown;
          longitude?: number | null;
          median_household_income?: number | null;
          name?: string;
          per_capita_income?: number | null;
          population?: number | null;
          state_code?: string;
          state_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      land_listings: {
        Row: {
          acres: number | null;
          address: string | null;
          agent_name: string | null;
          city: string;
          city_id: string | null;
          created_at: string;
          deal_type: string;
          first_seen_at: string;
          fits_courts_estimate: number | null;
          id: string;
          last_seen_at: string;
          latitude: number | null;
          location: unknown;
          longitude: number | null;
          monthly_price_usd: number | null;
          notes: string | null;
          price_raw: string | null;
          raw_metadata: Json;
          sale_price_usd: number | null;
          source: string;
          source_url: string;
          sqft: number | null;
          state_code: string;
          status: string;
          title: string;
          updated_at: string;
          zip_code: string | null;
          zoning: string | null;
        };
        Insert: {
          acres?: number | null;
          address?: string | null;
          agent_name?: string | null;
          city: string;
          city_id?: string | null;
          created_at?: string;
          deal_type?: string;
          first_seen_at?: string;
          fits_courts_estimate?: number | null;
          id?: string;
          last_seen_at?: string;
          latitude?: number | null;
          location?: unknown;
          longitude?: number | null;
          monthly_price_usd?: number | null;
          notes?: string | null;
          price_raw?: string | null;
          raw_metadata?: Json;
          sale_price_usd?: number | null;
          source: string;
          source_url: string;
          sqft?: number | null;
          state_code: string;
          status?: string;
          title: string;
          updated_at?: string;
          zip_code?: string | null;
          zoning?: string | null;
        };
        Update: {
          acres?: number | null;
          address?: string | null;
          agent_name?: string | null;
          city?: string;
          city_id?: string | null;
          created_at?: string;
          deal_type?: string;
          first_seen_at?: string;
          fits_courts_estimate?: number | null;
          id?: string;
          last_seen_at?: string;
          latitude?: number | null;
          location?: unknown;
          longitude?: number | null;
          monthly_price_usd?: number | null;
          notes?: string | null;
          price_raw?: string | null;
          raw_metadata?: Json;
          sale_price_usd?: number | null;
          source?: string;
          source_url?: string;
          sqft?: number | null;
          state_code?: string;
          status?: string;
          title?: string;
          updated_at?: string;
          zip_code?: string | null;
          zoning?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "land_listings_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      score_settings: {
        Row: {
          id: number;
          income_weight: number;
          land_listings_weight: number;
          min_population: number;
          per_capita_share: number;
          population_cap: number;
          population_weight: number;
          underserved_weight: number;
          updated_at: string;
          zero_court_underserved_score: number;
          include_osm_courts: boolean;
          include_school_courts: boolean;
        };
        Insert: {
          id?: number;
          income_weight?: number;
          land_listings_weight?: number;
          min_population?: number;
          per_capita_share?: number;
          population_cap?: number;
          population_weight?: number;
          underserved_weight?: number;
          updated_at?: string;
          zero_court_underserved_score?: number;
          include_osm_courts?: boolean;
          include_school_courts?: boolean;
        };
        Update: {
          id?: number;
          income_weight?: number;
          land_listings_weight?: number;
          min_population?: number;
          per_capita_share?: number;
          population_cap?: number;
          population_weight?: number;
          underserved_weight?: number;
          updated_at?: string;
          zero_court_underserved_score?: number;
          include_osm_courts?: boolean;
          include_school_courts?: boolean;
        };
        Relationships: [];
      };
      market_scores: {
        Row: {
          active_land_listings: number;
          city_id: string;
          computed_at: string;
          id: string;
          opportunity_score: number | null;
          people_per_court: number | null;
          score_breakdown: Json;
          total_courts: number;
          total_facilities: number;
          usta_facilities: number;
        };
        Insert: {
          active_land_listings?: number;
          city_id: string;
          computed_at?: string;
          id?: string;
          opportunity_score?: number | null;
          people_per_court?: number | null;
          score_breakdown?: Json;
          total_courts?: number;
          total_facilities?: number;
          usta_facilities?: number;
        };
        Update: {
          active_land_listings?: number;
          city_id?: string;
          computed_at?: string;
          id?: string;
          opportunity_score?: number | null;
          people_per_court?: number | null;
          score_breakdown?: Json;
          total_courts?: number;
          total_facilities?: number;
          usta_facilities?: number;
        };
        Relationships: [
          {
            foreignKeyName: "market_scores_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: true;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      tennis_facilities: {
        Row: {
          address: string | null;
          city: string | null;
          city_id: string | null;
          court_count: number | null;
          created_at: string;
          external_id: string | null;
          facility_type: string | null;
          has_lights: boolean | null;
          id: string;
          indoor_courts: number | null;
          is_public: boolean | null;
          is_school: boolean;
          latitude: number;
          location: unknown;
          longitude: number;
          name: string;
          outdoor_courts: number | null;
          phone: string | null;
          raw_metadata: Json;
          source: string;
          state_code: string | null;
          surface_types: string[] | null;
          updated_at: string;
          verified_at: string | null;
          website: string | null;
          zip_code: string | null;
        };
        Insert: {
          address?: string | null;
          city?: string | null;
          city_id?: string | null;
          court_count?: number | null;
          created_at?: string;
          external_id?: string | null;
          facility_type?: string | null;
          has_lights?: boolean | null;
          id?: string;
          indoor_courts?: number | null;
          is_public?: boolean | null;
          is_school?: boolean;
          latitude: number;
          location?: unknown;
          longitude: number;
          name: string;
          outdoor_courts?: number | null;
          phone?: string | null;
          raw_metadata?: Json;
          source: string;
          state_code?: string | null;
          surface_types?: string[] | null;
          updated_at?: string;
          verified_at?: string | null;
          website?: string | null;
          zip_code?: string | null;
        };
        Update: {
          address?: string | null;
          city?: string | null;
          city_id?: string | null;
          court_count?: number | null;
          created_at?: string;
          external_id?: string | null;
          facility_type?: string | null;
          has_lights?: boolean | null;
          id?: string;
          indoor_courts?: number | null;
          is_public?: boolean | null;
          is_school?: boolean;
          latitude?: number;
          location?: unknown;
          longitude?: number;
          name?: string;
          outdoor_courts?: number | null;
          phone?: string | null;
          raw_metadata?: Json;
          source?: string;
          state_code?: string | null;
          surface_types?: string[] | null;
          updated_at?: string;
          verified_at?: string | null;
          website?: string | null;
          zip_code?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tennis_facilities_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_approved_user: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      recalculate_market_scores: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
