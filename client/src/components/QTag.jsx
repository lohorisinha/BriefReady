export default function QTag({ number }) {
  const label = String(number).padStart(2, '0')

  return (
    <span
      className="mono ml-2 inline-block border border-dashed border-ink px-1 text-xs"
      aria-label={`Question ${number}`}
    >
      Q{label}
    </span>
  )
}