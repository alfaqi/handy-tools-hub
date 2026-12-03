import { useState } from "react"
import { DiffMethod } from "react-diff-viewer-continued"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { useTheme } from "@/hooks/use-theme"
import { cn } from "@/lib/utils"
import { TextDiff } from "./components/text-diff"

const COMPARE_OPTIONS = [
  { value: "words", label: "Words", method: DiffMethod.WORDS },
  { value: "chars", label: "Characters", method: DiffMethod.CHARS },
] as const

type CompareType = (typeof COMPARE_OPTIONS)[number]["value"]

const textareaClassName =
  "min-h-72 w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"

export default function SimpleTextDiffPage() {
  const { theme } = useTheme()
  const [originalText, setOriginalText] = useState("")
  const [changedText, setChangedText] = useState("")
  const [compareType, setCompareType] = useState<CompareType>("words")

  const compareMethod =
    COMPARE_OPTIONS.find((option) => option.value === compareType)?.method ?? DiffMethod.WORDS
  const hasText = originalText.length > 0 || changedText.length > 0

  return (
    <div className="flex w-full flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span id="compare-by-label" className="text-sm font-medium">
                Compare by
              </span>
              <div
                role="group"
                aria-labelledby="compare-by-label"
                className="flex rounded-md border p-0.5"
              >
                {COMPARE_OPTIONS.map((option) => {
                  const selected = compareType === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      className={cn(
                        "rounded-sm px-3 py-1 text-sm text-muted-foreground hover:text-foreground",
                        selected && "bg-accent font-medium text-accent-foreground",
                      )}
                      onClick={() => setCompareType(option.value)}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setOriginalText("")
                setChangedText("")
              }}
              disabled={!hasText}
            >
              Clear
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="original-text">Original text</Label>
              <textarea
                id="original-text"
                value={originalText}
                placeholder="Paste the original text"
                spellCheck={false}
                className={textareaClassName}
                onChange={(event) => setOriginalText(event.target.value)}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="changed-text">Changed text</Label>
              <textarea
                id="changed-text"
                value={changedText}
                placeholder="Paste the changed text"
                spellCheck={false}
                className={textareaClassName}
                onChange={(event) => setChangedText(event.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {hasText ? (
        <div className="overflow-hidden rounded-xl border text-sm">
          <TextDiff
            originalText={originalText}
            changedText={changedText}
            compareMethod={compareMethod}
            useDarkTheme={theme === "dark"}
          />
        </div>
      ) : (
        <div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
          Enter text on both sides to see what changed.
        </div>
      )}
    </div>
  )
}
