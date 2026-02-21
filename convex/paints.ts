import { query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {
    brand: v.optional(v.string()),
    range: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.brand && args.range) {
      return await ctx.db
        .query("paints")
        .withIndex("by_brand_range", (q) =>
          q.eq("brand", args.brand!).eq("range", args.range!)
        )
        .collect();
    }
    if (args.brand) {
      return await ctx.db
        .query("paints")
        .withIndex("by_brand", (q) => q.eq("brand", args.brand!))
        .collect();
    }
    return await ctx.db.query("paints").collect();
  },
});

export const search = query({
  args: {
    query: v.string(),
    brand: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!args.query.trim()) return [];

    let searchQuery = ctx.db
      .query("paints")
      .withSearchIndex("search_name", (q) => {
        let s = q.search("name", args.query);
        if (args.brand) {
          s = s.eq("brand", args.brand);
        }
        return s;
      });

    return await searchQuery.take(20);
  },
});

export const getById = query({
  args: { id: v.id("paints") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getBrands = query({
  args: {},
  handler: async (ctx) => {
    const paints = await ctx.db.query("paints").collect();
    const brands = [...new Set(paints.map((p) => p.brand))];
    return brands.sort();
  },
});

export const getRanges = query({
  args: { brand: v.string() },
  handler: async (ctx, args) => {
    const paints = await ctx.db
      .query("paints")
      .withIndex("by_brand", (q) => q.eq("brand", args.brand))
      .collect();
    const ranges = [...new Set(paints.map((p) => p.range))];
    return ranges.sort();
  },
});
