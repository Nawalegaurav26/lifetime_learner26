"use client";

import dynamic from "next/dynamic";

const PortfolioWorld = dynamic(() => import("./PortfolioWorld"), {
  ssr: false,
  loading: () => (
    <div className="w-screen h-screen bg-[#070b14] flex flex-col items-center justify-center gap-3 font-mono text-cyan-400">
      <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
      <p className="text-xs uppercase tracking-[0.25em]">Initializing 3D Physics World...</p>
    </div>
  ),
});

export default function PortfolioWorldLoader() {
  return <PortfolioWorld />;
}
