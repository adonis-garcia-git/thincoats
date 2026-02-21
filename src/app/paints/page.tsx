"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import PaintSwatch from "@/components/PaintSwatch";
import PaintBrowser from "@/components/PaintBrowser";

export default function PaintsPage() {
  const [isBrowserOpen, setIsBrowserOpen] = useState(false);
  const [filterBrand, setFilterBrand] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const inventory = useQuery(api.inventory.getUserInventory);
  const removePaint = useMutation(api.inventory.removePaint);

  const filteredInventory = inventory?.filter((paint) => {
    if (!paint) return false;
    const matchesBrand = !filterBrand || paint.brand === filterBrand;
    const matchesSearch =
      !searchQuery ||
      paint.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesBrand && matchesSearch;
  });

  const brands = [
    ...new Set(inventory?.map((p) => p?.brand).filter(Boolean) || []),
  ].sort();

  const handleRemovePaint = async (paintId: Id<"paints">) => {
    await removePaint({ paintId });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-accent">
            My Paints
          </h1>
          <p className="text-sm text-foreground-muted">
            {inventory?.length ?? 0} paints in your collection
          </p>
        </div>
        <button
          onClick={() => setIsBrowserOpen(true)}
          className="px-4 py-2.5 bg-accent text-background rounded-xl font-medium text-sm hover:bg-accent-hover transition-colors"
        >
          + Add Paints
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search your paints..."
          className="flex-1 min-w-48 bg-surface border border-border rounded-lg px-4 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-accent"
        />
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilterBrand(null)}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              !filterBrand
                ? "bg-accent text-background"
                : "bg-surface text-foreground-muted hover:text-foreground border border-border"
            }`}
          >
            All
          </button>
          {brands.map((brand) => (
            <button
              key={brand}
              onClick={() => setFilterBrand(brand as string)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                filterBrand === brand
                  ? "bg-accent text-background"
                  : "bg-surface text-foreground-muted hover:text-foreground border border-border"
              }`}
            >
              {brand as string}
            </button>
          ))}
        </div>
      </div>

      {/* Paint grid */}
      {inventory === undefined ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredInventory && filteredInventory.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredInventory.map(
            (paint) =>
              paint && (
                <div
                  key={paint._id}
                  className="bg-surface rounded-xl border border-border p-3 flex items-center justify-between group"
                >
                  <PaintSwatch
                    hex={paint.hex}
                    name={paint.name}
                    brand={paint.brand}
                    type={paint.type}
                    size="sm"
                  />
                  <button
                    onClick={() => handleRemovePaint(paint._id)}
                    className="opacity-0 group-hover:opacity-100 text-foreground-muted hover:text-danger text-xs transition-all"
                    title="Remove from inventory"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )
          )}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-foreground-muted mb-4">
            {searchQuery || filterBrand
              ? "No paints match your filters"
              : "No paints in your inventory yet"}
          </p>
          {!searchQuery && !filterBrand && (
            <button
              onClick={() => setIsBrowserOpen(true)}
              className="px-6 py-3 bg-accent text-background rounded-xl font-medium hover:bg-accent-hover transition-colors"
            >
              Browse & Add Paints
            </button>
          )}
        </div>
      )}

      <PaintBrowser
        isOpen={isBrowserOpen}
        onClose={() => setIsBrowserOpen(false)}
      />
    </div>
  );
}
