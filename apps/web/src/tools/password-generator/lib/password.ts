export const MIN_LENGTH = 4
export const MAX_LENGTH = 255

export const CHARACTER_TYPES = ["uppercase", "lowercase", "digits", "symbols"] as const
export type CharacterType = (typeof CHARACTER_TYPES)[number]

export const DEFAULT_SYMBOLS = "!@#$%^&*()-_=+[]{};:,.<>?"
export const AMBIGUOUS_CHARACTERS = "Il1|O0o"

const FIXED_SETS: Record<Exclude<CharacterType, "symbols">, string> = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
}

export interface PasswordOptions {
  length: number
  types: Record<CharacterType, boolean>
  symbols: string
  excludeAmbiguous: boolean
}

export const DEFAULT_OPTIONS: PasswordOptions = {
  length: 16,
  types: { uppercase: true, lowercase: true, digits: true, symbols: true },
  symbols: DEFAULT_SYMBOLS,
  excludeAmbiguous: false,
}

export function clampLength(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_OPTIONS.length
  return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Math.round(value)))
}

/** Keeps unique ASCII punctuation only, so symbols never overlap letters or digits. */
export function sanitizeSymbols(input: string): string {
  const punctuation = input.match(/[!-/:-@[-`{-~]/g) ?? []
  return [...new Set(punctuation)].join("")
}

/** The non-empty character sets enabled by the given options. */
export function getCharacterSets(options: PasswordOptions): string[] {
  return CHARACTER_TYPES.filter((type) => options.types[type])
    .map((type) => {
      const set = type === "symbols" ? sanitizeSymbols(options.symbols) : FIXED_SETS[type]
      if (!options.excludeAmbiguous) return set
      return [...set].filter((char) => !AMBIGUOUS_CHARACTERS.includes(char)).join("")
    })
    .filter((set) => set.length > 0)
}

/**
 * Uniform random integer in [0, max) from the Web Crypto API.
 * Rejection sampling avoids the bias of a plain `value % max`.
 */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max < 1 || max > 2 ** 32) {
    throw new RangeError("max must be an integer between 1 and 2^32")
  }
  const limit = 2 ** 32 - (2 ** 32 % max)
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0]! >= limit)
  return buffer[0]! % max
}

/**
 * Returns a password containing at least one character from every enabled set,
 * or an empty string if no characters are available.
 *
 * Candidates missing a set are thrown away and redrawn, so every valid
 * password is equally likely.
 */
export function generatePassword(options: PasswordOptions): string {
  const sets = getCharacterSets(options)
  if (sets.length === 0) return ""

  const pool = sets.join("")
  const length = clampLength(options.length)

  for (;;) {
    let password = ""
    for (let i = 0; i < length; i++) {
      password += pool.charAt(randomInt(pool.length))
    }
    if (sets.every((set) => [...set].some((char) => password.includes(char)))) {
      return password
    }
  }
}

/**
 * Entropy in bits: log2 of the number of passwords the generator can produce.
 * Uses inclusion-exclusion to account for the "one of each set" rule.
 */
export function calculateEntropy(options: PasswordOptions): number {
  const sets = getCharacterSets(options)
  if (sets.length === 0) return 0

  const poolSize = sets.reduce((total, set) => total + set.length, 0)
  const length = clampLength(options.length)

  // Fraction of all strings over the pool that include every set.
  let validFraction = 0
  for (let mask = 0; mask < 1 << sets.length; mask++) {
    let remaining = poolSize
    let sign = 1
    sets.forEach((set, index) => {
      if (mask & (1 << index)) {
        remaining -= set.length
        sign = -sign
      }
    })
    validFraction += sign * (remaining / poolSize) ** length
  }

  return length * Math.log2(poolSize) + Math.log2(validFraction)
}

export interface Strength {
  label: "Very weak" | "Weak" | "Fair" | "Strong" | "Very strong"
  score: 1 | 2 | 3 | 4 | 5
}

export function getStrength(entropy: number): Strength {
  if (entropy < 36) return { label: "Very weak", score: 1 }
  if (entropy < 60) return { label: "Weak", score: 2 }
  if (entropy < 80) return { label: "Fair", score: 3 }
  if (entropy < 128) return { label: "Strong", score: 4 }
  return { label: "Very strong", score: 5 }
}
