"use client";

import dynamic from "next/dynamic";

const PortfolioWorld = dynamic(() => import("./PortfolioWorld"), {
  ssr: false,
  loading: () => (
    <div className="w-screen h-screen bg-[#1a100a] flex flex-col items-center justify-center gap-3 font-mono text-amber-300">
      <div className="w-9 h-9 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
      <p className="text-xs font-bold uppercase tracking-[0.28em]">
        GNR_026 // Loading Gaurav&apos;s 3D World...
      </p>
    </div>
  ),
});

export default function PortfolioWorldLoader() {
  return <PortfolioWorld />;
}
