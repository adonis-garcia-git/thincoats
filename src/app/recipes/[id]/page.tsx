"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import RecipeCard from "@/components/RecipeCard";
import ColorPalette from "@/components/ColorPalette";

export default function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const recipe = useQuery(api.recipeQueries.getRecipe, {
    id: id as Id<"recipes">,
  });
  const deleteRecipe = useMutation(api.recipeQueries.deleteRecipe);
  const projects = useQuery(api.projects.list);
  const addToProject = useMutation(api.recipeQueries.addToProject);

  if (recipe === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (recipe === null) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 text-center">
        <p className="text-foreground-muted mb-4">Recipe not found</p>
        <Link href="/recipes" className="text-accent hover:text-accent-hover">
          Back to recipes
        </Link>
      </div>
    );
  }

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this recipe?")) {
      await deleteRecipe({ id: recipe._id });
      window.location.href = "/recipes";
    }
  };

  const handleAddToProject = async (projectId: Id<"projects">) => {
    await addToProject({ recipeId: recipe._id, projectId });
  };

  const difficultyConfig: Record<string, { label: string; classes: string }> = {
    beginner: { label: "Beginner", classes: "bg-green-900/60 text-green-300 border-green-700/50" },
    intermediate: { label: "Intermediate", classes: "bg-yellow-900/60 text-yellow-300 border-yellow-700/50" },
    advanced: { label: "Advanced", classes: "bg-orange-900/60 text-orange-300 border-orange-700/50" },
    expert: { label: "Expert", classes: "bg-red-900/60 text-red-300 border-red-700/50" },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href="/recipes"
            className="text-sm text-foreground-muted hover:text-foreground mb-2 inline-block"
          >
            &larr; All Recipes
          </Link>
          <h1 className="font-display text-2xl font-bold text-accent">
            {recipe.title}
          </h1>
        </div>
        <button
          onClick={handleDelete}
          className="text-sm text-foreground-muted hover:text-danger transition-colors"
        >
          Delete
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left sidebar */}
        <div className="lg:w-[380px] lg:flex-shrink-0">
          <div className="lg:sticky lg:top-8 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto space-y-4">
            {/* Reference image */}
            {recipe.imageUrl && (
              <img
                src={recipe.imageUrl}
                alt={recipe.title}
                className="w-full max-h-64 object-contain rounded-xl border border-border"
              />
            )}

            {/* Difficulty / Time / Description */}
            {(recipe.recipe.difficulty || recipe.recipe.estimatedTime || recipe.recipe.description) && (
              <div className="bg-surface rounded-xl border border-border p-4 space-y-3">
                <div className="flex items-center gap-3 flex-wrap">
                  {recipe.recipe.difficulty && difficultyConfig[recipe.recipe.difficulty] && (
                    <span className={`technique-badge border ${difficultyConfig[recipe.recipe.difficulty].classes}`}>
                      {difficultyConfig[recipe.recipe.difficulty].label}
                    </span>
                  )}
                  {recipe.recipe.estimatedTime && (
                    <span className="flex items-center gap-1.5 text-sm text-foreground-muted">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <circle cx="12" cy="12" r="10" strokeWidth="1.5" />
                        <path strokeLinecap="round" strokeWidth="1.5" d="M12 6v6l4 2" />
                      </svg>
                      {recipe.recipe.estimatedTime}
                    </span>
                  )}
                </div>
                {recipe.recipe.description && (
                  <p className="text-sm text-foreground/80">{recipe.recipe.description}</p>
                )}
              </div>
            )}

            {/* Extracted colors */}
            {recipe.extractedColors.length > 0 && (
              <ColorPalette
                colors={recipe.extractedColors}
                matchedPaints={recipe.matchedPaints}
              />
            )}

            {/* Missing paints */}
            {recipe.recipe.missingPaints.length > 0 && (
              <div className="bg-surface rounded-xl border border-border p-4">
                <h4 className="font-display text-sm font-semibold text-foreground-muted mb-3">
                  Recommended Paints to Add
                </h4>
                <div className="space-y-2">
                  {recipe.recipe.missingPaints.map((paint, i) => (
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

            {/* Add to project */}
            {projects && projects.length > 0 && (
              <div className="bg-surface rounded-xl border border-border p-4">
                <h3 className="text-sm font-medium text-foreground-muted mb-2">
                  Add to Project
                </h3>
                <div className="flex gap-2 flex-wrap">
                  {projects.map((project) => (
                    <button
                      key={project._id}
                      onClick={() => handleAddToProject(project._id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        recipe.projectId === project._id
                          ? "bg-accent text-background"
                          : "bg-surface-light text-foreground-muted hover:text-foreground border border-border"
                      }`}
                    >
                      {project.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            {recipe.recipe.notes && (
              <div className="bg-surface rounded-xl border border-border p-4">
                <h4 className="font-display text-sm font-semibold text-foreground-muted mb-2">
                  Notes
                </h4>
                <p className="text-sm text-foreground/80">{recipe.recipe.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right panel - Recipe steps */}
        <div className="flex-1 min-w-0">
          <RecipeCard recipe={recipe.recipe} compact />
        </div>
      </div>
    </div>
  );
}
