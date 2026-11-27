import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseClient } from '../lib/supabase'
import type { ReviewComment, Title, UserProfile } from '../types'
import PizzaRating from './PizzaRating'
import PizzaRatingInput from './PizzaRatingInput'

type RatingRecord = {
  user_id: string
  rating: number
  review: string | null
  created_at: string
  profiles: { display_name: string } | null
}

type TitleDetailProps = {
  title: Title
  session: Session | null
  profile: UserProfile | null
  profileLoading: boolean
  isAdmin: boolean
  onBack: () => void
  onSignIn: () => void
  onEditTitle: () => void
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

function TitleDetail({
  title,
  session,
  profile,
  profileLoading,
  isAdmin,
  onBack,
  onSignIn,
  onEditTitle,
}: TitleDetailProps) {
  const [ratings, setRatings] = useState<RatingRecord[]>([])
  const [comments, setComments] = useState<ReviewComment[]>([])
  const [ratingDraft, setRatingDraft] = useState('')
  const [reviewDraft, setReviewDraft] = useState('')
  const [guestName, setGuestName] = useState('')
  const [commentBody, setCommentBody] = useState('')
  const [replyTarget, setReplyTarget] = useState<ReviewComment | null>(null)
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingReview, setIsSavingReview] = useState(false)
  const [isSavingComment, setIsSavingComment] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reviewMessage, setReviewMessage] = useState<string | null>(null)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [commentError, setCommentError] = useState<string | null>(null)
  const userId = session?.user.id

  const loadDetail = useCallback(async () => {
    try {
      const supabase = getSupabaseClient()
      const [ratingResult, commentResult] = await Promise.all([
        supabase
          .from('title_ratings')
          .select('user_id,rating,review,created_at,profiles(display_name)')
          .eq('title_id', title.id)
          .order('created_at', { ascending: false })
          .returns<RatingRecord[]>(),
        supabase
          .from('comments')
          .select(
            'id,title_id,parent_comment_id,user_id,display_name,body,created_at',
          )
          .eq('title_id', title.id)
          .order('created_at', { ascending: true })
          .returns<ReviewComment[]>(),
      ])

      if (ratingResult.error) {
        throw ratingResult.error
      }
      if (commentResult.error) {
        throw commentResult.error
      }

      const nextRatings = ratingResult.data ?? []
      setRatings(nextRatings)
      setComments(commentResult.data ?? [])
      const ownRating = nextRatings.find((rating) => rating.user_id === userId)
      setRatingDraft(
        ownRating
          ? String(Math.max(1, Math.round(Number(ownRating.rating))))
          : '',
      )
      setReviewDraft(ownRating?.review ?? '')
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }, [title.id, userId])

  useEffect(() => {
    let isActive = true
    queueMicrotask(() => {
      if (isActive) {
        void loadDetail()
      }
    })

    return () => {
      isActive = false
    }
  }, [loadDetail])

  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, item) => sum + Number(item.rating), 0) /
        ratings.length
      : null
  const ownRating = ratings.find((rating) => rating.user_id === userId)
  const hasOwnReview = Boolean(ownRating?.review?.trim())
  const communityReviews = ratings.filter((rating) => rating.review?.trim())

  async function handleReviewSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setReviewMessage(null)
    setReviewError(null)

    if (!session) {
      onSignIn()
      return
    }
    if (!ratingDraft) {
      setReviewError('Choose a pizza-slice rating first.')
      return
    }
    if (!reviewDraft.trim()) {
      setReviewError('Write a review before saving.')
      return
    }

    setIsSavingReview(true)
    try {
      const { error } = await getSupabaseClient()
        .from('title_ratings')
        .upsert(
          {
            title_id: title.id,
            user_id: session.user.id,
            rating: Number(ratingDraft),
            review: reviewDraft.trim(),
          },
          { onConflict: 'title_id,user_id' },
        )

      if (error) {
        throw error
      }

      setReviewMessage('Your review is saved.')
      setIsReviewDialogOpen(false)
      await loadDetail()
    } catch (error) {
      setReviewError(getErrorMessage(error))
    } finally {
      setIsSavingReview(false)
    }
  }

  function openReviewDialog() {
    setRatingDraft(
      ownRating
        ? String(Math.max(1, Math.round(Number(ownRating.rating))))
        : '',
    )
    setReviewDraft(ownRating?.review ?? '')
    setReviewError(null)
    setReviewMessage(null)
    setIsReviewDialogOpen(true)
  }

  function closeReviewDialog() {
    setIsReviewDialogOpen(false)
    setReviewError(null)
  }

  async function handleCommentSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setCommentError(null)

    const name = session ? profile?.display_name : guestName.trim()
    if (!name) {
      setCommentError(
        session
          ? 'Your profile name is still loading. Try again in a moment.'
          : 'Enter a display name for your comment.',
      )
      return
    }

    setIsSavingComment(true)
    try {
      const { error } = await getSupabaseClient()
        .from('comments')
        .insert({
          title_id: title.id,
          parent_comment_id: replyTarget?.id ?? null,
          user_id: session?.user.id ?? null,
          display_name: name,
          body: commentBody.trim(),
        })

      if (error) {
        throw error
      }

      setCommentBody('')
      setReplyTarget(null)
      await loadDetail()
    } catch (error) {
      setCommentError(getErrorMessage(error))
    } finally {
      setIsSavingComment(false)
    }
  }

  const commentsByParent = new Map<string | null, ReviewComment[]>()
  for (const comment of comments) {
    const parentId = comment.parent_comment_id
    const siblings = commentsByParent.get(parentId) ?? []
    siblings.push(comment)
    commentsByParent.set(parentId, siblings)
  }

  function renderCommentTree(parentId: string | null, depth = 0) {
    const children = commentsByParent.get(parentId) ?? []
    if (children.length === 0) {
      return null
    }

    return (
      <ol className="comment-list">
        {children.map((comment) => (
          <li className="comment-item" key={comment.id}>
            <article
              className="comment-card"
              style={{ marginLeft: `${Math.min(depth, 4) * 14}px` }}
            >
              <div className="comment-meta">
                <strong>{comment.display_name}</strong>
                <time dateTime={comment.created_at}>
                  {new Date(comment.created_at).toLocaleDateString()}
                </time>
              </div>
              <p>{comment.body}</p>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setReplyTarget(comment)
                  setCommentError(null)
                }}
              >
                Reply
              </button>
            </article>
            {renderCommentTree(comment.id, depth + 1)}
          </li>
        ))}
      </ol>
    )
  }

  return (
    <article className="title-detail">
      <button className="back-button" type="button" onClick={onBack}>
        <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
        Back
      </button>

      <div className="detail-heading">
        <div>
          <p className="eyebrow">
            {title.type === 'tv' ? 'Pino reviews this show' : 'Pino reviews this movie'}
          </p>
          <h2>{title.title}</h2>
          <p className="detail-meta">
            {title.year} <span aria-hidden="true">/</span>{' '}
            {title.type === 'tv' ? 'TV show' : 'Movie'}
          </p>
          {isAdmin && (
            <button
              className="title-open"
              type="button"
              onClick={onEditTitle}
            >
              Edit Pino&apos;s review
            </button>
          )}
        </div>
        {title.poster_url && (
          <img
            className="detail-poster"
            src={title.poster_url}
            alt={`${title.title} poster`}
          />
        )}
      </div>

      <section className="pino-review" aria-labelledby="pino-review-title">
        <div className="pino-rating">
          <span>Pino Meter</span>
          <PizzaRating rating={Number(title.rating)} />
        </div>
        <h3 id="pino-review-title">Pino&apos;s take</h3>
        <p>{title.review}</p>
      </section>

      <section className="community-panel" aria-labelledby="community-title">
        <div className="community-heading">
          <h3 id="community-title">The group verdict</h3>
          <p className="community-average">
            {averageRating === null
              ? 'No ratings yet'
              : (
                <PizzaRating rating={averageRating} />
              )}
            {ratings.length > 0 && (
              <span className="community-rating-count">
                {' '}
                ({ratings.length} {ratings.length === 1 ? 'rating' : 'ratings'})
              </span>
            )}
          </p>
        </div>
        {loadError && (
          <p className="form-message form-error" role="alert">
            {loadError}
          </p>
        )}
      </section>

      <section
        className="community-reviews"
        aria-labelledby="community-reviews-title"
      >
        <div className="community-heading">
          <div>
            <h3 id="community-reviews-title">Community reviews</h3>
          </div>
          <div className="community-review-heading-actions">
            <span className="section-note">
              {communityReviews.length}{' '}
              {communityReviews.length === 1 ? 'review' : 'reviews'}
            </span>
            {session ? (
              !hasOwnReview && (
                <button
                  className="form-submit"
                  type="button"
                  disabled={isLoading || Boolean(loadError)}
                  onClick={openReviewDialog}
                >
                  Write a review
                </button>
              )
            ) : (
              <button
                className="form-submit"
                type="button"
                onClick={onSignIn}
              >
                Sign in to review
              </button>
            )}
          </div>
        </div>
        {reviewMessage && (
          <p className="form-message" role="status">
            {reviewMessage}
          </p>
        )}
        {isLoading ? (
          <p className="detail-loading" aria-live="polite">
            Loading community reviews...
          </p>
        ) : loadError ? (
          <p className="detail-loading">Community reviews could not be loaded.</p>
        ) : communityReviews.length > 0 ? (
          <ul className="community-review-list">
            {communityReviews.map((review) => (
              <li key={review.user_id}>
                <article className="pino-review community-review">
                  <div className="pino-rating">
                    <div className="community-review-author">
                      <strong>
                        {review.profiles?.display_name ?? 'Community member'}
                      </strong>
                      {session && review.user_id === userId && (
                        <button
                          className="text-button"
                          type="button"
                          onClick={openReviewDialog}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <PizzaRating rating={Number(review.rating)} />
                  </div>
                  <p>{review.review}</p>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="detail-loading">
            No community reviews yet. Be the first to write one.
          </p>
        )}
      </section>

      {isReviewDialogOpen && session && (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReviewDialog()
            }
          }}
        >
          <section
            className="auth-dialog community-review-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="community-review-dialog-title"
          >
            <button
              className="dialog-close"
              type="button"
              aria-label="Close review dialog"
              onClick={closeReviewDialog}
            >
              x
            </button>
            <p className="eyebrow">Community review</p>
            <h2 id="community-review-dialog-title">
              {hasOwnReview ? 'Edit your review' : 'Write a review'}
            </h2>
            <p className="community-review-dialog-note">
              One review per title. You can edit it later.
            </p>
            <form
              className="community-review-form"
              onSubmit={handleReviewSubmit}
            >
              <fieldset className="rating-input-field">
                <legend>Your rating</legend>
                <PizzaRatingInput
                  value={ratingDraft}
                  onChange={(value) => {
                    setRatingDraft(value)
                    setReviewError(null)
                  }}
                />
              </fieldset>
              <label className="community-review-field">
                Your review
                <textarea
                  required
                  rows={5}
                  value={reviewDraft}
                  onChange={(event) => {
                    setReviewDraft(event.target.value)
                    setReviewError(null)
                  }}
                />
              </label>
              {reviewError && (
                <p className="form-message form-error" role="alert">
                  {reviewError}
                </p>
              )}
              <div className="community-review-dialog-actions">
                <button
                  className="form-submit"
                  type="submit"
                  disabled={isSavingReview || profileLoading || isLoading}
                >
                  {isSavingReview
                    ? 'Saving...'
                    : hasOwnReview
                      ? 'Update review'
                      : 'Post review'}
                </button>
                <button
                  className="text-button"
                  type="button"
                  onClick={closeReviewDialog}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <section className="comments-section" aria-labelledby="comments-title">
        <div className="community-heading">
          <div>
            <h3 id="comments-title">Comments &amp; replies</h3>
          </div>
          <span className="section-note">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        </div>

        {isLoading ? (
          <p className="detail-loading" aria-live="polite">
            Loading ratings and comments...
          </p>
        ) : comments.length > 0 ? (
          renderCommentTree(null)
        ) : (
          <p className="detail-loading">No comments yet. Start the conversation.</p>
        )}

        <form className="comment-form" onSubmit={handleCommentSubmit}>
          <div className="comment-form-heading">
            <h4>{replyTarget ? `Reply to ${replyTarget.display_name}` : 'Add a comment'}</h4>
            {replyTarget && (
              <button
                className="text-button"
                type="button"
                onClick={() => setReplyTarget(null)}
              >
                Cancel reply
              </button>
            )}
          </div>
          {session ? (
            <p className="comment-as">
              Commenting as {profile?.display_name ?? 'your account'}
            </p>
          ) : (
            <label>
              Display name
              <input
                autoComplete="nickname"
                maxLength={50}
                required
                value={guestName}
                onChange={(event) => setGuestName(event.target.value)}
              />
            </label>
          )}
          <label>
            Your comment
            <textarea
              required
              rows={4}
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
            />
          </label>
          <div className="comment-form-footer">
            <p>
              Comments appear right away. Sign-in is needed to leave a rating or
              review.
            </p>
            <button
              className="form-submit"
              type="submit"
              disabled={
                isSavingComment ||
                (session !== null && (profileLoading || profile === null))
              }
            >
              {isSavingComment ? 'Posting...' : 'Post comment'}
            </button>
          </div>
          {commentError && (
            <p className="form-message form-error" role="alert">
              {commentError}
            </p>
          )}
        </form>
      </section>
    </article>
  )
}

export default TitleDetail
