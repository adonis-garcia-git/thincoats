# thincoats — Project Plan

## Current Status

**Last Updated:** 2026-02-20
**Phase:** Full build complete — all features implemented, awaiting credentials and deploy
**Completed:**
- [x] Project plan created
- [x] Indexed documentation for Convex, Clerk, Anthropic SDK, Next.js App Router
- [x] Scaffolded Next.js 16 + Convex + Clerk + Tailwind v4
- [x] Convex schema defined (paints, userInventory, recipes, projects)
- [x] Paint database seed data (161 paints: 67 Citadel, 49 Vallejo, 45 Army Painter)
- [x] Paint inventory UI (browse, search, add/remove, brand/range filtering)
- [x] Delta E CIEDE2000 color matching implemented
- [x] Image upload + color extraction (colorthief, drag-and-drop, mobile camera)
- [x] Claude API integration (Convex action with vision, structured output)
- [x] Recipe generator page (full flow: upload → extract → match → generate → display)
- [x] Recipe view page with step cards
- [x] Projects CRUD + recipe organization
- [x] Cross-brand paint matcher
- [x] Navigation, dark theme, loading states, error handling
- [x] Responsive mobile design

**Next:** Configure Clerk, Convex, and Anthropic API keys, then deploy to Vercel

---

## 1. Project Overview

**thincoats** is an AI-powered miniature painting assistant for Warhammer, tabletop, and hobby miniature painters. It solves the core pain point: a painter sees an amazing paint scheme online and wants to replicate it but doesn't know which paints to use — especially from paints they already own. Upload a reference image and instantly get a step-by-step painting recipe using your actual paint inventory. Powered by Claude's vision capabilities for image analysis, Delta E CIEDE2000 for perceptual color matching, and a curated database of 150+ miniature paints across Citadel, Vallejo, and Army Painter brands.

---

## 2. Tech Stack

| Technology | Purpose |
|---|---|
| **Next.js 14+** (App Router) | Frontend framework with TypeScript |
| **Convex** (convex.dev) | Real-time database, server functions, file storage |
| **Clerk** (clerk.com) | Authentication, integrated with Convex |
| **Claude Sonnet 4.5** (Anthropic API) | Multimodal AI for image analysis + recipe generation |
| **colorthief** | Client-side dominant color extraction from images |
| **color-convert** | RGB <-> LAB <-> HEX color space conversions |
| **Tailwind CSS** | Styling (dark theme default) |
| **Vercel** | Deployment |

---

## 3. Feature Checklist

### Feature 1: Paint Database & User Inventory
- [ ] Define Convex schema (paints, userInventory, recipes, projects)
- [ ] Create paint seed data (150+ paints: Citadel, Vallejo, Army Painter)
- [ ] Write idempotent seed mutation
- [ ] Paint browse UI — grid of swatches grouped by brand
- [ ] Paint search with autocomplete
- [ ] Brand → Range → Paint browser
- [ ] Add/remove paints to personal inventory
- [ ] Bulk add by starter sets

### Feature 2: AI Recipe Generator
- [ ] Image upload component (drag-and-drop + mobile camera)
- [ ] Convex file storage integration for uploaded images
- [ ] Client-side color extraction with colorthief (6-8 dominant colors)
- [ ] Delta E CIEDE2000 implementation in TypeScript
- [ ] Color matching: extracted colors → user's paint inventory
- [ ] Claude API integration (Convex action with vision)
- [ ] Expert miniature painter system prompt
- [ ] Structured JSON recipe response parsing
- [ ] Recipe display with step cards
- [ ] Painting-themed loading states
- [ ] Save recipe to database
- [ ] Error handling (invalid JSON, no paints, upload failures)

### Feature 3: Cross-Brand Paint Matching
- [ ] Select any paint → show closest equivalents in other brands
- [ ] Delta E distance indicators (exact/close/approximate)
- [ ] Color swatches with match quality badges

### Feature 4: Project Organization
- [ ] Create/edit/delete projects
- [ ] Save recipes to projects
- [ ] Project detail view with all recipes
- [ ] Project thumbnail images

### Feature 5: Recipe Sharing (stretch)
- [ ] Shareable link generation
- [ ] Recipe image card for social media

---

