import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, ChevronLeft, Clock, Calendar } from "lucide-react";
import { HeroBanner, Race } from "../types";

interface CountdownValue {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calcCountdown(targetDate: string): CountdownValue {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  return { days, hours, minutes, seconds };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  const [prevValue, setPrevValue] = useState(value);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    if (value !== prevValue) {
      setPrevValue(value);
      setAnimKey((k) => k + 1);
    }
  }, [value, prevValue]);

  return (
    <div className="flex flex-col items-center min-w-[52px]">
      <motion.div
        key={animKey}
        initial={{ scaleY: 0.85, opacity: 0.7 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="text-3xl md:text-4xl font-black text-white tabular-nums"
        style={{ fontFamily: "var(--font-display)", lineHeight: 1 }}
      >
        {String(value).padStart(2, "0")}
      </motion.div>
      <span
        className="text-[9px] uppercase tracking-widest mt-1 font-bold"
        style={{ color: "#E8002D", fontFamily: "var(--font-display)" }}
      >
        {label}
      </span>
    </div>
  );
}

interface HeroSectionProps {
  banners: HeroBanner[];
  nextRace?: Race | null;
}

export default function HeroSection({ banners, nextRace }: HeroSectionProps) {
  const [index, setIndex] = useState(0);
  const [countdown, setCountdown] = useState<CountdownValue>({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [banners]);

  useEffect(() => {
    if (!nextRace) return;
    const target = nextRace.date + "T" + nextRace.time;
    setCountdown(calcCountdown(target));
    const interval = setInterval(() => {
      setCountdown(calcCountdown(target));
    }, 1000);
    return () => clearInterval(interval);
  }, [nextRace]);

  if (!banners || banners.length === 0) {
    return (
      <div
        className="w-full flex flex-col items-center justify-center"
        style={{ minHeight: "60vh", backgroundColor: "#000000", borderBottom: "1px solid #38383F" }}
      >
        <div className="text-center max-w-lg px-4">
          <p className="f1-eyebrow mb-3">Formula 1</p>
          <h1
            className="text-4xl md:text-6xl font-black uppercase text-white tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            FOneGrid
          </h1>
          <p className="mt-4 text-sm" style={{ color: "#67676D" }}>
            The complete Formula 1 database. No promotional banners are currently active.
          </p>
        </div>
      </div>
    );
  }

  const current = banners[index];
  const handleNext = () => setIndex((prev) => (prev + 1) % banners.length);
  const handlePrev = () => setIndex((prev) => (prev - 1 + banners.length) % banners.length);

  return (
    <div
      className="relative w-full overflow-hidden flex items-end"
      style={{ minHeight: "80vh", backgroundColor: "#000000" }}
    >
      {/* Background image */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0"
        >
          <img
            src={current.imageUrl}
            alt={current.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
            style={{ filter: "brightness(0.3) contrast(1.1)" }}
          />
          {/* Gradients */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, rgba(0,0,0,0.92) 30%, rgba(0,0,0,0.4) 70%, transparent)",
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0"
            style={{
              height: "60%",
              background: "linear-gradient(to top, rgba(0,0,0,0.95), transparent)",
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Hero content */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 md:pb-20">
        <div className="max-w-2xl">
          {/* Eyebrow */}
          <motion.p
            key={current.id + "-eyebrow"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.2 }}
            className="f1-eyebrow mb-4"
          >
            Formula 1 · Live Data Platform
          </motion.p>

          {/* Main headline */}
          <motion.h1
            key={current.id + "-title"}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.2 }}
            className="text-4xl sm:text-5xl md:text-7xl font-black uppercase text-white leading-none tracking-tight mb-6"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {current.title}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            key={current.id + "-sub"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.2 }}
            className="text-sm leading-relaxed mb-8"
            style={{ color: "#C4C4C4", maxWidth: "520px" }}
          >
            {current.subtitle}
          </motion.p>

          {/* CTAs */}
          <motion.div
            key={current.id + "-cta"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.2 }}
            className="flex flex-wrap items-center gap-3"
          >
            <Link to={current.linkUrl} className="btn-f1 flex items-center gap-2">
              <span>Explore</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link to="/races" className="btn-f1-secondary flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>Race Calendar</span>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Countdown widget */}
      {nextRace && (
        <div
          className="absolute right-4 md:right-8 bottom-14 md:bottom-20 z-30 p-4 border"
          style={{ backgroundColor: "rgba(0,0,0,0.85)", borderColor: "#38383F", borderRadius: 0 }}
        >
          <div
            className="flex items-center gap-1.5 mb-3"
            style={{ color: "#E8002D", fontFamily: "var(--font-display)" }}
          >
            <Clock className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Next Race</span>
          </div>
          <p
            className="text-[11px] font-bold uppercase tracking-wide text-white mb-3"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {nextRace.name}
          </p>
          <div className="flex items-end gap-1">
            <CountdownUnit value={countdown.days} label="Days" />
            <span className="text-2xl font-black text-white mb-5 opacity-40">:</span>
            <CountdownUnit value={countdown.hours} label="Hrs" />
            <span className="text-2xl font-black text-white mb-5 opacity-40">:</span>
            <CountdownUnit value={countdown.minutes} label="Min" />
            <span className="text-2xl font-black text-white mb-5 opacity-40">:</span>
            <CountdownUnit value={countdown.seconds} label="Sec" />
          </div>
        </div>
      )}

      {/* Slide controls */}
      {banners.length > 1 && (
        <div className="absolute left-4 sm:left-8 bottom-14 md:bottom-20 z-30 flex items-center gap-3">
          <button
            onClick={handlePrev}
            aria-label="Previous"
            className="p-2 border transition-colors"
            style={{
              borderColor: "#38383F",
              backgroundColor: "rgba(0,0,0,0.6)",
              borderRadius: 0,
              color: "#ffffff",
            }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className="transition-all duration-200"
                style={{
                  height: "2px",
                  width: idx === index ? "24px" : "8px",
                  backgroundColor: idx === index ? "#E8002D" : "#38383F",
                  borderRadius: 0,
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
          <button
            onClick={handleNext}
            aria-label="Next"
            className="p-2 border transition-colors"
            style={{
              borderColor: "#38383F",
              backgroundColor: "rgba(0,0,0,0.6)",
              borderRadius: 0,
              color: "#ffffff",
            }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
