"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function RecipesPage() {
  const recipes = useQuery(api.recipeQueries.getUserRecipes);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-accent">
            My Recipes
          </h1>
          <p className="text-sm text-foreground-muted">
            {recipes?.length ?? 0} recipes generated
          </p>
        </div>
        <Link
          href="/generate"
          className="px-4 py-2.5 bg-accent text-background rounded-xl font-medium text-sm hover:bg-accent-hover transition-colors"
        >
          + New Recipe
        </Link>
      </div>

      {recipes === undefined ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-foreground-muted mb-4">No recipes yet</p>
          <Link
            href="/generate"
            className="px-6 py-3 bg-accent text-background rounded-xl font-medium hover:bg-accent-hover transition-colors"
          >
            Generate Your First Recipe
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.map((recipe) => (
            <Link
              key={recipe._id}
              href={`/recipes/${recipe._id}`}
              className="bg-surface rounded-xl border border-border overflow-hidden hover:border-accent/30 transition-colors"
            >
              {recipe.imageUrl ? (
                <img
                  src={recipe.imageUrl}
                  alt={recipe.title}
                  className="w-full h-40 object-cover"
                />
              ) : (
                <div className="w-full h-40 bg-surface-light flex items-center justify-center">
                  <svg className="w-10 h-10 text-foreground-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
              <div className="p-4">
                <h3 className="font-medium text-sm mb-1">{recipe.title}</h3>
                <div className="flex items-center gap-3 text-xs text-foreground-muted">
                  {recipe.recipe.difficulty && (
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                      recipe.recipe.difficulty === "beginner" ? "bg-green-900/60 text-green-300 border-green-700/50" :
                      recipe.recipe.difficulty === "intermediate" ? "bg-yellow-900/60 text-yellow-300 border-yellow-700/50" :
                      recipe.recipe.difficulty === "advanced" ? "bg-orange-900/60 text-orange-300 border-orange-700/50" :
                      "bg-red-900/60 text-red-300 border-red-700/50"
                    }`}>
                      {recipe.recipe.difficulty.charAt(0).toUpperCase() + recipe.recipe.difficulty.slice(1)}
                    </span>
                  )}
                  {recipe.recipe.estimatedTime && (
                    <span>{recipe.recipe.estimatedTime}</span>
                  )}
                  <span>{recipe.recipe.steps.length} steps</span>
                  {recipe.extractedColors.length > 0 && (
                    <div className="flex gap-0.5">
                      {recipe.extractedColors.slice(0, 5).map((c, i) => (
                        <div
                          key={i}
                          className="w-3 h-3 rounded-full border border-border"
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
