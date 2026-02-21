"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const project = useQuery(api.projects.get, {
    id: id as Id<"projects">,
  });
  const removeProject = useMutation(api.projects.remove);

  if (project === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (project === null) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 text-center">
        <p className="text-foreground-muted mb-4">Project not found</p>
        <Link
          href="/projects"
          className="text-accent hover:text-accent-hover"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this project?")) {
      await removeProject({ id: project._id });
      window.location.href = "/projects";
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href="/projects"
            className="text-sm text-foreground-muted hover:text-foreground mb-2 inline-block"
          >
            &larr; All Projects
          </Link>
          <h1 className="font-display text-2xl font-bold text-accent">
            {project.name}
          </h1>
          {project.description && (
            <p className="text-sm text-foreground-muted mt-1">
              {project.description}
            </p>
          )}
        </div>
        <button
          onClick={handleDelete}
          className="text-sm text-foreground-muted hover:text-danger transition-colors"
        >
          Delete Project
        </button>
      </div>

      {/* Recipes in project */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold">Recipes</h2>
          <Link
            href="/generate"
            className="text-sm text-accent hover:text-accent-hover"
          >
            + Generate New
          </Link>
        </div>

        {project.recipes.length === 0 ? (
          <div className="text-center py-12 bg-surface rounded-xl border border-border">
            <p className="text-foreground-muted mb-4">
              No recipes in this project yet
            </p>
            <p className="text-sm text-foreground-muted">
              Generate a recipe and add it to this project, or assign existing
              recipes from the recipe detail page.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.recipes.map((recipe) => (
              <Link
                key={recipe._id}
                href={`/recipes/${recipe._id}`}
                className="bg-surface rounded-xl border border-border p-4 hover:border-accent/30 transition-colors"
              >
                <h3 className="font-medium text-sm mb-1">{recipe.title}</h3>
                <div className="flex items-center gap-3 text-xs text-foreground-muted">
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
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
