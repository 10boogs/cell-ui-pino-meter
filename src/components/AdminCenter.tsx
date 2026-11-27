import type { ReactNode } from 'react'
import type { Title } from '../types'

type AdminCenterProps = {
  editor?: ReactNode
  titles: Title[]
  isLoading: boolean
  loadError: string | null
  deleteError: string | null
  deletingTitleId: string | null
  onAddReview: () => void
  onEditReview: (title: Title) => void
  onDeleteReview: (title: Title) => void
}

function AdminCenter({
  editor,
  titles,
  isLoading,
  loadError,
  deleteError,
  deletingTitleId,
  onAddReview,
  onEditReview,
  onDeleteReview,
}: AdminCenterProps) {
  return (
    <section className="admin-center" aria-labelledby="admin-center-heading">
      <div className="section-heading admin-center-heading">
        <div>
          <h2 id="admin-center-heading">Command Center</h2>
        </div>
        <button className="form-submit" type="button" onClick={onAddReview}>
          Add review
        </button>
      </div>

      {editor}

      {deleteError && (
        <p className="form-message form-error" role="alert">
          {deleteError}
        </p>
      )}

      {isLoading ? (
        <div className="empty-state" aria-live="polite">
          <p>Loading reviews...</p>
        </div>
      ) : loadError ? (
        <div className="empty-state error-state" role="alert">
          <h3>Could not load reviews</h3>
          <p>{loadError}</p>
        </div>
      ) : titles.length === 0 ? (
        <div className="empty-state">
          <p>No reviews yet. Add your first review.</p>
        </div>
      ) : (
        <ul className="admin-review-list">
          {titles.map((title) => (
            <li className="admin-review-row" key={title.id}>
              <div className="admin-review-copy">
                <strong>{title.title}</strong>
                <span>
                  {title.type} / {title.year}
                </span>
              </div>
              <div className="admin-review-actions">
                <button
                  className="text-button"
                  type="button"
                  disabled={deletingTitleId !== null}
                  onClick={() => onEditReview(title)}
                >
                  Edit
                </button>
                <button
                  className="text-button"
                  type="button"
                  disabled={deletingTitleId !== null}
                  onClick={() => onDeleteReview(title)}
                >
                  {deletingTitleId === title.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default AdminCenter
