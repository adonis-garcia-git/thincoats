# Claude Code Opus 4.6 — Initial Build Prompt for `thincoats`

---

## START OF PROMPT

You are building **thincoats** — an AI-powered miniature painting assistant for Warhammer, tabletop, and hobby miniature painters. This is a hackathon project being built by a 2-person team. Your job is to build the full working application.

---

## Why This Exists

Miniature painters (Warhammer 40K, Age of Sigmar, D&D, historical minis, etc.) currently use 3-4 separate apps plus spreadsheets to manage their hobby. There are apps for paint inventory (paintRack), apps for color matching (Miniature Painter Pro), apps for recipe tracking (PaintMyMinis), and the official Citadel Colour app — but **none of them use AI, and none of them combine all these functions into one tool.**

The core pain point: a painter sees an amazing paint scheme online (Reddit, Instagram, box art) and wants to replicate it — but they don't know which paints to use, especially from the paints they already own. Currently they post on Reddit asking "what paints did you use?" and wait hours for a reply. thincoats solves this instantly.

**thincoats lets you upload a reference image and instantly generates a step-by-step painting recipe using paints you actually own.**

---

## Tech Stack

- **Framework:** Next.js 14+ (App Router) with TypeScript
- **Backend/Database:** Convex (convex.dev) — real-time database, server functions (actions + mutations + queries), file storage
- **Auth:** Clerk (clerk.com) — integrate with Convex using the official Convex + Clerk integration
- **AI Model:** Claude Sonnet 4.5 via Anthropic API (multimodal — needs vision capability for analyzing reference images)
- **Color Extraction:** `colorthief` npm package (client-side, extracts dominant colors from images)
- **Color Science:** `color-convert` npm package (RGB ↔ LAB ↔ HEX conversions) + custom Delta E CIEDE2000 implementation for perceptual color matching
- **Styling:** Tailwind CSS (dark theme default)
- **Deployment:** Vercel

---

## Features (in build priority order)

### Feature 1: Paint Database & User Inventory (build first — foundation)

Seed a Convex table with a curated paint database. Start with the 3 most popular miniature paint brands:

- **Citadel** (Games Workshop): ~340 paints across ranges: Base, Layer, Shade, Contrast, Technical, Dry, Air, Spray. These are THE dominant brand in Warhammer painting.
- **Vallejo:** ~400 paints across Game Color, Model Color, and Game Air ranges. The main alternative brand.
- **Army Painter:** ~300 paints across Warpaints and Speedpaints ranges. Popular budget option.

Each paint record needs:
```typescript
{
  brand: string,        // "Citadel", "Vallejo", "Army Painter"
  range: string,        // "Base", "Layer", "Shade", "Game Color", etc.
  name: string,         // "Mephiston Red", "Dead White"
  hex: string,          // "#960C09" — the approximate color
  type: string,         // "base", "layer", "shade", "contrast", "technical", "dry", "metallic", "spray"
  finish: string,       // "matte", "satin", "gloss", "metallic"
  opacity: string,      // "opaque", "semi-opaque", "transparent"
  discontinued: boolean
}
```

**For the hackathon, generate realistic paint data** for at least 100-150 paints across these 3 brands with accurate hex values. You can source the most popular/well-known paints from each brand. The hex values should be reasonably accurate representations of each paint color. Include a mix of types (bases, layers, shades, metallics, contrast paints).

**User Inventory:** Users can browse the paint database and tap to add paints to their personal inventory. Provide:
- Search by name (autocomplete)
- Browse by brand → range → individual paints
- Bulk add by common starter sets (e.g., "Citadel Base Paint Set" adds ~10 paints at once)
- Remove paints from inventory

### Feature 2: AI Recipe Generator (the "magic moment" — core feature)

This is the hero feature. The flow:

1. User uploads a reference image (photo of a painted mini, box art screenshot, concept art, movie screenshot, anything with colors they want to replicate)
2. **Client-side:** `colorthief` extracts 6-8 dominant colors from the image as RGB values
3. **Client-side:** Each extracted color is converted to LAB color space, then matched against the user's owned paint inventory using Delta E CIEDE2000. Return the top 3 closest paints for each extracted color.
4. **Server-side (Convex action):** Send the image (as base64) + extracted color matches + user's full paint inventory to Claude Sonnet 4.5 API with a carefully crafted prompt
5. **Claude analyzes the image visually** and generates a structured painting recipe:
   - Recommended primer color
   - Step-by-step instructions (ordered)
   - For each step: which paint(s) to use, the painting technique (base coat, layering, wash, dry brush, edge highlight, glaze, wet blend, stipple), which area of the miniature, and any mixing ratios
   - Missing paints that would significantly improve the result
   - Tips and notes