## 4. Database Schema

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Master paint database (seeded)
  paints: defineTable({
    brand: v.string(),        // "Citadel", "Vallejo", "Army Painter"
    range: v.string(),        // "Base", "Layer", "Shade", "Game Color", etc.
    name: v.string(),         // "Mephiston Red"
    hex: v.string(),          // "#960C09"
    type: v.string(),         // "base", "layer", "shade", "contrast", "technical", "dry", "metallic", "spray"
    finish: v.string(),       // "matte", "satin", "gloss", "metallic"
    opacity: v.string(),      // "opaque", "semi-opaque", "transparent"
    discontinued: v.boolean(),
  })
    .index("by_brand", ["brand"])
    .index("by_brand_range", ["brand", "range"])
    .index("by_name", ["name"])
    .searchIndex("search_name", { searchField: "name", filterFields: ["brand", "range"] }),

  // User's paint inventory
  userInventory: defineTable({
    userId: v.string(),       // Clerk user ID (identity.subject)
    paintId: v.id("paints"),  // Reference to paint
  })
    .index("by_userId", ["userId"])
    .index("by_userId_paintId", ["userId", "paintId"]),

  // Generated recipes
  recipes: defineTable({
    userId: v.string(),
    title: v.string(),
    imageStorageId: v.optional(v.id("_storage")),  // Uploaded reference image
    extractedColors: v.array(v.object({
      hex: v.string(),
      rgb: v.object({ r: v.number(), g: v.number(), b: v.number() }),
    })),
    matchedPaints: v.array(v.object({
      colorHex: v.string(),
      matches: v.array(v.object({
        paintId: v.id("paints"),
        paintName: v.string(),
        paintBrand: v.string(),
        paintHex: v.string(),
        deltaE: v.number(),
      })),
    })),
    recipe: v.object({
      primer: v.string(),
      steps: v.array(v.object({
        stepNumber: v.number(),
        technique: v.string(),     // "base coat", "wash", "dry brush", "layer", "edge highlight", "glaze", etc.
        area: v.string(),          // "armor panels", "cloak", "skin", "base"
        paints: v.array(v.object({
          name: v.string(),
          brand: v.string(),
          hex: v.string(),
        })),
        mixingRatio: v.optional(v.string()),
        description: v.string(),
        tip: v.optional(v.string()),
      })),
      missingPaints: v.array(v.object({
        name: v.string(),
        brand: v.string(),
        hex: v.string(),
        reason: v.string(),
      })),
      notes: v.optional(v.string()),
    }),
    projectId: v.optional(v.id("projects")),
  })
    .index("by_userId", ["userId"])
    .index("by_projectId", ["projectId"]),

  // Projects for organizing recipes
  projects: defineTable({
    userId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
  }).index("by_userId", ["userId"]),
});
```

---

## 5. API Endpoints (Convex Functions)

### Paints (`convex/paints.ts`)
| Function | Type | Description |
|---|---|---|
| `list` | query | List all paints, optionally filtered by brand/range |
| `search` | query | Full-text search paints by name |
| `getById` | query | Get single paint by ID |
| `getBrands` | query | Get distinct brand names |
| `getRanges` | query | Get ranges for a given brand |

### Inventory (`convex/inventory.ts`)
| Function | Type | Description |
|---|---|---|
| `getUserInventory` | query | Get all paints in user's inventory |
| `addPaint` | mutation | Add a paint to user's inventory |
| `removePaint` | mutation | Remove a paint from user's inventory |
| `bulkAddPaints` | mutation | Add multiple paints (starter sets) |
| `isInInventory` | query | Check if a specific paint is in user's inventory |

### Recipes (`convex/recipes.ts`)
| Function | Type | Description |
|---|---|---|
| `generateUploadUrl` | mutation | Generate Convex file storage upload URL |
| `generateRecipe` | action | Send image + colors to Claude API, store result |
| `saveRecipe` | mutation (internal) | Store recipe in database |
| `getUserRecipes` | query | List user's recipes |
| `getRecipe` | query | Get single recipe by ID |
| `deleteRecipe` | mutation | Delete a recipe |
| `addToProject` | mutation | Assign recipe to a project |

### Projects (`convex/projects.ts`)
| Function | Type | Description |
|---|---|---|
| `create` | mutation | Create a new project |
| `list` | query | List user's projects |
| `get` | query | Get project with its recipes |
| `update` | mutation | Update project name/description |
| `delete` | mutation | Delete project and unlink recipes |

### Seed (`convex/seed.ts`)
| Function | Type | Description |
|---|---|---|
| `seedPaints` | mutation | Idempotent seed of paint database |

---

## 6. AI Integration Details

### Claude API Call (Convex Action)

**Runtime:** Node.js (`"use node"` directive for Anthropic SDK)

**Model:** `claude-sonnet-4-5-20250929` (Claude Sonnet 4.5)

**Approach:** Use tool_choice with strict schema to guarantee structured JSON output.

**System Prompt:**
```
You are an expert miniature painter and painting instructor with 20 years of experience painting Warhammer 40K, Age of Sigmar, D&D miniatures, historical minis, and display pieces.

You understand all miniature painting techniques: thin your paints, two thin coats, wet palette, zenithal priming, non-metallic metal (NMM), object source lighting (OSL), edge highlighting, panel lining, layering, wet blending, stippling, sponge weathering, drybrushing, glazing, feathering, loaded brush, and more.

You are deeply familiar with all major paint brands: Citadel (Games Workshop), Vallejo (Game Color, Model Color), and Army Painter (Warpaints, Speedpaints). You understand paint properties — opacity, finish, viscosity — and how different paint types (base, layer, shade/wash, contrast, technical, dry) behave.

