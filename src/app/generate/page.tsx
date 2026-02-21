"use client";

import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import ImageUpload from "@/components/ImageUpload";
import ColorPalette from "@/components/ColorPalette";
import RecipeCard from "@/components/RecipeCard";
import { extractDominantColors, imageToBase64, getImageMediaType, type ExtractedColor } from "@/lib/colorExtraction";
import { findClosestPaints, type PaintMatch, type PaintRecord } from "@/lib/colorScience";
import Link from "next/link";

const LOADING_MESSAGES = [
  "Priming the canvas...",
  "Thinning the paints...",
  "Preparing the palette...",
  "Applying base coats...",
  "Studying the reference...",
  "Mixing custom colors...",
  "Adding highlights...",
  "Perfecting the blend...",
  "Varnishing the finish...",
];

export default function GeneratePage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedColors, setExtractedColors] = useState<ExtractedColor[]>([]);
  const [matchedPaints, setMatchedPaints] = useState<
    Array<{ colorHex: string; matches: PaintMatch[] }>
  >([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [title, setTitle] = useState("");
  const [generatedRecipe, setGeneratedRecipe] = useState<{
    recipeId: string;
    recipe: {
      primer: string;
      steps: Array<{
        stepNumber: number;
        technique: string;
        area: string;
        paints: Array<{ name: string; brand: string; hex: string }>;
        mixingRatio?: string;
        description: string;
        tip?: string;
      }>;
      missingPaints: Array<{
        name: string;
        brand: string;
        hex: string;
        reason: string;
      }>;
      notes?: string;
      difficulty?: "beginner" | "intermediate" | "advanced" | "expert";
      estimatedTime?: string;
      description?: string;
    };
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const inventory = useQuery(api.inventory.getUserInventory);
  const allPaints = useQuery(api.paints.list, {});
  const generateUploadUrl = useMutation(api.recipeQueries.generateUploadUrl);
  const generateRecipe = useAction(api.recipes.generateRecipe);

  const handleImageSelected = useCallback(
    async (file: File, url: string) => {
      setSelectedFile(file);
      setPreviewUrl(url);
      setExtractedColors([]);
      setMatchedPaints([]);
      setGeneratedRecipe(null);
      setError(null);
      setIsExtracting(true);

      try {
        // Create an image element for ColorThief
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = url;
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
        });
        imageRef.current = img;

        // Extract colors
        const colors = await extractDominantColors(img, 8);
        setExtractedColors(colors);

        // Match against inventory
        if (inventory && inventory.length > 0) {
          const paintRecords: PaintRecord[] = inventory
            .filter(Boolean)
            .map((p) => ({
              _id: p!._id,
              name: p!.name,
              brand: p!.brand,
              hex: p!.hex,
              type: p!.type,
              range: p!.range,
              finish: p!.finish,
              opacity: p!.opacity,
            }));

          const matches = colors.map((color) => ({
            colorHex: color.hex,
            matches: findClosestPaints(color.hex, paintRecords, 15, 3),
          }));
          setMatchedPaints(matches);
        }
      } catch (err) {
        console.error("Color extraction failed:", err);
        setError("Failed to extract colors from image. Please try another image.");
      } finally {
        setIsExtracting(false);
      }
    },
    [inventory]
  );

  const handleGenerate = async () => {
    if (!selectedFile || !inventory) return;

    setIsGenerating(true);
    setError(null);
    setGeneratedRecipe(null);

    // Rotate loading messages
    let msgIndex = 0;
    setLoadingMessage(LOADING_MESSAGES[0]);
    const msgInterval = setInterval(() => {
      msgIndex = (msgIndex + 1) % LOADING_MESSAGES.length;
      setLoadingMessage(LOADING_MESSAGES[msgIndex]);
    }, 3000);

    try {
      // Upload image to Convex storage
      const uploadUrl = await generateUploadUrl();
      const uploadResult = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": selectedFile.type },
        body: selectedFile,
      });
      const { storageId } = await uploadResult.json();

      // Get base64 for Claude
      const base64 = await imageToBase64(selectedFile);
      const mediaType = getImageMediaType(selectedFile);

      // Build inventory data for the prompt
      const inventoryData = inventory.filter(Boolean).map((p) => ({
        name: p!.name,
        brand: p!.brand,
        hex: p!.hex,
        type: p!.type,
        range: p!.range,
      }));

      // Build matched paints with proper Convex IDs
      const matchedPaintsForApi = matchedPaints.map((mp) => ({
        colorHex: mp.colorHex,
        matches: mp.matches.map((m) => ({
          paintId: m.paintId as Id<"paints">,
          paintName: m.paintName,
          paintBrand: m.paintBrand,
          paintHex: m.paintHex,
          deltaE: m.deltaE,
        })),
      }));

      const result = await generateRecipe({
        imageBase64: base64,
        mediaType,
        extractedColors,
        matchedPaints: matchedPaintsForApi,
        userInventory: inventoryData,
        title: title || "Untitled Recipe",
        imageStorageId: storageId,
      });

      setGeneratedRecipe(result);
    } catch (err) {
      console.error("Recipe generation failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate recipe. Please try again."
      );
    } finally {
      clearInterval(msgInterval);
      setIsGenerating(false);
    }
  };

  const hasNoPaints = inventory !== undefined && inventory.length === 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-display text-2xl font-bold text-accent mb-2">
        Generate Recipe
      </h1>
      <p className="text-foreground-muted text-sm mb-8">
        Upload a reference image and get a painting recipe tailored to your
        paint collection.
      </p>

      {hasNoPaints && (
        <div className="bg-accent/10 border border-accent/30 rounded-xl p-4 mb-6">
          <p className="text-sm text-accent">
            You haven&apos;t added any paints yet. Recipes work best when you
            have paints in your inventory.{" "}
            <Link href="/paints" className="underline font-medium">
              Add paints first
            </Link>
          </p>
        </div>
      )}

      {/* Image upload */}
      <div className="mb-6">
        <ImageUpload
          onImageSelected={handleImageSelected}
          previewUrl={previewUrl}
          disabled={isGenerating}
        />
      </div>

      {/* Color extraction loading */}
      {isExtracting && (
        <div className="flex items-center gap-3 mb-6">
          <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-foreground-muted">
            Extracting colors...
          </p>
        </div>
      )}

      {/* Extracted colors */}
      {extractedColors.length > 0 && (
        <div className="mb-6">
          <ColorPalette
            colors={extractedColors}
            matchedPaints={matchedPaints}
          />
        </div>
      )}

      {/* Title + Generate */}
      {extractedColors.length > 0 && !generatedRecipe && (
        <div className="space-y-4 mb-6">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Recipe title (e.g., 'Ultramarines Intercessor')"
            className="w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-accent"
          />

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !selectedFile}
            className="w-full py-3.5 bg-accent text-background rounded-xl font-medium text-lg hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? "Generating..." : "Generate Painting Recipe"}
          </button>
        </div>
      )}

      {/* Loading state */}
      {isGenerating && (
        <div className="bg-surface rounded-2xl border border-border p-8 text-center mb-6">
          <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-accent font-display font-medium text-lg mb-1">
            {loadingMessage}
          </p>
          <p className="text-foreground-muted text-sm">
            This usually takes 10-20 seconds
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 mb-6">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Generated recipe */}
      {generatedRecipe && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold">
              Your Painting Recipe
            </h2>
            <Link
              href={`/recipes/${generatedRecipe.recipeId}`}
              className="text-sm text-accent hover:text-accent-hover"
            >
              View Full Recipe
            </Link>
          </div>
          <RecipeCard recipe={generatedRecipe.recipe} />
        </div>
      )}
    </div>
  );
}
