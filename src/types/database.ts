export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          is_admin: boolean
          created_at: string
        }
        Insert: {
          id: string
          display_name: string
          is_admin?: boolean
          created_at?: string
        }
        Update: {
          display_name?: string
        }
        Relationships: []
      }
      titles: {
        Row: {
          id: string
          title: string
          year: number
          poster_url: string | null
          rating: number
          review: string
          created_by: string
          created_at: string
          type: string
        }
        Insert: {
          id?: string
          title: string
          year: number
          poster_url?: string | null
          rating: number
          review: string
          created_by: string
          created_at?: string
          type: string
        }
        Update: {
          title?: string
          year?: number
          poster_url?: string | null
          rating?: number
          review?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: 'movies_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      reviews: {
        Row: {
          id: string
          title_id: string
          user_id: string
          rating: number
          body: string
          created_at: string
        }
        Insert: {
          id?: string
          title_id: string
          user_id: string
          rating: number
          body: string
          created_at?: string
        }
        Update: {
          title_id?: string
          user_id?: string
          rating?: number
          body?: string
        }
        Relationships: [
          {
            foreignKeyName: 'reviews_movie_id_fkey'
            columns: ['title_id']
            isOneToOne: false
            referencedRelation: 'titles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reviews_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      title_ratings: {
        Row: {
          title_id: string
          user_id: string
          rating: number
          created_at: string
          review: string | null
        }
        Insert: {
          title_id: string
          user_id: string
          rating: number
          created_at?: string
          review?: string | null
        }
        Update: {
          rating?: number
          review?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'title_ratings_title_id_fkey'
            columns: ['title_id']
            isOneToOne: false
            referencedRelation: 'titles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'title_ratings_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      comments: {
        Row: {
          id: string
          title_id: string
          review_user_id: string | null
          parent_comment_id: string | null
          user_id: string | null
          display_name: string
          body: string
          created_at: string
        }
        Insert: {
          id?: string
          title_id: string
          review_user_id?: string | null
          parent_comment_id?: string | null
          user_id?: string | null
          display_name: string
          body: string
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: [
          {
            foreignKeyName: 'comments_title_id_fkey'
            columns: ['title_id']
            isOneToOne: false
            referencedRelation: 'titles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'comments_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'comments_review_title_fkey'
            columns: ['title_id', 'review_user_id']
            isOneToOne: false
            referencedRelation: 'title_ratings'
            referencedColumns: ['title_id', 'user_id']
          },
          {
            foreignKeyName: 'comments_parent_same_review_fkey'
            columns: ['parent_comment_id', 'title_id', 'review_user_id']
            isOneToOne: false
            referencedRelation: 'comments'
            referencedColumns: ['id', 'title_id', 'review_user_id']
          },
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