6. Recipe is saved to Convex, linked to the user and optionally to a project

**Delta E CIEDE2000 Implementation:** Implement this algorithm in TypeScript. It calculates the perceptual distance between two colors in LAB space. A Delta E of <1 is imperceptible, <3 is barely noticeable, <6 is noticeable but acceptable, >10 is a different color. Match threshold should be configurable but default to showing matches with Delta E < 15.

**Claude API prompt structure:**
The system prompt should establish Claude as an expert miniature painter with 20 years of experience. It should understand painting terminology (thin your paints, two thin coats, wet palette, zenithal priming, non-metallic metal / NMM, object source lighting / OSL, edge highlighting, panel lining, etc.). The user message should include the image and structured text with the extracted colors, matched paints, and full inventory. Ask Claude to return a JSON response with the recipe structure.

### Feature 3: Cross-Brand Paint Matching

A utility feature: select any paint from the database and see its closest equivalents in other brands. Uses Delta E CIEDE2000 matching. Display the top 3-5 matches from each other brand with color swatches and distance indicators (exact match, close match, approximate match).

### Feature 4: Project Organization

Users can create projects (e.g., "Ultramarines Army", "D&D Party", "Kill Team Warband") and save recipes to them. Each project has:
- Name and optional description/photo
- A list of miniatures/recipes within it
- The ability to pull up any recipe from the project for consistency when painting model #47 to match model #1

### Feature 5: Recipe Sharing (stretch goal)

Generate a shareable link or image card for a recipe that can be posted to Reddit, Discord, etc.

---

## UI/UX Design Requirements

### Overall Aesthetic
- **Dark theme by default** (miniature painters work in studio environments, dark UI reduces eye strain and makes color swatches pop)
- Clean, premium feel — this is a tool for serious hobbyists, not a toy
- Color swatches must be prominent and accurate — these users care deeply about color
- Paint type indicators should be visually distinct (base, wash, contrast, metallic, etc.)
- The app should feel fast and responsive

