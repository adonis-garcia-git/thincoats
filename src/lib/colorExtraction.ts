import { rgbToHex } from "./colorScience";

// ColorThief uses default export and must be loaded client-side only
// We dynamically import it to avoid SSR issues

export interface ExtractedColor {
  hex: string;
  rgb: { r: number; g: number; b: number };
}

export async function extractDominantColors(
  imageElement: HTMLImageElement,
  colorCount = 8
): Promise<ExtractedColor[]> {
  // Dynamic import to avoid SSR issues (colorthief uses canvas)
  const ColorThief = (await import("colorthief")).default;
  const colorThief = new ColorThief();

  // Ensure image is loaded
  if (!imageElement.complete) {
    await new Promise<void>((resolve) => {
      imageElement.onload = () => resolve();
    });
  }

  // Get dominant colors as RGB arrays
  const palette: [number, number, number][] = colorThief.getPalette(
    imageElement,
    colorCount
  );

  return palette.map(([r, g, b]) => ({
    hex: rgbToHex(r, g, b),
    rgb: { r, g, b },
  }));
}

export function imageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data:image/...;base64, prefix
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function getImageMediaType(
  file: File
): "image/jpeg" | "image/png" | "image/gif" | "image/webp" {
  const typeMap: Record<string, "image/jpeg" | "image/png" | "image/gif" | "image/webp"> = {
    "image/jpeg": "image/jpeg",
    "image/jpg": "image/jpeg",
    "image/png": "image/png",
    "image/gif": "image/gif",
    "image/webp": "image/webp",
  };
  return typeMap[file.type] || "image/jpeg";
}
