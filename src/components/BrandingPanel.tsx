import { motion } from "motion/react";

export default function BrandingPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="hidden lg:flex flex-col items-center justify-center bg-gradient-to-b from-f1 to-f1/80 rounded-3xl p-8 sticky top-24 h-fit text-white space-y-4"
    >
      {/* Main Logo/Text */}
      <div className="text-center space-y-2 font-display">
        {/* Compact version - "GRID" */}
        <div className="flex flex-col items-center">
          <span className="text-xs font-mono font-black uppercase tracking-[0.2em] opacity-75">
            THE
          </span>
          <span className="text-5xl font-black tracking-tighter leading-none">
            GRID
          </span>
        </div>

        {/* Decorative divider */}
        <div className="w-12 h-1 bg-white/30 rounded-full mx-auto my-4" />

        {/* Starting */}
        <span className="text-[11px] font-mono font-bold uppercase tracking-[0.15em] opacity-70">
          Starting Order
        </span>
      </div>

      {/* Bottom accent */}
      <div className="w-full h-px bg-white/20" />
      <div className="text-[10px] font-mono font-bold uppercase tracking-[0.1em] opacity-60">
        ▲
      </div>
    </motion.div>
  );
}
