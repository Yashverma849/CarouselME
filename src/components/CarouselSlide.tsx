import React from "react";
import { motion } from "motion/react";
import { CarouselSlide as SlideType } from "@/src/lib/gemini";

interface Props {
  slide: SlideType;
  index: number;
  total: number;
  id: string;
}

export const CarouselSlide: React.FC<Props> = ({ slide, index, total, id }) => {
  return (
    <div
      id={`${id}-slide-${index}`}
      className="relative w-[400px] h-[500px] bg-card text-foreground overflow-hidden flex flex-col justify-between p-10 shrink-0 shadow-2xl border border-border rounded-lg"
      style={{
        backgroundImage: slide.imageUrl ? `linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url(${slide.imageUrl})` : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Decorative Elements */}
      <div className="flex justify-between items-center opacity-40 font-serif italic text-sm">
        <span>{String(index + 1).padStart(2, '0')}</span>
        <span className="text-[10px] uppercase tracking-[0.3em] font-sans not-italic">CarouselMe</span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="z-10 space-y-4"
      >
        <h2 className="text-3xl font-serif leading-tight font-normal">
          {slide.title}
        </h2>
        <p className="text-sm opacity-70 font-light leading-relaxed">
          {slide.content}
        </p>
      </motion.div>

      <div className="flex justify-between items-center">
        <span className="text-[10px] uppercase tracking-[0.2em] text-primary font-bold">
          Finzarc Studio
        </span>
        <div className="w-8 h-[1px] bg-border" />
      </div>

      {/* Subtle texture overlay */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
    </div>
  );
};
