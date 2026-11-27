type PizzaRatingProps = {
  rating: number
}

function point(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180
  return [16 + Math.cos(radians) * radius, 16 + Math.sin(radians) * radius]
}

function slicePath(index: number, amount: number) {
  const startAngle = -90 + index * 45
  const [startX, startY] = point(startAngle, 12)
  const [endX, endY] = point(startAngle + amount * 45, 12)

  return `M16 16 L${startX} ${startY} A12 12 0 0 1 ${endX} ${endY} Z`
}

function PizzaRating({ rating }: PizzaRatingProps) {
  const displayedRating = Math.max(1, Math.min(8, Math.round(rating)))
  const safeRating = displayedRating
  const indexes = Array.from({ length: 8 }, (_, index) => index)

  return (
    <span className="pizza-rating">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="var(--line)" />
        <circle cx="16" cy="16" r="12" fill="var(--accent-soft)" />
        {indexes.map((index) => {
          const amount = Math.max(0, Math.min(1, safeRating - index))
          return amount > 0 ? (
            <path
              key={index}
              d={slicePath(index, amount)}
              fill="var(--cheese)"
            />
          ) : null
        })}
        {indexes.map((index) => {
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
            />
          )
        })}
        {indexes.map((index) => {
          if (safeRating < index + 1) {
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
            />
          )
        })}
      </svg>
      <strong>{displayedRating}/8 slices</strong>
    </span>
  )
}

export default PizzaRating
