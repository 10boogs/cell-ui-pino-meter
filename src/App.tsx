import { useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faArrowLeft,
  faRightFromBracket,
  faRightToBracket,
} from '@fortawesome/free-solid-svg-icons'
import { getSupabaseClient } from './lib/supabase'
import AuthDialog from './components/AuthDialog'
import AdminCenter from './components/AdminCenter'
import ProfileDialog from './components/ProfileDialog'
import TitleEditor from './components/TitleEditor'
import TitleDetail from './components/TitleDetail'
import PizzaRating from './components/PizzaRating'
import { useAuth } from './hooks/useAuth'
import type { Title } from './types'
import './App.css'

const baseUrl = import.meta.env.BASE_URL

function App() {
  const [titles, setTitles] = useState<Title[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedTitle, setSelectedTitle] = useState<Title | null>(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [editingTitle, setEditingTitle] = useState<Title | undefined>()
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletingTitleId, setDeletingTitleId] = useState<string | null>(null)
  const searchParams = new URLSearchParams(window.location.search)
  const requestedCategory = searchParams.get('category')
  const isAdminPage = searchParams.get('admin') === 'true'
  const pageCategory =
    requestedCategory === 'movie' || requestedCategory === 'tv'
      ? requestedCategory
      : null
  const movieTitles = titles.filter((title) => title.type === 'movie')
  const tvTitles = titles.filter((title) => title.type === 'tv')
  const {
    session,
    profile,
    setProfile,
    authLoading,
    profileLoading,
    authError,
  } = useAuth()

  useEffect(() => {
    let isActive = true

    async function loadTitles() {
      try {
        const { data, error } = await getSupabaseClient()
          .from('titles')
          .select('id,title,year,poster_url,rating,review,type,created_at')
          .order('created_at', { ascending: false })
          .returns<Title[]>()

        if (error) {
          throw error
        }

        if (isActive) {
          setTitles(data ?? [])
        }
      } catch (error) {
        if (isActive) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load reviews from Supabase.',
          )
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadTitles()

    return () => {
      isActive = false
    }
  }, [])

  async function handleSignOut() {
    setSignOutError(null)
    try {
      const { error } = await getSupabaseClient().auth.signOut()
      if (error) {
        throw error
      }
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : 'Unable to sign out.',
      )
    }
  }

  function handleTitleSaved(savedTitle: Title) {
    setTitles((currentTitles) => {
      const alreadyExists = currentTitles.some(
        (currentTitle) => currentTitle.id === savedTitle.id,
      )
      return alreadyExists
        ? currentTitles.map((currentTitle) =>
            currentTitle.id === savedTitle.id ? savedTitle : currentTitle,
          )
        : [savedTitle, ...currentTitles]
    })
    setSelectedTitle((currentTitle) =>
      currentTitle?.id === savedTitle.id ? savedTitle : currentTitle,
    )
    setIsEditorOpen(false)
    setEditingTitle(undefined)
  }

  async function handleTitleDelete(title: Title) {
    const confirmed = window.confirm(
      `Delete "${title.title}" and its review? This cannot be undone.`,
    )
    if (!confirmed) {
      return
    }

    setDeleteError(null)
    setDeletingTitleId(title.id)
    try {
      const { error } = await getSupabaseClient()
        .from('titles')
        .delete()
        .eq('id', title.id)

      if (error) {
        throw error
      }

      setTitles((currentTitles) =>
        currentTitles.filter((currentTitle) => currentTitle.id !== title.id),
      )
      setSelectedTitle((currentTitle) =>
        currentTitle?.id === title.id ? null : currentTitle,
      )
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Unable to delete this review.',
      )
    } finally {
      setDeletingTitleId(null)
    }
  }

  function renderTitleCards(categoryTitles: Title[]) {
    if (categoryTitles.length === 0) {
      return (
        <div className="empty-state">
          <p>No reviews in this category yet.</p>
        </div>
      )
    }

    return (
      <div className="title-grid">
        {categoryTitles.map((title) => (
          <article className="title-card" key={title.id}>
            <div className="title-poster">
              {title.poster_url ? (
                <img
                  src={title.poster_url}
                  alt={`${title.title} poster`}
                  loading="lazy"
                />
              ) : (
                <span
                  className="poster-placeholder"
                  role="img"
                  aria-label="No poster available"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m21 15-5-5L5 21" />
                  </svg>
                </span>
              )}
            </div>
            <div className="title-card-content">
              <div className="title-meta">
                <span>{title.type}</span>
                <span>{title.year}</span>
              </div>
              <h3>{title.title}</h3>
              <p className="title-rating">
                <span>Pino Meter</span>
                <PizzaRating rating={title.rating} />
              </p>
              <p className="title-review">{title.review}</p>
              <button
                className="title-open"
                type="button"
                onClick={() => setSelectedTitle(title)}
              >
                Read review &amp; comments
              </button>
            </div>
          </article>
        ))}
      </div>
    )
  }

  return (
    <main className="site-shell">
      <header className="site-header">
        <a className="wordmark" href={baseUrl} aria-label="Pino Meter home">
          <img
            className="site-logo"
            src={`${baseUrl}images/banner-logo.png`}
            alt="Pino Meter: movies, TV, by the slice"
          />
        </a>

        <nav
          id="primary-navigation"
          className={isMobileNavOpen ? 'main-nav is-open' : 'main-nav'}
          aria-label="Main navigation"
        >
          <div className="main-nav-links">
            <a href={`${baseUrl}?category=movie`}>Movies</a>
            <a href={`${baseUrl}?category=tv`}>TV Shows</a>
            {profile?.is_admin && (
              <a href={`${baseUrl}?admin=true`}>Command Center</a>
            )}
          </div>
          <div className="account-actions">
            {authLoading ? (
              <span className="account-status">Loading...</span>
            ) : session ? (
              <>
                <span className="account-status">
                  {profile?.display_name ?? session.user.email}
                </span>
                {profile && (
                  <button
                    className="header-button"
                    type="button"
                    onClick={() => setIsProfileOpen(true)}
                  >
                    Change name
                  </button>
                )}
                <button
                  className="header-button"
                  type="button"
                  onClick={handleSignOut}
                >
                  <FontAwesomeIcon
                    icon={faRightFromBracket}
                    aria-hidden="true"
                  />
                  Sign out
                </button>
              </>
            ) : (
              <button
                className="header-button"
                type="button"
                onClick={() => setIsAuthOpen(true)}
              >
                <FontAwesomeIcon icon={faRightToBracket} aria-hidden="true" />
                SIGN IN
              </button>
            )}
          </div>
        </nav>
        <button
          className="mobile-nav-toggle"
          type="button"
          aria-label={
            isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'
          }
          aria-expanded={isMobileNavOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsMobileNavOpen((isOpen) => !isOpen)}
        >
          <span className="mobile-nav-toggle-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
      </header>

      {(authError || signOutError) && (
        <p className="global-error" role="alert">
          {authError ?? signOutError}
        </p>
      )}

      {!pageCategory && !isAdminPage && !selectedTitle && (
        <section className="hero" id="about">
          <img
            className="hero-logo"
            src={`${baseUrl}images/primary-logo.png`}
            alt=""
          />
        </section>
      )}

      {isEditorOpen && session && profile?.is_admin && !isAdminPage && (
        <TitleEditor
          key={editingTitle?.id ?? 'new'}
          title={editingTitle}
          userId={session.user.id}
          onClose={() => {
            setIsEditorOpen(false)
            setEditingTitle(undefined)
          }}
          onSaved={handleTitleSaved}
        />
      )}

      <section
        className="reviews-section"
        id="reviews"
        aria-label={
          isAdminPage
            ? 'Command Center'
            : pageCategory
              ? `${pageCategory} reviews`
              : 'Latest reviews'
        }
      >
        {isAdminPage ? (
          authLoading || profileLoading ? (
            <div className="empty-state" aria-live="polite">
              <p>Checking admin access...</p>
            </div>
          ) : profile?.is_admin ? (
            <AdminCenter
              editor={
                isEditorOpen && session && profile?.is_admin ? (
                  <TitleEditor
                    key={editingTitle?.id ?? 'new'}
                    title={editingTitle}
                    userId={session.user.id}
                    onClose={() => {
                      setIsEditorOpen(false)
                      setEditingTitle(undefined)
                    }}
                    onSaved={handleTitleSaved}
                  />
                ) : null
              }
              titles={titles}
              isLoading={isLoading}
              loadError={loadError}
              deleteError={deleteError}
              deletingTitleId={deletingTitleId}
              onAddReview={() => {
                setEditingTitle(undefined)
                setIsEditorOpen(true)
              }}
              onEditReview={(title) => {
                setEditingTitle(title)
                setIsEditorOpen(true)
              }}
              onDeleteReview={handleTitleDelete}
            />
          ) : (
            <div className="empty-state" role="alert">
              <h3>Admin access required</h3>
              <p>This page is only available to site admins.</p>
            </div>
          )
        ) : selectedTitle ? (
          <TitleDetail
            title={selectedTitle}
            session={session}
            profile={profile}
            profileLoading={profileLoading}
            isAdmin={profile?.is_admin ?? false}
            onBack={() => setSelectedTitle(null)}
            onSignIn={() => setIsAuthOpen(true)}
            onEditTitle={() => {
              setEditingTitle(selectedTitle)
              setIsEditorOpen(true)
            }}
          />
        ) : (
          <>
            {pageCategory && (
              <a className="back-button" href={baseUrl}>
                <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
                Back
              </a>
            )}
            <div className="section-heading">
              <div>
                {pageCategory && (
                  <h2 id="reviews-title">
                    {pageCategory === 'movie' ? 'Movies' : 'TV Shows'}
                  </h2>
                )}
              </div>
            </div>

            {isLoading ? (
              <div className="empty-state" aria-live="polite">
                <p>Loading reviews...</p>
              </div>
            ) : loadError ? (
              <div className="empty-state error-state" role="alert">
                <h3>Could not load reviews</h3>
                <p>{loadError}</p>
                <p>
                  Check the Supabase URL and publishable key in{' '}
                  <code>.env.local</code>, and confirm public SELECT access is
                  enabled for titles.
                </p>
              </div>
            ) : pageCategory ? (
              renderTitleCards(pageCategory === 'movie' ? movieTitles : tvTitles)
            ) : (
              <>
                <section
                  className="title-category"
                  id="movies"
                  aria-labelledby="movies-heading"
                >
                  <div className="section-heading">
                    <h2 id="movies-heading">Movies</h2>
                    <a
                      className="section-note"
                      href={`${baseUrl}?category=movie`}
                    >
                      View All
                    </a>
                  </div>
                  {renderTitleCards(movieTitles.slice(0, 3))}
                </section>
                <section
                  className="title-category"
                  id="tv-shows"
                  aria-labelledby="tv-shows-heading"
                >
                  <div className="section-heading">
                    <h2 id="tv-shows-heading">TV Shows</h2>
                    <a
                      className="section-note"
                      href={`${baseUrl}?category=tv`}
                    >
                      View All
                    </a>
                  </div>
                  {renderTitleCards(tvTitles.slice(0, 3))}
                </section>
              </>
            )}
          </>
        )}
      </section>

      <footer className="site-footer">
        <span>R&R Studios</span>
      </footer>

      {isAuthOpen && <AuthDialog onClose={() => setIsAuthOpen(false)} />}
      {isProfileOpen && session && profile && (
        <ProfileDialog
          userId={session.user.id}
          profile={profile}
          onClose={() => setIsProfileOpen(false)}
          onSaved={(updatedProfile) => {
            setProfile(updatedProfile)
            setIsProfileOpen(false)
          }}
        />
      )}
    </main>
  )
}

export default App
