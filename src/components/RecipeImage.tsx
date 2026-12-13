import { useState } from 'react'

interface RecipeImageProps {
  src: string | null
  alt: string
  large?: boolean
}

/** Recipe photo with a placeholder for recipes that have none or whose file fails to load. */
export function RecipeImage({ src, alt, large = false }: RecipeImageProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`No photo for ${alt}`}
        className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900"
      >
        <span className={large ? 'text-7xl opacity-40' : 'text-5xl opacity-40'}>🍸</span>
      </div>
    )
  }

  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="w-full h-full object-cover" />
}
