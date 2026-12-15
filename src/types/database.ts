export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      products: {
        Row: {
          id: string
          created_at: string
          brand: string
          name: string
          generic_type: string
          category: 'spirit' | 'liqueur' | 'bitter' | 'syrup' | 'wine' | 'other'
          abv: number | null
          upc: string | null
          confirmed: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          brand: string
          name: string
          generic_type: string
          category: 'spirit' | 'liqueur' | 'bitter' | 'syrup' | 'wine' | 'other'
          abv?: number | null
          upc?: string | null
          confirmed?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          brand?: string
          name?: string
          generic_type?: string
          category?: 'spirit' | 'liqueur' | 'bitter' | 'syrup' | 'wine' | 'other'
          abv?: number | null
          upc?: string | null
          confirmed?: boolean
        }
        Relationships: []
      }
      inventory: {
        Row: {
          id: string
          created_at: string
          user_id: string
          product_id: string
          fill_level: 'full' | 'partial' | 'low'
          added_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          user_id: string
          product_id: string
          fill_level?: 'full' | 'partial' | 'low'
          added_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string
          product_id?: string
          fill_level?: 'full' | 'partial' | 'low'
          added_at?: string
        }
        Relationships: []
      }
      recipes: {
        Row: {
          id: string
          created_at: string
          user_id: string | null
          name: string
          kind: 'classic' | 'modern' | 'twist' | 'custom' | 'mocktail'
          spec_hash: string | null
          specs: Json
          glass: string
          garnish: string | null
          steps: Json
          note: string | null
          tested: boolean
          rating: number | null
          image_path: string | null
          source: string | null
          flavors: string[]
          color: string | null
          origin_country: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          user_id?: string | null
          name: string
          kind: 'classic' | 'modern' | 'twist' | 'custom' | 'mocktail'
          spec_hash?: string | null
          specs: Json
          glass: string
          garnish?: string | null
          steps: Json
          note?: string | null
          tested?: boolean
          rating?: number | null
          image_path?: string | null
          source?: string | null
          flavors?: string[]
          color?: string | null
          origin_country?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string | null
          name?: string
          kind?: 'classic' | 'modern' | 'twist' | 'custom' | 'mocktail'
          spec_hash?: string | null
          specs?: Json
          glass?: string
          garnish?: string | null
          steps?: Json
          note?: string | null
          tested?: boolean
          rating?: number | null
          image_path?: string | null
          source?: string | null
          flavors?: string[]
          color?: string | null
          origin_country?: string | null
        }
        Relationships: []
      }
      recipe_ingredients: {
        Row: {
          id: string
          created_at: string
          recipe_id: string
          generic_type: string
          amount: number
          unit: string
          optional: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          recipe_id: string
          generic_type: string
          amount: number
          unit: string
          optional?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          recipe_id?: string
          generic_type?: string
          amount?: number
          unit?: string
          optional?: boolean
        }
        Relationships: []
      }
      recipe_log: {
        Row: {
          id: string
          user_id: string
          recipe_id: string
          made_count: number
          last_made_at: string | null
          rating: number | null
          is_favorite: boolean
          want_to_try: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          recipe_id: string
          made_count?: number
          last_made_at?: string | null
          rating?: number | null
          is_favorite?: boolean
          want_to_try?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          recipe_id?: string
          made_count?: number
          last_made_at?: string | null
          rating?: number | null
          is_favorite?: boolean
          want_to_try?: boolean
          created_at?: string
        }
        Relationships: []
      }
      user_prefs: {
        Row: {
          id: string
          created_at: string
          user_id: string
          no_egg: boolean
          no_dairy: boolean
          units: 'oz' | 'ml'
        }
        Insert: {
          id?: string
          created_at?: string
          user_id: string
          no_egg?: boolean
          no_dairy?: boolean
          units?: 'oz' | 'ml'
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string
          no_egg?: boolean
          no_dairy?: boolean
          units?: 'oz' | 'ml'
        }
        Relationships: []
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
    CompositeTypes: {}
  }
}
