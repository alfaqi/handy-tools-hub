import { describe, expect, it } from "vitest"
import {
  AMBIGUOUS_CHARACTERS,
  DEFAULT_OPTIONS,
  MAX_LENGTH,
  MIN_LENGTH,
  calculateEntropy,
  clampLength,
  generatePassword,
  getCharacterSets,
  sanitizeSymbols,
  type PasswordOptions,
} from "./password"

const only = (types: Partial<PasswordOptions["types"]>): PasswordOptions => ({
  ...DEFAULT_OPTIONS,
  types: { uppercase: false, lowercase: false, digits: false, symbols: false, ...types },
})

describe("generatePassword", () => {
  it("produces every supported length", () => {
    for (let length = MIN_LENGTH; length <= MAX_LENGTH; length++) {
      expect(generatePassword({ ...DEFAULT_OPTIONS, length })).toHaveLength(length)
    }
  })

  it("includes every enabled type, even at the minimum length", () => {
    for (let i = 0; i < 500; i++) {
      const password = generatePassword({ ...DEFAULT_OPTIONS, length: MIN_LENGTH })
      expect(password).toMatch(/[A-Z]/)
      expect(password).toMatch(/[a-z]/)
      expect(password).toMatch(/[0-9]/)
      expect(password).toMatch(/[^A-Za-z0-9]/)
    }
  })

  it("uses only the enabled types", () => {
    expect(generatePassword({ ...only({ digits: true }), length: 100 })).toMatch(/^\d{100}$/)
  })

  it("excludes ambiguous characters when asked", () => {
    const password = generatePassword({ ...DEFAULT_OPTIONS, length: 255, excludeAmbiguous: true })
    for (const char of AMBIGUOUS_CHARACTERS) expect(password).not.toContain(char)
  })

  it("returns an empty string when there are no characters", () => {
    expect(generatePassword(only({}))).toBe("")
    expect(generatePassword({ ...only({ symbols: true }), symbols: "" })).toBe("")
  })
})

describe("helpers", () => {
  it("clamps the length", () => {
    expect(clampLength(1)).toBe(MIN_LENGTH)
    expect(clampLength(999)).toBe(MAX_LENGTH)
    expect(clampLength(Number.NaN)).toBe(DEFAULT_OPTIONS.length)
  })

  it("sanitizes custom symbols", () => {
    expect(sanitizeSymbols("a1 !!@@é#")).toBe("!@#")
  })

  it("drops empty sets", () => {
    expect(getCharacterSets({ ...only({ symbols: true }), symbols: "|" })).toEqual(["|"])
    expect(
      getCharacterSets({ ...only({ symbols: true }), symbols: "|", excludeAmbiguous: true }),
    ).toEqual([])
  })

  it("calculates entropy", () => {
    expect(calculateEntropy({ ...only({ digits: true }), length: 10 })).toBeCloseTo(
      10 * Math.log2(10),
    )
    expect(calculateEntropy({ ...DEFAULT_OPTIONS, length: 255 })).toBeGreaterThan(1500)
  })
})
