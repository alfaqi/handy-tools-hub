import { readStorage, writeStorage } from "@/lib/storage"

import { CHARACTER_TYPES, DEFAULT_OPTIONS, clampLength, type PasswordOptions } from "./password"

const OPTIONS_KEY = "password-options"

/** Loads saved settings, falling back to the default for anything invalid. */
export function loadOptions(): PasswordOptions {
  try {
    const saved = JSON.parse(readStorage(OPTIONS_KEY) ?? "{}") as Partial<PasswordOptions>
    const types = { ...DEFAULT_OPTIONS.types }
    for (const type of CHARACTER_TYPES) {
      const value = saved.types?.[type]
      if (typeof value === "boolean") types[type] = value
    }
    return {
      length: typeof saved.length === "number" ? clampLength(saved.length) : DEFAULT_OPTIONS.length,
      types,
      symbols: typeof saved.symbols === "string" ? saved.symbols : DEFAULT_OPTIONS.symbols,
      excludeAmbiguous: saved.excludeAmbiguous === true,
    }
  } catch {
    return DEFAULT_OPTIONS
  }
}

/** Only settings are stored. Generated passwords never are. */
export function saveOptions(options: PasswordOptions): void {
  writeStorage(OPTIONS_KEY, JSON.stringify(options))
}