### Color Palette
- Dark background: near-black with slight warmth (not pure #000)
- Accent color: a rich amber/gold (#D4A843 range) — evokes the hobby/craft aesthetic
- Secondary accent: cool slate blue for interactive elements
- Paint swatches rendered as actual color circles/rectangles with the paint's hex value
- Use subtle gradients and shadows for depth, not flat design

### Typography
- Use a distinctive display font for headings (something with character — not Inter or Roboto)
- Clean readable body font for recipe steps and descriptions
- Monospace for any technical data (hex values, ratios)

### Key Screens

1. **Dashboard/Home**
   - Welcome state for new users guiding them to add paints first
   - For returning users: recent recipes, active projects, quick actions
   - "Generate Recipe" call-to-action prominently placed

2. **My Paints (Inventory)**
   - Grid of color swatches for owned paints, grouped by brand
   - Filter/search bar at top
   - Each paint swatch shows: color circle + name + brand badge + type tag
   - Tap to see details, long-press or swipe to remove
   - Add paint: search modal with autocomplete + brand browser

3. **Recipe Generator**
   - Large drop zone / camera button for image upload
   - After upload: show the reference image with extracted color palette below it
   - Below that: the matched paints from the user's inventory (with Delta E distance indicators)
   - "Generate Recipe" button
   - Loading state while Claude processes (use a painting-themed loading animation or message like "Thinning the paints..." / "Preparing the palette...")
   - Recipe display: numbered step cards, each showing the paint swatch(es), technique name, area description, and tips
   - Save to project button

4. **Recipe View**
   - Clean, tutorial-style layout
   - Each step is a card with: step number, technique badge, paint swatches with names, description text, optional tips
   - Missing paints section at the bottom with "add to wishlist" option

5. **Projects**
   - Grid/list of projects with thumbnail images
   - Tap into a project to see all recipes within it

6. **Paint Lookup / Cross-Brand Matcher**
   - Search for any paint → see cross-brand equivalents with color swatches and match quality indicators

### Responsive Design
- Must work well on mobile browsers (many painters will use this at their painting desk on a phone)
- Image upload should use `<input type="file" accept="image/*" capture="environment">` to open native camera on mobile
- Touch-friendly tap targets (44px minimum)

---

## Project Structure

```
thincoats/
├── convex/
│   ├── schema.ts              # Database schema
│   ├── paints.ts              # Paint database queries and mutations
│   ├── inventory.ts           # User inventory management
│   ├── recipes.ts             # Recipe CRUD + AI generation action
│   ├── projects.ts            # Project management
│   ├── seed.ts                # Database seed script for paint data
│   └── http.ts                # HTTP routes if needed
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout with Clerk + Convex providers
│   │   ├── page.tsx           # Landing/dashboard
│   │   ├── paints/
│   │   │   └── page.tsx       # Paint inventory management
│   │   ├── generate/
│   │   │   └── page.tsx       # Recipe generator (hero feature)
│   │   ├── recipes/
│   │   │   ├── page.tsx       # All recipes list
│   │   │   └── [id]/
│   │   │       └── page.tsx   # Individual recipe view
│   │   ├── projects/
│   │   │   ├── page.tsx       # Projects list
│   │   │   └── [id]/
│   │   │       └── page.tsx   # Individual project view
│   │   └── match/
│   │       └── page.tsx       # Cross-brand paint matcher
│   ├── components/
│   │   ├── ui/                # Reusable UI components
│   │   ├── PaintSwatch.tsx    # Color swatch component
│   │   ├── RecipeCard.tsx     # Recipe step card
│   │   ├── PaintBrowser.tsx   # Browse/search/add paints
│   │   ├── ImageUpload.tsx    # Image upload with camera support
│   │   ├── ColorPalette.tsx   # Extracted color palette display
│   │   └── Navigation.tsx     # App navigation
│   ├── lib/
│   │   ├── colorScience.ts   # Delta E CIEDE2000 + color conversions
│   │   ├── colorExtraction.ts # ColorThief wrapper
│   │   └── constants.ts       # App constants
│   └── data/
│       └── paints.json        # Seed data for paint database
├── public/
├── tailwind.config.ts
├── next.config.js
├── convex.json
├── package.json
└── PROJECTPLAN.md             # ← CREATE THIS (see below)
```

---

## First Task: Create PROJECTPLAN.md

Before writing any code, create a `PROJECTPLAN.md` file in the project root that contains:

1. **Project Overview** — one paragraph on what thincoats is
2. **Tech Stack** — list of all technologies
3. **Feature Checklist** — every feature broken into subtasks with checkboxes `[ ]` that can be checked off `[x]` across sessions
4. **Database Schema** — the full Convex schema
5. **API Endpoints** — every Convex query, mutation, and action
6. **AI Integration Details** — the Claude API prompt template, expected request/response shapes
7. **Color Science Implementation** — Delta E CIEDE2000 algorithm notes
8. **UI Screen List** — every screen with its route and key components
9. **Environment Variables Needed** — list of all env vars (Clerk keys, Convex URL, Anthropic API key)
10. **Build Order** — the exact sequence of implementation steps
11. **Current Status** — a section at the top that gets updated each session with what's done and what's next

The build order in the project plan should be:
1. Scaffold Next.js + Convex + Clerk + Tailwind
2. Set up Convex schema and seed paint database
3. Build paint inventory UI (browse, search, add, remove)
4. Implement Delta E CIEDE2000 color matching in TypeScript
5. Build image upload + color extraction (client-side)
6. Build the Claude API integration (Convex action)
7. Build the recipe generator page (the full flow)
8. Build recipe view page
9. Build projects feature
10. Build cross-brand matcher
11. Polish UI, add loading states, error handling
12. Deploy to Vercel

---

## Environment Variables

The app will need these environment variables:
```
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Convex
NEXT_PUBLIC_CONVEX_URL=

# Anthropic (for Claude API — used in Convex actions)
ANTHROPIC_API_KEY=
```

---

## Important Implementation Notes

- **Convex actions** (not mutations) must be used for the Claude API call since it's a third-party HTTP request
- **File storage:** Use Convex's built-in file storage for uploaded reference images. Generate upload URLs on the client, upload directly to Convex storage, then pass the storage ID to the recipe generation action.
- **The paint database seed** should run as a Convex mutation that checks if data already exists before inserting (idempotent)
- **Color extraction** happens client-side in the browser before any server call — this keeps it fast and avoids sending the full image to your server just for color extraction
- **The Claude API call** should happen in a Convex action. Send the base64 image + structured text prompt. Parse the JSON response and store the recipe.
- **Loading states** are critical for the recipe generation step — it will take 5-15 seconds. Use engaging loading messages related to painting ("Priming the canvas...", "Applying base coats...", "Adding highlights...", "Varnishing the finish...")
- **Error handling:** Handle cases where Claude's response isn't valid JSON (retry or fall back to displaying raw text), where the user has no paints in their inventory (prompt them to add paints first), and where image upload fails

Now, begin building. Start with the PROJECTPLAN.md, then scaffold the project, then build features in the specified order.

## END OF PROMPT
