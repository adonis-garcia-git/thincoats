import convert from "color-convert";

// ---- Color Conversion Utilities ----

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function hexToLab(hex: string): [number, number, number] {
  const rgb = hexToRgb(hex);
  return convert.rgb.lab(rgb);
}

export function labToHex(lab: [number, number, number]): string {
  const rgb = convert.lab.rgb(lab);
  return rgbToHex(rgb[0], rgb[1], rgb[2]);
}

// ---- Delta E CIEDE2000 Implementation ----
// Reference: "The CIEDE2000 Color-Difference Formula" by Luo, Cui, Rigg (2001)

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function deltaE2000(
  lab1: [number, number, number],
  lab2: [number, number, number],
  kL = 1,
  kC = 1,
  kH = 1
): number {
  const [L1, a1, b1] = lab1;
  const [L2, a2, b2] = lab2;

  // Step 1: Calculate C' and h'
  const C1 = Math.sqrt(a1 * a1 + b1 * b1);
  const C2 = Math.sqrt(a2 * a2 + b2 * b2);
  const Cab = (C1 + C2) / 2;

  const Cab7 = Math.pow(Cab, 7);
  const G = 0.5 * (1 - Math.sqrt(Cab7 / (Cab7 + Math.pow(25, 7))));

  const a1p = a1 * (1 + G);
  const a2p = a2 * (1 + G);

  const C1p = Math.sqrt(a1p * a1p + b1 * b1);
  const C2p = Math.sqrt(a2p * a2p + b2 * b2);

  let h1p = toDegrees(Math.atan2(b1, a1p));
  if (h1p < 0) h1p += 360;

  let h2p = toDegrees(Math.atan2(b2, a2p));
  if (h2p < 0) h2p += 360;

  // Step 2: Calculate delta L', delta C', delta H'
  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp: number;
  if (C1p * C2p === 0) {
    dhp = 0;
  } else if (Math.abs(h2p - h1p) <= 180) {
    dhp = h2p - h1p;
  } else if (h2p - h1p > 180) {
    dhp = h2p - h1p - 360;
  } else {
    dhp = h2p - h1p + 360;
  }

  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(toRadians(dhp / 2));

  // Step 3: Calculate CIEDE2000 weighting functions
  const Lp = (L1 + L2) / 2;
  const Cp = (C1p + C2p) / 2;

  let hp: number;
  if (C1p * C2p === 0) {
    hp = h1p + h2p;
  } else if (Math.abs(h1p - h2p) <= 180) {
    hp = (h1p + h2p) / 2;
  } else if (h1p + h2p < 360) {
    hp = (h1p + h2p + 360) / 2;
  } else {
    hp = (h1p + h2p - 360) / 2;
  }

  const T =
    1 -
    0.17 * Math.cos(toRadians(hp - 30)) +
    0.24 * Math.cos(toRadians(2 * hp)) +
    0.32 * Math.cos(toRadians(3 * hp + 6)) -
    0.2 * Math.cos(toRadians(4 * hp - 63));

  const SL =
    1 + (0.015 * Math.pow(Lp - 50, 2)) / Math.sqrt(20 + Math.pow(Lp - 50, 2));
  const SC = 1 + 0.045 * Cp;
  const SH = 1 + 0.015 * Cp * T;

  const Cp7 = Math.pow(Cp, 7);
  const RC = 2 * Math.sqrt(Cp7 / (Cp7 + Math.pow(25, 7)));

  const dTheta = 30 * Math.exp(-Math.pow((hp - 275) / 25, 2));
  const RT = -Math.sin(toRadians(2 * dTheta)) * RC;

  const dE = Math.sqrt(
    Math.pow(dLp / (kL * SL), 2) +
      Math.pow(dCp / (kC * SC), 2) +
      Math.pow(dHp / (kH * SH), 2) +
      RT * (dCp / (kC * SC)) * (dHp / (kH * SH))
  );

  return dE;
}

// ---- Paint Matching ----

export interface PaintMatch {
  paintId: string;
  paintName: string;
  paintBrand: string;
  paintHex: string;
  deltaE: number;
}

export interface PaintRecord {
  _id: string;
  name: string;
  brand: string;
  hex: string;
  type: string;
  range: string;
  finish: string;
  opacity: string;
}

export function findClosestPaints(
  targetHex: string,
  paints: PaintRecord[],
  threshold = 15,
  limit = 3
): PaintMatch[] {
  const targetLab = hexToLab(targetHex);

  const matches: PaintMatch[] = paints
    .map((paint) => {
      const paintLab = hexToLab(paint.hex);
      const dE = deltaE2000(targetLab, paintLab);
      return {
        paintId: paint._id,
        paintName: paint.name,
        paintBrand: paint.brand,
        paintHex: paint.hex,
        deltaE: Math.round(dE * 100) / 100,
      };
    })
    .filter((m) => m.deltaE <= threshold)
    .sort((a, b) => a.deltaE - b.deltaE)
    .slice(0, limit);

  return matches;
}

export function getMatchQuality(deltaE: number): {
  label: string;
  color: string;
} {
  if (deltaE < 1) return { label: "Exact", color: "#4a9a5a" };
  if (deltaE < 3) return { label: "Very Close", color: "#6aaa4a" };
  if (deltaE < 6) return { label: "Close", color: "#D4A843" };
  if (deltaE < 10) return { label: "Similar", color: "#d48443" };
  if (deltaE < 15) return { label: "Approximate", color: "#c46050" };
  return { label: "Different", color: "#c45050" };
}

export function findCrossBrandMatches(
  sourcePaint: PaintRecord,
  allPaints: PaintRecord[],
  limit = 5
): Record<string, PaintMatch[]> {
  const otherBrandPaints = allPaints.filter(
    (p) => p.brand !== sourcePaint.brand
  );

  const matches = findClosestPaints(sourcePaint.hex, otherBrandPaints, 20, 50);

  const byBrand: Record<string, PaintMatch[]> = {};
  for (const match of matches) {
    if (!byBrand[match.paintBrand]) {
      byBrand[match.paintBrand] = [];
    }
    if (byBrand[match.paintBrand].length < limit) {
      byBrand[match.paintBrand].push(match);
    }
  }

  return byBrand;
}