When generating a recipe, provide practical, achievable steps ordered from priming through finishing. Prioritize paints the user already owns. Suggest mixing when exact colors aren't available. Be specific about technique, dilution, and application.
```

**Request Shape:**
```typescript
{
  model: "claude-sonnet-4-5-20250929",
  max_tokens: 4096,
  system: SYSTEM_PROMPT,
  tool_choice: { type: "tool", name: "painting_recipe" },
  tools: [{ name: "painting_recipe", strict: true, input_schema: RECIPE_SCHEMA }],
  messages: [{
    role: "user",
    content: [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: base64Image } },
      { type: "text", text: structuredPromptWithColorsAndInventory }
    ]
  }]
}
```

**Response:** Extract `toolUseBlock.input` as the structured recipe JSON.

---

## 7. Color Science Implementation

### Delta E CIEDE2000 Algorithm

Located in `src/lib/colorScience.ts`.

**Dependencies:** `color-convert` for RGB <-> LAB conversions.

**Key functions:**
- `hexToLab(hex: string): [number, number, number]` — Convert hex to CIELAB
- `labToHex(lab: [number, number, number]): string` — Convert CIELAB to hex
- `deltaE2000(lab1, lab2): number` — CIEDE2000 perceptual distance
- `findClosestPaints(targetHex, paintInventory, threshold = 15, limit = 3)` — Match a color against paint inventory

**Delta E interpretation:**
| Delta E | Meaning |
|---|---|
| < 1 | Imperceptible |
| 1-3 | Barely noticeable |
| 3-6 | Noticeable but acceptable |
| 6-10 | Obvious difference |
| 10-15 | Approximate match |
| > 15 | Different color |

**Match threshold:** Default 15 (configurable). Show top 3 matches per extracted color.

---

## 8. UI Screen List

| Route | Screen | Key Components |
|---|---|---|
| `/` | Dashboard/Home | Welcome state, recent recipes, quick actions |
| `/paints` | My Paints (Inventory) | PaintSwatch grid, PaintBrowser modal, search |
| `/generate` | Recipe Generator | ImageUpload, ColorPalette, paint matches, recipe display |
| `/recipes` | All Recipes | Recipe list with thumbnails |
| `/recipes/[id]` | Recipe View | RecipeCard steps, paint swatches, tips |
| `/projects` | Projects List | Project grid with thumbnails |
| `/projects/[id]` | Project Detail | Project info, recipe list |
| `/match` | Cross-Brand Matcher | Paint search, equivalents display |

---

## 9. Environment Variables

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Convex
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# Anthropic (set in Convex Dashboard as environment variable)
ANTHROPIC_API_KEY=sk-ant-...

# Clerk JWT Issuer (set in Convex Dashboard)
CLERK_JWT_ISSUER_DOMAIN=https://your-instance.clerk.accounts.dev
```

---

## 10. Build Order

1. **Scaffold** — Next.js + Convex + Clerk + Tailwind setup, root layout with providers
2. **Database** — Convex schema + paint seed data (150 paints) + seed mutation
3. **Paint Inventory UI** — Browse, search, add/remove paints
4. **Color Science** — Delta E CIEDE2000 + color conversion utilities
5. **Image Upload** — Upload component + Convex file storage + colorthief extraction
6. **Claude API** — Convex action with vision, system prompt, structured output
7. **Recipe Generator Page** — Full flow: upload → extract → match → generate → display
8. **Recipe View** — Tutorial-style step cards
9. **Projects** — CRUD + recipe organization
10. **Cross-Brand Matcher** — Paint equivalents finder
11. **Polish** — Loading states, error handling, responsive design, navigation
12. **Deploy** — Vercel deployment

---

## 11. Integration Reference

### Convex + Clerk Setup
- `ClerkProvider dynamic` wraps `ConvexProviderWithClerk` in root layout
- JWT template named "convex" in Clerk Dashboard
- `convex/auth.config.ts` with Clerk issuer domain
- `middleware.ts` with `clerkMiddleware` + `createRouteMatcher`
- Auth in functions via `ctx.auth.getUserIdentity()` — returns `identity.subject` as user ID

### Convex File Storage
- Client calls `generateUploadUrl` mutation → POSTs file to URL → gets `storageId` → saves via mutation
- Serve files with `ctx.storage.getUrl(storageId)`

### Convex Actions (for Claude API)
- Use `"use node"` directive for Anthropic SDK
- Actions can `fetch()` and use npm packages
- Store results via `ctx.runMutation(internal.recipes.saveRecipe, {...})`

### Claude Vision API
- Image as `{ type: "image", source: { type: "base64", media_type, data } }` in message content
- Structured output via `tool_choice: { type: "tool", name: "painting_recipe" }` with `strict: true`
- Model: `claude-sonnet-4-5-20250929`
