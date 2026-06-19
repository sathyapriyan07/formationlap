import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, ChevronLeft, Calendar, Play, Users } from "lucide-react";
import { HeroBanner } from "../types";

interface HeroSectionProps {
  banners: HeroBanner[];
}

export default function HeroSection({ banners }: HeroSectionProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [banners]);

  if (!banners || banners.length === 0) {
    return (
      <div className="w-full h-[60vh] bg-gradient-to-r from-dark-900 to-dark-950 flex flex-col items-center justify-center border-b border-white/5">
        <div className="text-center max-w-lg px-4">
          <h1 className="font-display font-light text-3xl tracking-wide text-white/50 mb-2">CINEMATIC RACING</h1>
          <p className="text-gray-500 text-sm">No promotional banners are currently flagged as active in databases.</p>
        </div>
      </div>
    );
  }

  const current = banners[index];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % banners.length);
  };

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  return (
    <div className="relative w-full h-[75vh] md:h-[85vh] overflow-hidden bg-[#050505] flex items-end">
      {/* Background Image Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
          className="absolute inset-0 w-full h-full"
        >
          <img
            src={current.imageUrl}
            alt={current.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center brightness-[0.35] contrast-[1.1]"
          />
          {/* Gradients Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/45 to-transparent z-10" />
          <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-t from-[#050505] via-[#050505]/65 to-transparent z-10" />
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#050505] to-transparent z-10" />
          {/* Subtle Backlight Blur */}
          <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[250px] bg-red-600/10 blur-[90px] rounded-[100%] rotate-[-5deg] pointer-events-none z-10"></div>
        </motion.div>
      </AnimatePresence>

      {/* Hero Core Copy Content */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-10 pb-16 md:pb-28">
        <div className="max-w-2xl">
          {/* Tag */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center space-x-3 mb-4"
          >
            <span className="px-2 py-0.5 bg-f1 text-[10px] font-bold rounded-sm tracking-widest uppercase">
              Spotlight
            </span>
            <span className="text-xs font-semibold tracking-[0.2em] text-white/50 uppercase">
              FORMULA 1 LIVE DATA PLATFORM
            </span>
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-[0.9] text-white uppercase text-left"
          >
            {current.title}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-gray-300 text-sm sm:text-base font-light tracking-wide leading-relaxed mb-8 max-w-xl text-left"
          >
            {current.subtitle}
          </motion.p>

          {/* Button Link CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-wrap items-center gap-4 text-left"
          >
            <Link
              to={current.linkUrl}
              className="px-8 py-3 bg-white text-black text-sm font-bold rounded-md hover:bg-gray-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center shadow-lg"
            >
              <Play className="w-4 h-4 mr-2 fill-current" />
              <span>Explore Profile</span>
            </Link>

            <Link
              to="/races"
              className="px-8 py-3 bg-white/10 backdrop-blur-md border border-white/10 text-white text-sm font-bold rounded-md hover:bg-white/20 transition-all flex items-center"
            >
              <span>Race Calendar</span>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Manual Sliding Controls */}
      {banners.length > 1 && (
        <div className="absolute right-4 sm:right-8 bottom-12 md:bottom-24 z-30 flex items-center space-x-3">
          <button
            onClick={handlePrev}
            className="p-2 border border-white/10 rounded-full bg-black/40 hover:bg-f1 text-white hover:border-transparent transition-all hover:scale-105"
            aria-label="Previous Spotlight"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex space-x-1.5 justify-center">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setIndex(idx)}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx === index ? "w-6 bg-f1" : "w-1.5 bg-white/30"
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
          <button
            onClick={handleNext}
            className="p-2 border border-white/10 rounded-full bg-black/40 hover:bg-f1 text-white hover:border-transparent transition-all hover:scale-105"
            aria-label="Next Spotlight"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
