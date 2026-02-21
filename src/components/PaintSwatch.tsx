"use client";

interface PaintSwatchProps {
  hex: string;
  name: string;
  brand?: string;
  type?: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  onClick?: () => void;
  selected?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "w-8 h-8",
  md: "w-10 h-10",
  lg: "w-14 h-14",
};

const typeColors: Record<string, string> = {
  base: "bg-blue-900/50 text-blue-300",
  layer: "bg-green-900/50 text-green-300",
  shade: "bg-purple-900/50 text-purple-300",
  contrast: "bg-orange-900/50 text-orange-300",
  technical: "bg-cyan-900/50 text-cyan-300",
  dry: "bg-yellow-900/50 text-yellow-300",
  metallic: "bg-amber-900/50 text-amber-200",
  spray: "bg-gray-700/50 text-gray-300",
  wash: "bg-purple-900/50 text-purple-300",
  ink: "bg-indigo-900/50 text-indigo-300",
};

function isLightColor(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}

export default function PaintSwatch({
  hex,
  name,
  brand,
  type,
  size = "md",
  showLabel = true,
  onClick,
  selected = false,
  className = "",
}: PaintSwatchProps) {
  return (
    <div
      className={`flex items-center gap-3 ${onClick ? "cursor-pointer" : ""} ${className}`}
      onClick={onClick}
    >
      <div
        className={`${sizeClasses[size]} rounded-full border-2 ${
          selected ? "border-accent ring-2 ring-accent/30" : "border-border"
        } shadow-inner flex-shrink-0`}
        style={{ backgroundColor: hex }}
        title={`${name} (${hex})`}
      />
      {showLabel && (
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{name}</p>
          <div className="flex items-center gap-2">
            {brand && (
              <span className="text-xs text-foreground-muted">{brand}</span>
            )}
            {type && (
              <span
                className={`technique-badge ${typeColors[type] || "bg-surface-light text-foreground-muted"}`}
              >
                {type}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function PaintSwatchCompact({
  hex,
  name,
}: {
  hex: string;
  name: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-5 h-5 rounded-full border border-border flex-shrink-0"
        style={{ backgroundColor: hex }}
      />
      <span className="text-sm">{name}</span>
      <span className="text-xs font-mono text-foreground-muted">{hex}</span>
    </div>
  );
}

export { isLightColor };
