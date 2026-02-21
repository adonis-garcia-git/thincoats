"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import PaintSwatch from "./PaintSwatch";

interface PaintBrowserProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PaintBrowser({ isOpen, onClose }: PaintBrowserProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string | undefined>();
  const [selectedRange, setSelectedRange] = useState<string | undefined>();

  const brands = useQuery(api.paints.getBrands);
  const ranges = useQuery(
    api.paints.getRanges,
    selectedBrand ? { brand: selectedBrand } : "skip"
  );
  const searchResults = useQuery(
    api.paints.search,
    searchQuery.trim().length > 0
      ? { query: searchQuery, brand: selectedBrand }
      : "skip"
  );
  const browsePaints = useQuery(
    api.paints.list,
    !searchQuery.trim()
      ? { brand: selectedBrand, range: selectedRange }
      : "skip"
  );

  const addPaint = useMutation(api.inventory.addPaint);
  const removePaint = useMutation(api.inventory.removePaint);
  const userInventory = useQuery(api.inventory.getUserInventory);

  const inventoryPaintIds = new Set(
    userInventory?.map((p) => p?._id).filter(Boolean) || []
  );

  const displayPaints = searchQuery.trim() ? searchResults : browsePaints;

  const handleTogglePaint = async (paintId: Id<"paints">) => {
    if (inventoryPaintIds.has(paintId)) {
      await removePaint({ paintId });
    } else {
      await addPaint({ paintId });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-2xl w-full max-w-2xl h-[85vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-display text-lg font-semibold text-accent">
            Add Paints
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-light flex items-center justify-center hover:bg-border transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-border space-y-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search paints by name..."
            className="w-full bg-surface-light border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-accent"
          />

          {/* Brand filters */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => {
                setSelectedBrand(undefined);
                setSelectedRange(undefined);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                !selectedBrand
                  ? "bg-accent text-background"
                  : "bg-surface-light text-foreground-muted hover:text-foreground"
              }`}
            >
              All
            </button>
            {brands?.map((brand) => (
              <button
                key={brand}
                onClick={() => {
                  setSelectedBrand(brand);
                  setSelectedRange(undefined);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedBrand === brand
                    ? "bg-accent text-background"
                    : "bg-surface-light text-foreground-muted hover:text-foreground"
                }`}
              >
                {brand}
              </button>
            ))}
          </div>

          {/* Range filters */}
          <div className="min-h-[36px]">
            {selectedBrand && ranges && ranges.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setSelectedRange(undefined)}
                  className={`px-2.5 py-1 rounded text-xs transition-colors ${
                    !selectedRange
                      ? "bg-secondary text-white"
                      : "bg-surface-light text-foreground-muted hover:text-foreground"
                  }`}
                >
                  All Ranges
                </button>
                {ranges.map((range) => (
                  <button
                    key={range}
                    onClick={() => setSelectedRange(range)}
                    className={`px-2.5 py-1 rounded text-xs transition-colors ${
                      selectedRange === range
                        ? "bg-secondary text-white"
                        : "bg-surface-light text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Paint list */}
        <div className="flex-1 overflow-y-auto p-4">
          {displayPaints === undefined ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-foreground-muted text-sm">Loading paints...</p>
            </div>
          ) : displayPaints.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-foreground-muted text-sm">
                {searchQuery ? "No paints found" : "No paints in this category"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {displayPaints.map((paint) => {
                const isOwned = inventoryPaintIds.has(paint._id);
                return (
                  <div
                    key={paint._id}
                    className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors ${
                      isOwned
                        ? "border-accent/30 bg-accent/5"
                        : "border-border hover:border-border-light"
                    }`}
                  >
                    <PaintSwatch
                      hex={paint.hex}
                      name={paint.name}
                      brand={paint.brand}
                      type={paint.type}
                      size="sm"
                    />
                    <button
                      onClick={() => handleTogglePaint(paint._id)}
                      className={`ml-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-shrink-0 ${
                        isOwned
                          ? "bg-accent/20 text-accent hover:bg-danger hover:text-white"
                          : "bg-accent text-background hover:bg-accent-hover"
                      }`}
                    >
                      {isOwned ? "Remove" : "Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
