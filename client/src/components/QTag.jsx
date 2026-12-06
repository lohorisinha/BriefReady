export default function QTag({ number }) {
  const label = String(number).padStart(2, '0')

  return (
    <span className="mono ml-2 inline-block border border-dashed border-ink px-1 text-xs">
      <span aria-hidden="true">Q{label}</span>
      <span className="sr-only">Question {number}</span>
    </span>
  )
}