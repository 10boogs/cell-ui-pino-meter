import { useRef, useState, type KeyboardEvent } from 'react'

type PizzaRatingInputProps = {
  value: string
  onChange: (value: string) => void
}

function point(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180
  return [16 + Math.cos(radians) * radius, 16 + Math.sin(radians) * radius]
}

function slicePath(index: number) {
  const startAngle = -90 + index * 45
  const [startX, startY] = point(startAngle, 12)
  const [endX, endY] = point(startAngle + 45, 12)

  return `M16 16 L${startX} ${startY} A12 12 0 0 1 ${endX} ${endY} Z`
}

function PizzaRatingInput({ value, onChange }: PizzaRatingInputProps) {
  const [previewRating, setPreviewRating] = useState(0)
  const sliceRefs = useRef<Array<SVGPathElement | null>>([])
  const selectedRating = Number(value) || 0
  const highlightedRating = previewRating || selectedRating
  const slices = Array.from({ length: 8 }, (_, index) => index)

  function handleKeyDown(
    event: KeyboardEvent<SVGPathElement>,
    index: number,
  ) {
    let nextIndex: number

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        nextIndex = Math.min(7, index + 1)
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        nextIndex = Math.max(0, index - 1)
        break
      case 'Home':
        nextIndex = 0
        break
      case 'End':
        nextIndex = 7
        break
      case ' ':
      case 'Enter':
        event.preventDefault()
        onChange(String(index + 1))
        return
      default:
        return
    }

    event.preventDefault()
    onChange(String(nextIndex + 1))
    sliceRefs.current[nextIndex]?.focus()
  }

  return (
    <div className="pizza-rating-input">
      <svg
        className="pizza-rating-wheel"
        viewBox="0 0 32 32"
        role="radiogroup"
        aria-label="Choose a rating from 1 to 8 slices"
        aria-required="true"
        onPointerLeave={() => setPreviewRating(0)}
      >
        <circle cx="16" cy="16" r="14" fill="var(--line)" />
        <circle cx="16" cy="16" r="12" fill="var(--cream)" />
        {slices.map((index) => {
          const rating = index + 1
          const isSelected = selectedRating === rating
          return (
            <path
              key={rating}
              ref={(element) => {
                sliceRefs.current[index] = element
              }}
              d={slicePath(index)}
              fill={
                index < highlightedRating
                  ? 'var(--cheese)'
                  : 'var(--cream)'
              }
              role="radio"
              aria-checked={isSelected}
              aria-label={`${rating} ${rating === 1 ? 'slice' : 'slices'}`}
              tabIndex={
                isSelected || (selectedRating === 0 && index === 0) ? 0 : -1
              }
              onPointerEnter={() => setPreviewRating(rating)}
              onFocus={() => setPreviewRating(rating)}
              onBlur={() => setPreviewRating(0)}
              onClick={() => onChange(String(rating))}
              onKeyDown={(event) => handleKeyDown(event, index)}
            />
          )
        })}
        {slices.map((index) => {
          if (index >= highlightedRating) {
            return null
          }

          const [x, y] = point(-90 + (index + 0.5) * 45, 6)
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="1.1"
              fill="var(--accent-dark)"
              pointerEvents="none"
            />
          )
        })}
        {slices.map((index) => {
          const [x, y] = point(-90 + index * 45, 12)
          return (
            <line
              key={index}
              x1="16"
              y1="16"
              x2={x}
              y2={y}
              stroke="var(--line)"
              strokeWidth="0.7"
              pointerEvents="none"
            />
          )
        })}
      </svg>
      <output className="pizza-rating-input-value">
        {highlightedRating
          ? `${highlightedRating} ${highlightedRating === 1 ? 'slice' : 'slices'}`
          : 'Choose slices'}
      </output>
    </div>
  )
}

export default PizzaRatingInput
