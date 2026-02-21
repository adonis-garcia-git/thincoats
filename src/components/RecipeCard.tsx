"use client";

interface RecipeStep {
  stepNumber: number;
  technique: string;
  area: string;
  paints: Array<{ name: string; brand: string; hex: string }>;
  mixingRatio?: string;
  description: string;
  tip?: string;
}

interface MissingPaint {
  name: string;
  brand: string;
  hex: string;
  reason: string;
}

interface RecipeCardProps {
  recipe: {
    primer: string;
    steps: RecipeStep[];
    missingPaints: MissingPaint[];
    notes?: string;
    difficulty?: "beginner" | "intermediate" | "advanced" | "expert";
    estimatedTime?: string;
    description?: string;
  };
  /** Hide metadata, missing paints, and notes (shown in sidebar instead) */
  compact?: boolean;
}

const difficultyConfig: Record<string, { label: string; classes: string }> = {
  beginner: { label: "Beginner", classes: "bg-green-900/60 text-green-300 border-green-700/50" },
  intermediate: { label: "Intermediate", classes: "bg-yellow-900/60 text-yellow-300 border-yellow-700/50" },
  advanced: { label: "Advanced", classes: "bg-orange-900/60 text-orange-300 border-orange-700/50" },
  expert: { label: "Expert", classes: "bg-red-900/60 text-red-300 border-red-700/50" },
};

const techniqueBadgeColors: Record<string, string> = {
  "base coat": "bg-blue-900/60 text-blue-300 border-blue-700/50",
  layer: "bg-green-900/60 text-green-300 border-green-700/50",
  wash: "bg-purple-900/60 text-purple-300 border-purple-700/50",
  shade: "bg-purple-900/60 text-purple-300 border-purple-700/50",
  "dry brush": "bg-yellow-900/60 text-yellow-300 border-yellow-700/50",
  "edge highlight": "bg-cyan-900/60 text-cyan-300 border-cyan-700/50",
  glaze: "bg-pink-900/60 text-pink-300 border-pink-700/50",
  "wet blend": "bg-indigo-900/60 text-indigo-300 border-indigo-700/50",
  stipple: "bg-orange-900/60 text-orange-300 border-orange-700/50",
  contrast: "bg-amber-900/60 text-amber-300 border-amber-700/50",
  detail: "bg-rose-900/60 text-rose-300 border-rose-700/50",
};

function getTechniqueBadge(technique: string): string {
  const lower = technique.toLowerCase();
  for (const [key, value] of Object.entries(techniqueBadgeColors)) {
    if (lower.includes(key)) return value;
  }
  return "bg-surface-light text-foreground-muted border-border";
}

export default function RecipeCard({ recipe, compact }: RecipeCardProps) {
  return (
    <div className="space-y-6">
      {/* Metadata */}
      {!compact && (recipe.difficulty || recipe.estimatedTime || recipe.description) && (
        <div className="bg-surface rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            {recipe.difficulty && difficultyConfig[recipe.difficulty] && (
              <span className={`technique-badge border ${difficultyConfig[recipe.difficulty].classes}`}>
                {difficultyConfig[recipe.difficulty].label}
              </span>
            )}
            {recipe.estimatedTime && (
              <span className="flex items-center gap-1.5 text-sm text-foreground-muted">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <circle cx="12" cy="12" r="10" strokeWidth="1.5" />
                  <path strokeLinecap="round" strokeWidth="1.5" d="M12 6v6l4 2" />
                </svg>
                {recipe.estimatedTime}
              </span>
            )}
          </div>
          {recipe.description && (
            <p className="text-sm text-foreground/80">{recipe.description}</p>
          )}
        </div>
      )}

      {/* Primer */}
      <div className="bg-surface rounded-xl border border-border p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-surface-light flex items-center justify-center text-accent font-display font-bold">
            0
          </div>
          <div>
            <span className="technique-badge bg-surface-light text-foreground-muted border border-border">
              Primer
            </span>
            <p className="mt-1 text-sm">{recipe.primer}</p>
          </div>
        </div>
      </div>

      {/* Steps */}
      {recipe.steps.map((step) => (
        <div
          key={step.stepNumber}
          className="bg-surface rounded-xl border border-border p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-accent font-display font-bold flex-shrink-0">
              {step.stepNumber}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span
                  className={`technique-badge border ${getTechniqueBadge(step.technique)}`}
                >
                  {step.technique}
                </span>
                <span className="text-sm text-foreground-muted">
                  {step.area}
                </span>
              </div>

              {/* Paint swatches */}
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                {step.paints.map((paint, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full border border-border"
                      style={{ backgroundColor: paint.hex }}
                    />
                    <span className="text-sm">
                      {paint.name}{" "}
                      <span className="text-foreground-muted text-xs">
                        ({paint.brand})
                      </span>
                    </span>
                  </div>
                ))}
                {step.mixingRatio && (
                  <span className="text-xs font-mono bg-surface-light px-2 py-0.5 rounded text-foreground-muted">
                    Mix {step.mixingRatio}
                  </span>
                )}
              </div>

              <p className="text-sm text-foreground/90">{step.description}</p>

              {step.tip && (
                <div className="mt-2 bg-accent/10 border border-accent/20 rounded-lg px-3 py-2">
                  <p className="text-xs text-accent">
                    <span className="font-semibold">Tip:</span> {step.tip}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Missing paints */}
      {!compact && recipe.missingPaints.length > 0 && (
        <div className="bg-surface rounded-xl border border-border p-4">
          <h4 className="font-display text-sm font-semibold text-foreground-muted mb-3">
            Recommended Paints to Add
          </h4>
          <div className="space-y-2">
            {recipe.missingPaints.map((paint, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded-full border border-border flex-shrink-0"
                  style={{ backgroundColor: paint.hex }}
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium">{paint.name}</span>{" "}
                  <span className="text-xs text-foreground-muted">
                    ({paint.brand})
                  </span>
                  <p className="text-xs text-foreground-muted">{paint.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {!compact && recipe.notes && (
        <div className="bg-surface rounded-xl border border-border p-4">
          <h4 className="font-display text-sm font-semibold text-foreground-muted mb-2">
            Notes
          </h4>
          <p className="text-sm text-foreground/80">{recipe.notes}</p>
        </div>
      )}
    </div>
  );
}
