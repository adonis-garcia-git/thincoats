import { mutation } from "./_generated/server";

// Import paint data — this will be loaded at build time
import paintsData from "../src/data/paints.json";

export const seedPaints = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if paints already exist (idempotent)
    const existing = await ctx.db.query("paints").first();
    if (existing) {
      console.log("Paint database already seeded, skipping.");
      return { seeded: false, count: 0 };
    }

    let count = 0;
    for (const paint of paintsData) {
      await ctx.db.insert("paints", {
        brand: paint.brand,
        range: paint.range,
        name: paint.name,
        hex: paint.hex,
        type: paint.type,
        finish: paint.finish,
        opacity: paint.opacity,
        discontinued: paint.discontinued,
      });
      count++;
    }

    console.log(`Seeded ${count} paints.`);
    return { seeded: true, count };
  },
});
