import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  paints: defineTable({
    brand: v.string(),
    range: v.string(),
    name: v.string(),
    hex: v.string(),
    type: v.string(),
    finish: v.string(),
    opacity: v.string(),
    discontinued: v.boolean(),
  })
    .index("by_brand", ["brand"])
    .index("by_brand_range", ["brand", "range"])
    .index("by_name", ["name"])
    .searchIndex("search_name", {
      searchField: "name",
      filterFields: ["brand", "range"],
    }),

  userInventory: defineTable({
    userId: v.string(),
    paintId: v.id("paints"),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_paintId", ["userId", "paintId"]),

  recipes: defineTable({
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
    status: v.optional(v.string()),
  })
    .index("by_userId", ["userId"])
    .index("by_projectId", ["projectId"]),

  projects: defineTable({
    userId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
  }).index("by_userId", ["userId"]),
});
