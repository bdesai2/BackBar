// Daily caps on the AI calls that cost money. Pure, so Vitest can import it. Change a number here and redeploy.
export const LIMITS = {
  'create-drink': 20,
  'import-recipe': 30,
  'scan-bottles': 30,
} as const

export type LimitedFunction = keyof typeof LIMITS

/** The window is rolling: a call stops counting 24 hours after it was made. */
export const WINDOW_HOURS = 24

const WHAT: Record<LimitedFunction, string> = {
  'create-drink': 'drink creations',
  'import-recipe': 'recipe imports',
  'scan-bottles': 'bottle scans',
}

export const limitMessage = (fn: LimitedFunction) =>
  `You have used all ${LIMITS[fn]} ${WHAT[fn]} for today. Try again tomorrow.`
