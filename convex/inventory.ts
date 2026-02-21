import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const getUserInventory = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const inventoryItems = await ctx.db
      .query("userInventory")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();

    const paints = await Promise.all(
      inventoryItems.map(async (item) => {
        const paint = await ctx.db.get(item.paintId);
        return paint ? { ...paint, inventoryId: item._id } : null;
      })
    );

    return paints.filter(Boolean);
  },
});

export const addPaint = mutation({
  args: { paintId: v.id("paints") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Check if already in inventory
    const existing = await ctx.db
      .query("userInventory")
      .withIndex("by_userId_paintId", (q) =>
        q.eq("userId", identity.subject).eq("paintId", args.paintId)
      )
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("userInventory", {
      userId: identity.subject,
      paintId: args.paintId,
    });
  },
});

export const removePaint = mutation({
  args: { paintId: v.id("paints") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("userInventory")
      .withIndex("by_userId_paintId", (q) =>
        q.eq("userId", identity.subject).eq("paintId", args.paintId)
      )
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
    }
  },
});

export const bulkAddPaints = mutation({
  args: { paintIds: v.array(v.id("paints")) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    for (const paintId of args.paintIds) {
      const existing = await ctx.db
        .query("userInventory")
        .withIndex("by_userId_paintId", (q) =>
          q.eq("userId", identity.subject).eq("paintId", paintId)
        )
        .first();

      if (!existing) {
        await ctx.db.insert("userInventory", {
          userId: identity.subject,
          paintId,
        });
      }
    }
  },
});

export const isInInventory = query({
  args: { paintId: v.id("paints") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;

    const existing = await ctx.db
      .query("userInventory")
      .withIndex("by_userId_paintId", (q) =>
        q.eq("userId", identity.subject).eq("paintId", args.paintId)
      )
      .first();

    return !!existing;
  },
});
