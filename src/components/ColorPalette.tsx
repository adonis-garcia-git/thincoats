"use client";

import { type ExtractedColor } from "@/lib/colorExtraction";
import { type PaintMatch, getMatchQuality } from "@/lib/colorScience";

interface ColorPaletteProps {
  colors: ExtractedColor[];
  matchedPaints?: Array<{
    colorHex: string;
    matches: PaintMatch[];
  }>;
}

export default function ColorPalette({
  colors,
  matchedPaints,
}: ColorPaletteProps) {
  return (
    <div className="space-y-4">
      <h3 className="font-display text-lg font-semibold text-accent">
        Extracted Color Palette
      </h3>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {colors.map((color, i) => {
          const paintMatches = matchedPaints?.[i]?.matches || [];

          return (
            <div
              key={i}
              className="bg-surface rounded-lg border border-border p-3"
            >
              <div
                className="w-full h-12 rounded-md mb-2 border border-border"
                style={{ backgroundColor: color.hex }}
              />
              <p className="text-xs font-mono text-foreground-muted mb-2">
                {color.hex}
              </p>

              {paintMatches.length > 0 && (
                <div className="space-y-1.5">
                  {paintMatches.map((match, j) => {
                    const quality = getMatchQuality(match.deltaE);
                    return (
                      <div key={j} className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border border-border flex-shrink-0"
                          style={{ backgroundColor: match.paintHex }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs truncate">{match.paintName}</p>
                          <p
                            className="text-[10px] font-medium"
                            style={{ color: quality.color }}
                          >
                            {quality.label} ({match.deltaE.toFixed(1)})
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {paintMatches.length === 0 && matchedPaints && (
                <p className="text-xs text-foreground-muted italic">
                  No close matches
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
