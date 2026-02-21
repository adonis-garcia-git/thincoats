import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const getUserRecipes = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const recipes = await ctx.db
      .query("recipes")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .collect();

    // Attach image URLs
    return Promise.all(
      recipes.map(async (recipe) => ({
        ...recipe,
        imageUrl: recipe.imageStorageId
          ? await ctx.storage.getUrl(recipe.imageStorageId)
          : null,
      }))
    );
  },
});

export const getRecipe = query({
  args: { id: v.id("recipes") },
  handler: async (ctx, args) => {
    const recipe = await ctx.db.get(args.id);
    if (!recipe) return null;

    return {
      ...recipe,
      imageUrl: recipe.imageStorageId
        ? await ctx.storage.getUrl(recipe.imageStorageId)
        : null,
    };
  },
});

export const deleteRecipe = mutation({
  args: { id: v.id("recipes") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const recipe = await ctx.db.get(args.id);
    if (!recipe || recipe.userId !== identity.subject) {
      throw new Error("Not authorized");
    }

    await ctx.db.delete(args.id);
  },
});

export const addToProject = mutation({
  args: {
    recipeId: v.id("recipes"),
    projectId: v.id("projects"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const recipe = await ctx.db.get(args.recipeId);
    if (!recipe || recipe.userId !== identity.subject) {
      throw new Error("Not authorized");
    }

    await ctx.db.patch(args.recipeId, { projectId: args.projectId });
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveRecipe = internalMutation({
  args: {
    userId: v.string(),
    title: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    extractedColors: v.array(
      v.object({
        hex: v.string(),
        rgb: v.object({ r: v.number(), g: v.number(), b: v.number() }),
      })
    ),
    matchedPaints: v.array(
      v.object({
        colorHex: v.string(),
        matches: v.array(
          v.object({
            paintId: v.id("paints"),
            paintName: v.string(),
            paintBrand: v.string(),
            paintHex: v.string(),
            deltaE: v.number(),
          })
        ),
      })
    ),
    recipe: v.object({
      primer: v.string(),
      steps: v.array(
        v.object({
          stepNumber: v.number(),
          technique: v.string(),
          area: v.string(),
          paints: v.array(
            v.object({
              name: v.string(),
              brand: v.string(),
              hex: v.string(),
            })
          ),
          mixingRatio: v.optional(v.string()),
          description: v.string(),
          tip: v.optional(v.string()),
        })
      ),
      missingPaints: v.array(
        v.object({
          name: v.string(),
          brand: v.string(),
          hex: v.string(),
          reason: v.string(),
        })
      ),
      notes: v.optional(v.string()),
      difficulty: v.optional(v.union(v.literal("beginner"), v.literal("intermediate"), v.literal("advanced"), v.literal("expert"))),
      estimatedTime: v.optional(v.string()),
      description: v.optional(v.string()),
    }),
    projectId: v.optional(v.id("projects")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("recipes", {
      userId: args.userId,
      title: args.title,
      imageStorageId: args.imageStorageId,
      extractedColors: args.extractedColors,
      matchedPaints: args.matchedPaints,
      recipe: args.recipe,
      projectId: args.projectId,
    });
  },
});
