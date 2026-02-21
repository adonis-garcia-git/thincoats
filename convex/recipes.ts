"use node";

import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `You are an expert miniature painter and painting instructor with 20 years of experience painting Warhammer 40K, Age of Sigmar, D&D miniatures, historical minis, and display pieces.

You understand all miniature painting techniques: thin your paints, two thin coats, wet palette, zenithal priming, non-metallic metal (NMM), object source lighting (OSL), edge highlighting, panel lining, layering, wet blending, stippling, sponge weathering, drybrushing, glazing, feathering, loaded brush, and more.

You are deeply familiar with all major paint brands: Citadel (Games Workshop), Vallejo (Game Color, Model Color), and Army Painter (Warpaints, Speedpaints). You understand paint properties — opacity, finish, viscosity — and how different paint types (base, layer, shade/wash, contrast, technical, dry) behave.

When generating a recipe, provide practical, achievable steps ordered from priming through finishing. Prioritize paints the user already owns. Suggest mixing when exact colors aren't available. Be specific about technique, dilution, and application. Keep steps actionable and clear.

Always assess the overall difficulty level (beginner, intermediate, advanced, expert) based on the techniques required, and provide a realistic time estimate for the full painting process.`;

const RECIPE_TOOL: Anthropic.Tool = {
  name: "painting_recipe",
  description:
    "Generate a structured miniature painting recipe based on the reference image and available paints.",
  input_schema: {
    type: "object" as const,
    properties: {
      primer: {
        type: "string",
        description:
          "Recommended primer color and type (e.g., 'Black spray primer' or 'Grey Seer spray for contrast paints')",
      },
      steps: {
        type: "array",
        items: {
          type: "object",
          properties: {
            stepNumber: { type: "number" },
            technique: {
              type: "string",
              description:
                "Painting technique: base coat, layer, wash, dry brush, edge highlight, glaze, wet blend, stipple, contrast, etc.",
            },
            area: {
              type: "string",
              description:
                "Which area of the miniature (e.g., 'armor panels', 'cloak', 'skin', 'base')",
            },
            paints: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  brand: { type: "string" },
                  hex: { type: "string" },
                },
                required: ["name", "brand", "hex"],
              },
            },
            mixingRatio: {
              type: "string",
              description: "Mixing ratio if multiple paints (e.g., '1:1'). Omit if not mixing.",
            },
            description: {
              type: "string",
              description: "Detailed step description with application tips",
            },
            tip: {
              type: "string",
              description: "Optional pro tip for this step",
            },
          },
          required: [
            "stepNumber",
            "technique",
            "area",
            "paints",
            "description",
          ],
        },
      },
      missingPaints: {
        type: "array",
        description:
          "Paints not in the user's inventory that would significantly improve the result",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            brand: { type: "string" },
            hex: { type: "string" },
            reason: {
              type: "string",
              description: "Why this paint would help",
            },
          },
          required: ["name", "brand", "hex", "reason"],
        },
      },
      notes: {
        type: "string",
        description:
          "General tips or alternative approaches",
      },
      difficulty: {
        type: "string",
        enum: ["beginner", "intermediate", "advanced", "expert"],
        description:
          "Overall difficulty level of this recipe based on techniques used",
      },
      estimatedTime: {
        type: "string",
        description:
          "Estimated total painting time (e.g., '2-3 hours', '45 minutes')",
      },
      description: {
        type: "string",
        description:
          "A brief 1-2 sentence summary of the painting approach and style",
      },
    },
    required: ["primer", "steps", "missingPaints", "difficulty", "estimatedTime", "description"],
  },
};

export const generateRecipe = action({
  args: {
    imageBase64: v.string(),
    mediaType: v.string(),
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
    userInventory: v.array(
      v.object({
        name: v.string(),
        brand: v.string(),
        hex: v.string(),
        type: v.string(),
        range: v.string(),
      })
    ),
    title: v.optional(v.string()),
    projectId: v.optional(v.id("projects")),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args): Promise<{ recipeId: string; recipe: Record<string, unknown> }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    // Build the text prompt with color data and inventory
    const colorInfo = args.extractedColors
      .map((c, i) => {
        const matchInfo = args.matchedPaints[i];
        const matchStr = matchInfo?.matches?.length
          ? matchInfo.matches
              .map(
                (m) =>
                  `  - ${m.paintName} (${m.paintBrand}) ${m.paintHex} [Delta E: ${m.deltaE}]`
              )
              .join("\n")
          : "  (no close matches in inventory)";
        return `Color ${i + 1}: ${c.hex} (RGB: ${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b})\nClosest owned paints:\n${matchStr}`;
      })
      .join("\n\n");

    const inventoryStr = args.userInventory
      .map((p) => `- ${p.name} (${p.brand} ${p.range}) ${p.hex} [${p.type}]`)
      .join("\n");

    const userMessage = `I want to paint a miniature to match this reference image. Please analyze the image and generate a step-by-step painting recipe using paints I own.

## Extracted Dominant Colors from the Image:
${colorInfo}

## My Full Paint Inventory:
${inventoryStr}

Please create a detailed painting recipe that:
1. Uses primarily paints from my inventory
2. Matches the colors and style in the reference image as closely as possible
3. Orders steps logically (primer → base coats → mid tones → washes → highlights → details)
4. Suggests paint mixing where exact colors aren't available
5. Notes any important paints I'm missing that would significantly improve the result`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tool_choice: { type: "tool", name: "painting_recipe" },
      tools: [RECIPE_TOOL],
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: args.mediaType as
                  | "image/jpeg"
                  | "image/png"
                  | "image/gif"
                  | "image/webp",
                data: args.imageBase64,
              },
            },
            {
              type: "text",
              text: userMessage,
            },
          ],
        },
      ],
    });

    // Extract recipe from tool use response
    const toolBlock = response.content.find((b) => b.type === "tool_use");
    if (!toolBlock || toolBlock.type !== "tool_use") {
      throw new Error("Failed to generate recipe — no structured response from AI");
    }

    const recipe = toolBlock.input as {
      primer: string;
      steps: Array<{
        stepNumber: number;
        technique: string;
        area: string;
        paints: Array<{ name: string; brand: string; hex: string }>;
        mixingRatio?: string;
        description: string;
        tip?: string;
      }>;
      missingPaints: Array<{
        name: string;
        brand: string;
        hex: string;
        reason: string;
      }>;
      notes?: string;
      difficulty?: "beginner" | "intermediate" | "advanced" | "expert";
      estimatedTime?: string;
      description?: string;
    };

    // Save the recipe via internal mutation in recipeQueries
    const recipeId = await ctx.runMutation(internal.recipeQueries.saveRecipe, {
      userId: identity.subject,
      title: args.title || "Untitled Recipe",
      imageStorageId: args.imageStorageId,
      extractedColors: args.extractedColors,
      matchedPaints: args.matchedPaints,
      recipe,
      projectId: args.projectId,
    });

    return { recipeId, recipe };
  },
});

