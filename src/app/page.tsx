"use client";

import Link from "next/link";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SignInButton } from "@clerk/nextjs";

function DashboardContent() {
  const recipes = useQuery(api.recipeQueries.getUserRecipes);
  const inventory = useQuery(api.inventory.getUserInventory);
  const projects = useQuery(api.projects.list);

  const recentRecipes = recipes?.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Hero action */}
      <div className="bg-surface rounded-2xl border border-border p-8 mb-8">
        <h1 className="font-display text-2xl font-bold text-accent mb-2">
          Ready to paint?
        </h1>
        <p className="text-foreground-muted mb-6">
          Upload a reference image and get a step-by-step recipe using your
          paints.
        </p>
        <div className="flex gap-3 flex-wrap">
          <Link
            href="/generate"
            className="px-6 py-3 bg-accent text-background rounded-xl font-medium hover:bg-accent-hover transition-colors"
          >
            Generate Recipe
          </Link>
          {(!inventory || inventory.length === 0) && (
            <Link
              href="/paints"
              className="px-6 py-3 bg-surface-light border border-border text-foreground rounded-xl font-medium hover:border-accent/50 transition-colors"
            >
              Add Your Paints First
            </Link>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-surface rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-display font-bold text-accent">
            {inventory?.length ?? 0}
          </p>
          <p className="text-sm text-foreground-muted">Paints Owned</p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-display font-bold text-accent">
            {recipes?.length ?? 0}
          </p>
          <p className="text-sm text-foreground-muted">Recipes</p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-display font-bold text-accent">
            {projects?.length ?? 0}
          </p>
          <p className="text-sm text-foreground-muted">Projects</p>
        </div>
      </div>

      {/* Recent recipes */}
      {recentRecipes && recentRecipes.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">
              Recent Recipes
            </h2>
            <Link
              href="/recipes"
              className="text-sm text-accent hover:text-accent-hover"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentRecipes.map((recipe) => (
              <Link
                key={recipe._id}
                href={`/recipes/${recipe._id}`}
                className="bg-surface rounded-xl border border-border p-4 hover:border-accent/30 transition-colors"
              >
                {recipe.imageUrl && (
                  <img
                    src={recipe.imageUrl}
                    alt={recipe.title}
                    className="w-full h-32 object-cover rounded-lg mb-3"
                  />
                )}
                <h3 className="font-medium text-sm mb-1">{recipe.title}</h3>
                <p className="text-xs text-foreground-muted">
                  {recipe.recipe.steps.length} steps
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Empty state for new users */}
      {inventory && inventory.length === 0 && (
        <div className="bg-surface rounded-2xl border border-border p-8 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground mb-2">
            Welcome to thincoats
          </h2>
          <p className="text-foreground-muted mb-6 max-w-md mx-auto">
            Get started by adding the paints you own. Then you can upload
            reference images and get AI-generated painting recipes tailored to
            your collection.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/paints"
              className="px-6 py-3 bg-accent text-background rounded-xl font-medium hover:bg-accent-hover transition-colors"
            >
              Browse & Add Paints
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <AuthLoading>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-foreground-muted text-sm">Loading...</p>
          </div>
        </div>
      </AuthLoading>

      <Unauthenticated>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center mb-16">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-accent mb-4">
              thincoats
            </h1>
            <p className="text-xl text-foreground/80 mb-2">
              AI-Powered Miniature Painting Assistant
            </p>
            <p className="text-foreground-muted max-w-lg mx-auto mb-8">
              Upload a reference image and instantly get step-by-step painting
              recipes using paints you actually own. Powered by AI vision and
              color science.
            </p>
            <SignInButton mode="modal">
              <button className="px-8 py-3 bg-accent text-background rounded-xl font-medium text-lg hover:bg-accent-hover transition-colors">
                Get Started
              </button>
            </SignInButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface rounded-xl border border-border p-6">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center mb-4">
                <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="font-display font-semibold mb-2">
                Upload Reference
              </h3>
              <p className="text-sm text-foreground-muted">
                Drop in any image — painted minis, box art, concept art, movie
                screenshots.
              </p>
            </div>
            <div className="bg-surface rounded-xl border border-border p-6">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center mb-4">
                <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
              </div>
              <h3 className="font-display font-semibold mb-2">
                AI Matches Your Paints
              </h3>
              <p className="text-sm text-foreground-muted">
                Colors are extracted and matched to paints you own using
                perceptual color science.
              </p>
            </div>
            <div className="bg-surface rounded-xl border border-border p-6">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center mb-4">
                <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <h3 className="font-display font-semibold mb-2">
                Get Your Recipe
              </h3>
              <p className="text-sm text-foreground-muted">
                Receive step-by-step instructions with techniques, paints, and
                pro tips.
              </p>
            </div>
          </div>
        </div>
      </Unauthenticated>

      <Authenticated>
        <DashboardContent />
      </Authenticated>
    </>
  );
}
