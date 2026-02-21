"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import PaintSwatch from "@/components/PaintSwatch";
import { findCrossBrandMatches, getMatchQuality, type PaintRecord } from "@/lib/colorScience";

export default function MatchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPaintId, setSelectedPaintId] = useState<Id<"paints"> | null>(
    null
  );

  const allPaints = useQuery(api.paints.list, {});
  const searchResults = useQuery(
    api.paints.search,
    searchQuery.trim().length > 0 ? { query: searchQuery } : "skip"
  );
  const selectedPaint = useQuery(
    api.paints.getById,
    selectedPaintId ? { id: selectedPaintId } : "skip"
  );

  const crossBrandMatches = useMemo(() => {
    if (!selectedPaint || !allPaints) return null;
    const record: PaintRecord = {
      _id: selectedPaint._id,
      name: selectedPaint.name,
      brand: selectedPaint.brand,
      hex: selectedPaint.hex,
      type: selectedPaint.type,
      range: selectedPaint.range,
      finish: selectedPaint.finish,
      opacity: selectedPaint.opacity,
    };
    const allRecords: PaintRecord[] = allPaints.map((p) => ({
      _id: p._id,
      name: p.name,
      brand: p.brand,
      hex: p.hex,
      type: p.type,
      range: p.range,
      finish: p.finish,
      opacity: p.opacity,
    }));
    return findCrossBrandMatches(record, allRecords, 5);
  }, [selectedPaint, allPaints]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-display text-2xl font-bold text-accent mb-2">
        Cross-Brand Paint Matcher
      </h1>
      <p className="text-foreground-muted text-sm mb-6">
        Find equivalent paints across Citadel, Vallejo, and Army Painter.
      </p>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSelectedPaintId(null);
          }}
          placeholder="Search for a paint (e.g., 'Mephiston Red')"
          className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-accent"
        />
      </div>

      {/* Search results */}
      {searchQuery.trim() && !selectedPaintId && searchResults && (
        <div className="bg-surface rounded-xl border border-border divide-y divide-border mb-6">
          {searchResults.length === 0 ? (
            <p className="p-4 text-sm text-foreground-muted">No paints found</p>
          ) : (
            searchResults.map((paint) => (
              <div
                key={paint._id}
                className="p-3 cursor-pointer hover:bg-surface-light transition-colors"
                onClick={() => {
                  setSelectedPaintId(paint._id);
                  setSearchQuery(paint.name);
                }}
              >
                <PaintSwatch
                  hex={paint.hex}
                  name={paint.name}
                  brand={paint.brand}
                  type={paint.type}
                  size="sm"
                />
              </div>
            ))
          )}
        </div>
      )}

      {/* Selected paint + matches */}
      {selectedPaint && (
        <div>
          {/* Selected paint display */}
          <div className="bg-surface rounded-xl border border-accent/30 p-4 mb-6">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl border-2 border-border"
                style={{ backgroundColor: selectedPaint.hex }}
              />
              <div>
                <h2 className="font-display text-lg font-semibold">
                  {selectedPaint.name}
                </h2>
                <p className="text-sm text-foreground-muted">
                  {selectedPaint.brand} &middot; {selectedPaint.range} &middot;{" "}
                  {selectedPaint.type}
                </p>
                <p className="text-xs font-mono text-foreground-muted mt-1">
                  {selectedPaint.hex}
                </p>
              </div>
            </div>
          </div>

          {/* Cross-brand matches */}
          {crossBrandMatches && (
            <div className="space-y-4">
              {Object.entries(crossBrandMatches).map(([brand, matches]) => (
                <div
                  key={brand}
                  className="bg-surface rounded-xl border border-border p-4"
                >
                  <h3 className="font-display font-semibold text-sm mb-3 text-foreground-muted">
                    {brand}
                  </h3>
                  <div className="space-y-2">
                    {matches.map((match, i) => {
                      const quality = getMatchQuality(match.deltaE);
                      return (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-light"
                        >
                          <div
                            className="w-8 h-8 rounded-full border border-border flex-shrink-0"
                            style={{ backgroundColor: match.paintHex }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {match.paintName}
                            </p>
                            <p className="text-xs font-mono text-foreground-muted">
                              {match.paintHex}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <span
                              className="text-xs font-medium"
                              style={{ color: quality.color }}
                            >
                              {quality.label}
                            </span>
                            <p className="text-[10px] text-foreground-muted">
                              &Delta;E {match.deltaE.toFixed(1)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    {matches.length === 0 && (
                      <p className="text-sm text-foreground-muted italic">
                        No close matches found
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {Object.keys(crossBrandMatches).length === 0 && (
                <p className="text-center text-foreground-muted py-8">
                  No cross-brand equivalents found within threshold
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
