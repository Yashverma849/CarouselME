import React, { useState } from "react";
import { GoogleGenAI, Type } from "@google/genai";
import { Carousel } from "@/src/lib/gemini";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Send, Sparkles } from "lucide-react";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
const TEXT_MODELS = ["gemini-2.5-pro", "gemini-2.5-flash"] as const;

interface Props {
  currentCarousel: Carousel;
  onUpdate: (carousel: Carousel) => void;
}

export const ChatInterface: React.FC<Props> = ({ currentCarousel, onUpdate }) => {
  const [messages, setMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const generateWithFallback = async (
    request: Omit<Parameters<typeof ai.models.generateContent>[0], "model">
  ) => {
    let lastError: unknown;

    for (const model of TEXT_MODELS) {
      try {
        return await ai.models.generateContent({ ...request, model });
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("Unable to update carousel with available Gemini models.");
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const response = await generateWithFallback({
        contents: [
          {
            role: "user",
            parts: [{ text: `You are a premium Instagram carousel editor. 
            Current Carousel JSON: ${JSON.stringify(currentCarousel)}
            
            User Request: ${userMessage}
            
            Instructions:
            1. Update the carousel content based on the user request.
            2. If they ask to remove a slide, remove it.
            3. If they ask to edit a slide, edit it.
            4. If they ask to add a slide, add it with a proper title, content, and imagePrompt.
            5. ALWAYS return the COMPLETE updated carousel object as JSON.
            6. Do not include any explanations outside the JSON.` }],
          },
        ],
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
                    imageUrl: { type: Type.STRING },
                  },
                  required: ["title", "content", "imagePrompt"],
                },
              },
            },
            required: ["topic", "style", "slides"],
          },
        },
      });

      const text = response.text;
      if (!text) throw new Error("No response from AI");
      
      const updatedCarousel = JSON.parse(text);
      onUpdate({ ...updatedCarousel, id: currentCarousel.id });
      setMessages((prev) => [...prev, { role: "ai", content: "I've updated the carousel content based on your request!" }]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [...prev, { role: "ai", content: "Sorry, I encountered an error while updating the content." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-2xl overflow-hidden shadow-2xl">
      <div className="p-5 border-b border-border bg-black/20 flex justify-between items-center">
        <h4 className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold">Refinement Console</h4>
        <div className="flex gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
        </div>
      </div>
      
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6">
          {messages.length === 0 && (
            <div className="text-center py-12 space-y-3">
              <Sparkles className="h-5 w-5 text-primary/40 mx-auto" />
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest leading-relaxed">
                Ask Nano Banana to refine <br /> tone or add specific slides.
              </p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-xl text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-black font-medium"
                    : "bg-zinc-900 border border-border text-zinc-300"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-zinc-900 border border-border p-3 rounded-xl">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-5 border-t border-border bg-black/20 flex gap-2">
        <Input
          placeholder="Refine content..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          className="bg-black/40 border-border focus-visible:ring-primary h-10 text-xs"
        />
        <Button onClick={handleSend} disabled={loading} size="icon" className="bg-zinc-800 hover:bg-zinc-700 h-10 w-10 shrink-0">
          <Send className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};
