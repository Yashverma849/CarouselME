/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  generateCarouselContent, 
  generateCalendar, 
  Carousel as CarouselType, 
  CalendarEntry 
} from "./lib/gemini";
import { CarouselPreview } from "./components/CarouselPreview";
import { ContentCalendar } from "./components/ContentCalendar";
import { ChatInterface } from "./components/ChatInterface";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { 
  Sparkles, 
  Calendar as CalendarIcon, 
  Layout, 
  Loader2, 
  ArrowRight,
  Info,
  Plus
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [carousel, setCarousel] = useState<CarouselType | null>(null);
  const [calendar, setCalendar] = useState<CalendarEntry[] | null>(null);
  const [activeTab, setActiveTab] = useState("carousel");

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a topic or niche");
      return;
    }

    setLoading(true);
    try {
      const carouselData = await generateCarouselContent(prompt);
      setCarousel(carouselData);
      
      try {
        const calendarData = await generateCalendar(prompt);
        setCalendar(calendarData);
      } catch (calendarError) {
        console.error(calendarError);
        setCalendar(null);
        toast.error("Carousel generated, but calendar is temporarily unavailable.");
      }

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#E1B530", "#ffffff"]
      });
      toast.success("Content generated successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Gemini is busy right now. Please try again in a few seconds.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground font-sans selection:bg-primary/30 overflow-hidden">
      <Toaster position="top-center" theme="dark" />
      
      {/* Sidebar */}
      <aside className="w-[260px] border-r border-border flex flex-col p-8 shrink-0 bg-black/20">
        <div className="flex justify-between items-center mb-12">
          <div className="font-serif italic text-xl tracking-tighter leading-tight">
            CarouselMe <br />
            <span className="text-[10px] not-italic uppercase tracking-[0.3em] text-muted-foreground">by Finzarc</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="rounded-full hover:bg-white/5"
            onClick={() => {
              setCarousel(null);
              setCalendar(null);
              setPrompt("");
            }}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
        
        <div className="space-y-10">
          <div className="space-y-4">
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold">Studio</span>
            <nav className="space-y-1">
              <div 
                onClick={() => setActiveTab("carousel")}
                className={`flex items-center gap-3 py-2 text-sm cursor-pointer transition-colors ${activeTab === "carousel" ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Layout className="h-4 w-4" />
                Carousel Builder
              </div>
              <div 
                onClick={() => setActiveTab("calendar")}
                className={`flex items-center gap-3 py-2 text-sm cursor-pointer transition-colors ${activeTab === "calendar" ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
              >
                <CalendarIcon className="h-4 w-4" />
                Content Calendar
              </div>
              <div className="flex items-center gap-3 py-2 text-sm text-muted-foreground cursor-not-allowed opacity-50">
                <Sparkles className="h-4 w-4" />
                Brand Assets
              </div>
            </nav>
          </div>

          <div className="space-y-4">
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold">Archive</span>
            <nav className="space-y-1">
              <div className="py-2 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors">Published</div>
              <div className="py-2 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors flex justify-between">
                Drafts
                <span className="opacity-50">12</span>
              </div>
              <div className="py-2 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors">Analytics</div>
            </nav>
          </div>
        </div>

        <div className="mt-auto bg-card p-4 rounded-xl border border-border">
          <div className="flex justify-between items-center text-[10px] uppercase tracking-wider mb-3">
            <span>Schedule</span>
            <span className="text-primary">Oct</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {[1,0,1,0,0,1,0,0,1,0,0,1,0,0].map((filled, i) => (
              <div key={i} className={`aspect-square rounded-sm ${filled ? "bg-primary" : "bg-zinc-800"}`} />
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-12 relative overflow-hidden">
        {/* Header */}
        <header className="flex justify-between items-start mb-10 shrink-0">
          <div className="space-y-1">
            <h1 className="font-serif text-4xl font-normal tracking-tight">
              {carousel ? carousel.topic : "New Project"}
            </h1>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">
              {carousel ? `Status: Draft • ${carousel.slides.length} Slides • Aspect 1:1` : "Ready to generate premium content"}
            </p>
          </div>
          
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-full px-6 border-border hover:bg-white/5 uppercase text-[10px] tracking-widest font-bold">
              Preview
            </Button>
            <Button className="rounded-full px-6 bg-primary hover:bg-primary/90 text-black uppercase text-[10px] tracking-widest font-bold">
              Export PNGs
            </Button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {!carousel ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-8"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                  <Sparkles className="text-primary h-8 w-8" />
                </div>
                <h2 className="text-5xl font-serif leading-tight">
                  Design your next <br />
                  <span className="italic">viral masterpiece.</span>
                </h2>
                <p className="text-muted-foreground font-light leading-relaxed">
                  Enter a topic below to generate a high-end Instagram carousel and a strategic content calendar using Gemini AI.
                </p>
                
                <div className="w-full relative group">
                  <div className="absolute -inset-1 bg-primary/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-1000"></div>
                  <div className="relative flex gap-2 p-2 bg-card rounded-2xl border border-border shadow-2xl">
                    <Input
                      placeholder="Topic (e.g. 'The Stoic Developer')"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      className="flex-1 bg-transparent border-none focus-visible:ring-0 text-lg h-14 px-4"
                    />
                    <Button 
                      onClick={handleGenerate} 
                      disabled={loading}
                      className="h-14 px-8 bg-primary hover:bg-primary/90 text-black rounded-xl font-bold"
                    >
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Generate"}
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col"
              >
                {activeTab === "carousel" ? (
                  <div className="flex-1 flex flex-col lg:flex-row gap-12 overflow-hidden">
                    <div className="flex-1 overflow-hidden flex flex-col">
                      <CarouselPreview 
                        carousel={carousel} 
                        onUpdate={setCarousel} 
                      />
                    </div>
                    <div className="w-[320px] shrink-0">
                      <ChatInterface 
                        currentCarousel={carousel} 
                        onUpdate={setCarousel} 
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto pr-4">
                    {calendar && <ContentCalendar entries={calendar} />}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Info */}
        <div className="mt-8 flex justify-between items-center text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          <div className="flex gap-6">
            <span className="hover:text-foreground cursor-pointer transition-colors">Privacy</span>
            <span className="hover:text-foreground cursor-pointer transition-colors">Terms</span>
          </div>
          <div>
          </div>
        </div>
      </main>
    </div>
  );
}
