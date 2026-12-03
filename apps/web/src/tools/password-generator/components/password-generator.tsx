import { useEffect, useRef, useState } from "react"
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon, RefreshCwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { QrCodeDialog } from "./qr-code-dialog"
import { StrengthMeter } from "./strength-meter"
import {
  AMBIGUOUS_CHARACTERS,
  CHARACTER_TYPES,
  DEFAULT_SYMBOLS,
  MAX_LENGTH,
  MIN_LENGTH,
  calculateEntropy,
  generatePassword,
  getCharacterSets,
  type CharacterType,
  type PasswordOptions,
} from "../lib/password"
import { loadOptions, saveOptions } from "../lib/options-storage"

const TYPE_LABELS: Record<CharacterType, string> = {
  uppercase: "Uppercase (A-Z)",
  lowercase: "Lowercase (a-z)",
  digits: "Digits (0-9)",
  symbols: "Symbols (!@#)",
}

type CopyStatus = "idle" | "copied" | "failed"

export function PasswordGenerator() {
  const [options, setOptions] = useState(loadOptions)
  const [password, setPassword] = useState(() => generatePassword(options))
  // Holds what the user is typing; null means "show the current length".
  const [lengthDraft, setLengthDraft] = useState<string | null>(null)
  const [symbolsVisible, setSymbolsVisible] = useState(false)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle")
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(resetTimer.current), [])

  const showPassword = (next: string) => {
    window.clearTimeout(resetTimer.current)
    setCopyStatus("idle")
    setPassword(next)
  }

  const updateOptions = (changes: Partial<PasswordOptions>) => {
    const next = { ...options, ...changes }
    setOptions(next)
    saveOptions(next)
    showPassword(generatePassword(next))
  }

  const handleLengthInput = (value: string) => {
    setLengthDraft(value)
    const length = Number(value)
    if (Number.isInteger(length) && length >= MIN_LENGTH && length <= MAX_LENGTH) {
      updateOptions({ length })
    }
  }

  const commitLength = () => {
    // An empty field keeps the previous length; out-of-range numbers are clamped.
    if (lengthDraft !== null && lengthDraft.trim() !== "") {
      const typed = Number(lengthDraft)
      const length = Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Math.round(typed)))
      if (Number.isFinite(length) && length !== options.length) updateOptions({ length })
    }
    setLengthDraft(null)
  }

  const copyPassword = async () => {
    window.clearTimeout(resetTimer.current)
    try {
      // Only available on HTTPS or localhost.
      await navigator.clipboard.writeText(password)
      setCopyStatus("copied")
    } catch {
      setCopyStatus("failed")
    }
    resetTimer.current = window.setTimeout(() => setCopyStatus("idle"), 2000)
  }

  const enabledCount = CHARACTER_TYPES.filter((type) => options.types[type]).length
  const hasCharacters = getCharacterSets(options).length > 0

  return (
    <Card>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <output
              aria-label="Generated password"
              className="block max-h-44 min-w-0 flex-1 min-h-14 overflow-y-auto rounded-md border bg-muted/50 p-3 font-mono text-lg leading-relaxed break-all select-all"
            >
              {password || (
                <span className="font-sans text-sm text-muted-foreground">
                  No characters available. Add an allowed symbol or enable another type.
                </span>
              )}
            </output>
            <QrCodeDialog password={password} />
          </div>

          <StrengthMeter entropy={calculateEntropy(options)} />

          <div className="flex gap-2">
            <Button className="flex-1" onClick={copyPassword} disabled={!hasCharacters}>
              {copyStatus === "copied" ? <CheckIcon /> : <CopyIcon />}
              {copyStatus === "copied" ? "Copied" : "Copy"}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => showPassword(generatePassword(options))}
              disabled={!hasCharacters}
            >
              <RefreshCwIcon />
              Regenerate
            </Button>
          </div>

          <p aria-live="polite" className="sr-only">
            {copyStatus === "copied" ? "Password copied to clipboard" : ""}
          </p>
          {copyStatus === "failed" && (
            <p role="alert" className="text-sm text-destructive">
              Couldn't copy. Select the password and copy it manually.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="length">Length</Label>
            <Input
              id="length"
              type="number"
              inputMode="numeric"
              min={MIN_LENGTH}
              max={MAX_LENGTH}
              className="w-20 text-center"
              value={lengthDraft ?? options.length}
              onChange={(event) => handleLengthInput(event.target.value)}
              onBlur={commitLength}
              onKeyDown={(event) => event.key === "Enter" && commitLength()}
            />
          </div>
          <Slider
            thumbLabel="Password length"
            min={MIN_LENGTH}
            max={MAX_LENGTH}
            step={1}
            value={[options.length]}
            onValueChange={([length]) => {
              setLengthDraft(null)
              if (length !== undefined) updateOptions({ length })
            }}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{MIN_LENGTH}</span>
            <span>{MAX_LENGTH}</span>
          </div>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-medium">Character types</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {CHARACTER_TYPES.map((type) => (
              <div key={type} className="flex items-center gap-2">
                <Checkbox
                  id={type}
                  checked={options.types[type]}
                  // At least one type has to stay enabled.
                  disabled={options.types[type] && enabledCount === 1}
                  onCheckedChange={(checked) => {
                    // The symbol list starts hidden each time symbols are selected.
                    if (type === "symbols") setSymbolsVisible(false)
                    updateOptions({ types: { ...options.types, [type]: checked === true } })
                  }}
                />
                <Label htmlFor={type}>{TYPE_LABELS[type]}</Label>
                {type === "symbols" && options.types.symbols && (
                  <Button
                    variant="ghost"
                    className="-my-1.5 h-7 px-2 text-xs"
                    onClick={() => setSymbolsVisible((visible) => !visible)}
                    aria-expanded={symbolsVisible}
                    aria-controls="allowed-symbols"
                    aria-label={symbolsVisible ? "Hide allowed symbols" : "Show allowed symbols"}
                  >
                    {symbolsVisible ? <EyeOffIcon /> : <EyeIcon />}
                    {symbolsVisible ? "Hide" : "Show"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </fieldset>

        {options.types.symbols && symbolsVisible && (
          <div id="allowed-symbols" className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="custom-symbols">Allowed symbols</Label>
              <Button
                variant="ghost"
                className="h-7 px-2 text-xs"
                onClick={() => updateOptions({ symbols: DEFAULT_SYMBOLS })}
                disabled={options.symbols === DEFAULT_SYMBOLS}
              >
                Reset
              </Button>
            </div>
            <Input
              id="custom-symbols"
              className="font-mono"
              value={options.symbols}
              spellCheck={false}
              autoComplete="off"
              onChange={(event) => updateOptions({ symbols: event.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Letters, digits, spaces, non-ASCII characters and duplicates are ignored.
            </p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Checkbox
            id="exclude-ambiguous"
            checked={options.excludeAmbiguous}
            onCheckedChange={(checked) => updateOptions({ excludeAmbiguous: checked === true })}
          />
          <Label htmlFor="exclude-ambiguous">
            Exclude look-alikes
            <span className="font-mono text-muted-foreground">{AMBIGUOUS_CHARACTERS}</span>
          </Label>
        </div>
      </CardContent>
    </Card>
  )
}
