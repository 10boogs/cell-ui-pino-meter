import { useState, type FormEvent } from 'react'
import { getSupabaseClient } from '../lib/supabase'
import type { Title } from '../types'
import PizzaRatingInput from './PizzaRatingInput'

type TitleEditorProps = {
  title?: Title
  userId: string
  onClose: () => void
  onSaved: (title: Title) => void
}

function TitleEditor({ title, userId, onClose, onSaved }: TitleEditorProps) {
  const [name, setName] = useState(title?.title ?? '')
  const [year, setYear] = useState(title ? String(title.year) : '')
  const [type, setType] = useState(title?.type ?? 'movie')
  const [posterUrl, setPosterUrl] = useState(title?.poster_url ?? '')
  const [rating, setRating] = useState(
    title ? String(Math.max(1, Math.round(title.rating))) : '',
  )
  const [review, setReview] = useState(title?.review ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!rating) {
      setError('Choose a pizza rating first.')
      return
    }
    setIsSaving(true)

    try {
      const values = {
        title: name.trim(),
        year: Number(year),
        type,
        poster_url: posterUrl.trim() || null,
        rating: Number(rating),
        review: review.trim(),
      }
      const supabase = getSupabaseClient()
      const result = title
        ? await supabase
            .from('titles')
            .update(values)
            .eq('id', title.id)
            .select('id,title,year,poster_url,rating,review,type,created_at')
            .single()
            .returns<Title>()
        : await supabase
            .from('titles')
            .insert({ ...values, created_by: userId })
            .select('id,title,year,poster_url,rating,review,type,created_at')
            .single()
            .returns<Title>()

      if (result.error) {
        throw result.error
      }

      onSaved(result.data)
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Unable to save this review.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="title-editor" aria-labelledby="title-editor-heading">
      <div className="editor-heading">
        <div>
          <h3 id="title-editor-heading">
            {title ? "Edit Pino's review" : 'Add a Pino review'}
          </h3>
        </div>
        <button className="text-button" type="button" onClick={onClose}>
          Cancel
        </button>
      </div>

      <form className="editor-form" onSubmit={handleSubmit}>
        <label>
          Movie or show title
          <input
            maxLength={200}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="editor-row">
          <label>
            Year
            <input
              type="number"
              min={1888}
              max={2100}
              required
              value={year}
              onChange={(event) => setYear(event.target.value)}
            />
          </label>
          <label>
            Type
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              <option value="movie">Movie</option>
              <option value="tv">TV show</option>
            </select>
          </label>
        </div>
        <label>
          Poster image URL (optional)
          <input
            type="url"
            value={posterUrl}
            onChange={(event) => setPosterUrl(event.target.value)}
          />
        </label>
        <fieldset className="rating-input-field">
          <legend>Pino Meter rating</legend>
          <PizzaRatingInput
            value={rating}
            onChange={setRating}
          />
        </fieldset>
        <label>
          Pino&apos;s review
          <textarea
            required
            rows={7}
            value={review}
            onChange={(event) => setReview(event.target.value)}
          />
        </label>
        {error && (
          <p className="form-message form-error" role="alert">
            {error}
          </p>
        )}
        <button className="form-submit" type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save review'}
        </button>
      </form>
    </section>
  )
}

export default TitleEditor
