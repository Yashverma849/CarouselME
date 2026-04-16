import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
const TEXT_MODELS = ["gemini-2.5-pro", "gemini-2.5-flash"] as const;
const IMAGE_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-3.1-flash-image-preview",
  "gemini-2.0-flash-preview-image-generation",
] as const;
const MAX_RETRIES_PER_MODEL = 3;
const BASE_RETRY_DELAY_MS = 1200;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error: unknown) => {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes('"status":"UNAVAILABLE"') ||
    error.message.includes('"code":503') ||
    error.message.includes("503") ||
    error.message.includes('"code":429')
  );
};

const generateWithFallback = async (
  request: Omit<Parameters<typeof ai.models.generateContent>[0], "model">
) => {
  let lastError: unknown;

  for (const model of TEXT_MODELS) {
    for (let attempt = 1; attempt <= MAX_RETRIES_PER_MODEL; attempt++) {
      try {
        return await ai.models.generateContent({ ...request, model });
      } catch (error) {
        lastError = error;

        const isNotFound =
          error instanceof Error &&
          (error.message.includes('"status":"NOT_FOUND"') || error.message.includes('"code":404'));

        if (isNotFound || !isRetryableError(error) || attempt === MAX_RETRIES_PER_MODEL) {
          break;
        }

        const jitterMs = Math.floor(Math.random() * 400);
        const delayMs = BASE_RETRY_DELAY_MS * attempt + jitterMs;
        await sleep(delayMs);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to generate content with available Gemini models.");
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const buildLocalCarouselFallback = (prompt: string): Carousel => {
  const topic = prompt.trim() || "Instagram Strategy";
  const slides: CarouselSlide[] = [
    {
      title: `${topic}: Why It Matters`,
      content: "Define the problem and the outcome your audience wants in one clear sentence.",
      imagePrompt: "Editorial gradient background, minimal and premium, dark theme.",
    },
    {
      title: "Common Mistake",
      content: "Show the #1 mistake creators make and explain why it slows growth.",
      imagePrompt: "Abstract geometric texture, modern, high contrast, no text.",
    },
    {
      title: "3-Step Framework",
      content: "Step 1: Clarify goal. Step 2: Simplify message. Step 3: Publish consistently.",
      imagePrompt: "Structured minimalist layout background with subtle shapes.",
    },
    {
      title: "Real-World Example",
      content: "Use one concise before/after case to make the framework practical.",
      imagePrompt: "Professional studio lighting aesthetic, premium neutral palette.",
    },
    {
      title: "Action Plan",
      content: "Give a same-day implementation checklist your audience can execute in 15 minutes.",
      imagePrompt: "Clean productivity desk scene, modern and aesthetic.",
    },
    {
      title: "CTA",
      content: "Invite the audience to comment their biggest blocker for a personalized follow-up.",
      imagePrompt: "Bold premium backdrop with depth, no text overlay.",
    },
  ];

  return {
    id: `local-${slugify(topic)}-${Date.now()}`,
    topic,
    style: "premium-minimal",
    slides,
  };
};

const buildLocalCalendarFallback = (prompt: string): CalendarEntry[] => {
  const topic = prompt.trim() || "Instagram";
  const today = new Date();
  const contentTypes: CalendarEntry["type"][] = ["carousel", "reel", "post", "carousel", "post", "reel", "carousel"];

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    return {
      date: date.toISOString(),
      topic: `${topic} - Day ${index + 1}`,
      type: contentTypes[index],
      description: `Audience-first ${contentTypes[index]} focused on a single insight and one clear call to action.`,
    };
  });
};

export interface CarouselSlide {
  title: string;
  content: string;
  imagePrompt?: string;
  imageUrl?: string;
}

export interface Carousel {
  id: string;
  topic: string;
  slides: CarouselSlide[];
  style: string;
}

export interface CalendarEntry {
  date: string;
  topic: string;
  type: "carousel" | "post" | "reel";
  description: string;
}

export const generateCarouselContent = async (prompt: string): Promise<Carousel> => {
  try {
    const response = await generateWithFallback({
      contents: `Generate a high-quality Instagram carousel content for the following topic: "${prompt}". 
      The carousel should have 5-8 slides. 
      Each slide should have a punchy title and concise body text.
      Also provide a descriptive image prompt for each slide that can be used to generate a background image.
      Return the result as JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            style: { type: Type.STRING },
            slides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
                required: ["title", "content", "imagePrompt"],
              },
            },
          },
          required: ["topic", "style", "slides"],
        },
      },
    });

    const data = JSON.parse(response.text);
    return {
      ...data,
      id: Math.random().toString(36).substring(7),
    };
  } catch (error) {
    console.error("Gemini unavailable for carousel generation, using local fallback.", error);
    return buildLocalCarouselFallback(prompt);
  }
};

export const generateCalendar = async (prompt: string): Promise<CalendarEntry[]> => {
  try {
    const response = await generateWithFallback({
      contents: `Generate a 7-day Instagram content calendar based on the niche: "${prompt}".
      Include a mix of carousels, posts, and reels.
      Return the result as JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING, description: "ISO date string" },
              topic: { type: Type.STRING },
              type: { type: Type.STRING, enum: ["carousel", "post", "reel"] },
              description: { type: Type.STRING },
            },
            required: ["date", "topic", "type", "description"],
          },
        },
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini unavailable for calendar generation, using local fallback.", error);
    return buildLocalCalendarFallback(prompt);
  }
};

export const generateSlideImage = async (imagePrompt: string): Promise<string> => {
  let lastError: unknown;

  for (const model of IMAGE_MODELS) {
    for (let attempt = 1; attempt <= MAX_RETRIES_PER_MODEL; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: `Create a premium Instagram carousel background image related to this slide topic: "${imagePrompt}".
          Requirements:
          - Subject and mood must directly match the topic.
          - Professional, editorial, premium visual style.
          - 1:1 composition with clear center focus and soft depth.
          - No text, no letters, no logos, no watermark.`,
          config: {
            responseModalities: ["IMAGE"],
            imageConfig: {
              aspectRatio: "1:1",
            },
          },
        });

        const parts = response.candidates?.flatMap((candidate) => candidate.content?.parts || []) || [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            const mimeType = part.inlineData.mimeType || "image/png";
            return `data:${mimeType};base64,${part.inlineData.data}`;
          }
        }

        throw new Error("No image data returned by Gemini image model.");
      } catch (error) {
        lastError = error;

        const isNotFound =
          error instanceof Error &&
          (error.message.includes('"status":"NOT_FOUND"') || error.message.includes('"code":404'));

        if (isNotFound || !isRetryableError(error) || attempt === MAX_RETRIES_PER_MODEL) {
          break;
        }

        const jitterMs = Math.floor(Math.random() * 400);
        const delayMs = BASE_RETRY_DELAY_MS * attempt + jitterMs;
        await sleep(delayMs);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to generate topic-related background image right now.");
};
