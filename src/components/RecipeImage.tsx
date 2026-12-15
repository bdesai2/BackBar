import { useEffect, useState } from 'react'
import { recipeImageUrl } from '../lib/units'
import { isPrivatePhoto, signedPhotoUrl } from '../lib/recipePhotoApi'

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

/** A recipe's photo from its image_path: a public file, or a private photo shown through a short-lived link. */
export function RecipePhoto({ path, alt, large = false }: { path: string | null | undefined; alt: string; large?: boolean }) {
  const [signed, setSigned] = useState<{ path: string; url: string | null } | null>(null)
  const priv = isPrivatePhoto(path)

  useEffect(() => {
    if (!priv || !path) return
    let live = true
    signedPhotoUrl(path).then((url) => live && setSigned({ path, url }))
    return () => {
      live = false
    }
  }, [priv, path])

  if (!priv) return <RecipeImage src={recipeImageUrl(path)} alt={alt} large={large} />
  return <RecipeImage key={path} src={signed?.path === path ? signed.url : null} alt={alt} large={large} />
}
