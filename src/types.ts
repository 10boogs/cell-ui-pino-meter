export type Title = {
  id: string
  title: string
  year: number
  poster_url: string | null
  rating: number
  review: string
  type: string
  created_at: string
}

export type UserProfile = {
  display_name: string
  is_admin: boolean
}

export type ReviewComment = {
  id: string
  title_id: string
  review_user_id: string | null
  parent_comment_id: string | null
  user_id: string | null
  display_name: string
  body: string
  created_at: string
  profiles: { is_admin: boolean } | null
}
