import { getStrength } from "../lib/password"
import { cn } from "@/lib/utils"

const COLORS = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-lime-500", "bg-green-600"]

export function StrengthMeter({ entropy }: { entropy: number }) {
  const strength = entropy > 0 ? getStrength(entropy) : null

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {COLORS.map((_, index) => (
          <div
            key={index}
            className={cn(
              "h-1.5 flex-1 rounded-full bg-muted transition-colors",
              strength && index < strength.score && COLORS[strength.score - 1],
            )}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Strength: {strength?.label ?? "None"}</span>
        <span>~{Math.floor(entropy)} bits of entropy</span>
      </div>
    </div>
  )
}
