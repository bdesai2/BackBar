export function StarRating({ value, onChange }: { value: number | null; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label="Your rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star${n === 1 ? '' : 's'}`}
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          className={`text-2xl leading-none ${value !== null && n <= value ? 'text-amber-300' : 'text-gray-600 hover:text-amber-200'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}
