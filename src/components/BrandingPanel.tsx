import { motion } from "motion/react";

export default function BrandingPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: 0.1 }}
      className="hidden lg:flex flex-col items-center justify-center sticky top-24 h-fit"
      style={{ backgroundColor: "#E10600", padding: "2rem 1.5rem", borderRadius: 0 }}
    >
      <div className="text-center text-white" style={{ fontFamily: "var(--font-display)" }}>
        <span className="text-[10px] font-black uppercase tracking-[0.25em] opacity-70 block mb-1">
          THE
        </span>
        <span className="text-5xl font-black tracking-tighter leading-none block">GRID</span>
        <div
          className="my-4 mx-auto"
          style={{ width: "32px", height: "2px", backgroundColor: "rgba(255,255,255,0.4)" }}
        />
        <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70">
          Starting Order
        </span>
      </div>
    </motion.div>
  );
}
