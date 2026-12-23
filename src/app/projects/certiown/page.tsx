"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Server,
  Layers,
  Lock,
  Cpu,
  Mail,
  Search,
  Terminal,
  ArrowRight,
} from "lucide-react";

interface MockCertificate {
  id: string;
  recipient: string;
  event: string;
  issuer: string;
  issuedAt: string;
  status: "VERIFIED";
  hash: string;
}

const SAMPLE_CERTIFICATES: Record<string, MockCertificate> = {
  "CRT-ICEM-2026-001": {
    id: "CRT-ICEM-2026-001",
    recipient: "Aarav Deshmukh",
    event: "Technofest 2026 — Systems Architecture Track",
    issuer: "Indira College of Engineering & Management (ICEM)",
    issuedAt: "2026-02-18",
    status: "VERIFIED",
    hash: "sha256:9f84c2e1...4b7a",
  },
  "CRT-SPPU-2025-084": {
    id: "CRT-SPPU-2025-084",
    recipient: "Sneha Kulkarni",
    event: "SPPU Sponsored Workshop — Women Empowerment",
    issuer: "ICEM Pune & Savitribai Phule Pune University",
    issuedAt: "2025-11-12",
    status: "VERIFIED",
    hash: "sha256:3d19a7b4...8c02",
  },
};

const DECISION_LOG = [
  {
    title: "Async Queue (Celery + Redis) over Synchronous Flask",
    problem: "Generating 300+ personalized PDFs and dispatching SMTP emails inside a single HTTP request caused worker timeouts and dropped batches.",
    decision: "Decoupled batch ingestion from rendering/delivery using Celery workers backed by Redis, with per-recipient retry tracking.",
    tag: "CONCURRENCY",
  },
  {
    title: "Server-Side Verification Lookup over Embedded PDF Claims",
    problem: "Static PDFs can be edited locally; institutions need a tamper-evident way for third parties to confirm authenticity.",
    decision: "Every issued certificate stores a unique deterministic ID and metadata record server-side, exposed via a public verification endpoint.",
    tag: "SECURITY",
  },
  {
    title: "Role-Based Access Control (RBAC) for Multi-Department Use",
    problem: "Different campus cells (SDC, UBA, Conferences) needed to issue certificates without exposing other departments' participant lists.",
    decision: "Scoped template management, batch uploads, and audit logs behind role-isolated admin routes.",
    tag: "ARCHITECTURE",
  },
  {
    title: "Dockerized Deployment for Predictable Institutional Rollout",
    problem: "PDF font rendering and Python dependencies varied across local and server environments.",
    decision: "Packaged Flask, Celery worker, Redis, and system font dependencies into reproducible Docker containers.",
    tag: "INFRASTRUCTURE",
  },
];

export default function CertiOwnArchitecturePage() {
  const [certId, setCertId] = useState("CRT-ICEM-2026-001");
  const [queriedId, setQueriedId] = useState("CRT-ICEM-2026-001");

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setQueriedId(certId.trim().toUpperCase());
  };

  const result = SAMPLE_CERTIFICATES[queriedId];

  return (
    <main className="min-h-screen pt-28 pb-24 px-6 relative overflow-hidden">
      <div className="container mx-auto max-w-6xl">
        {/* Back link */}
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-muted hover:text-primary transition-colors mb-10"
        >
          <ArrowLeft size={14} /> Back to Projects
        </Link>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-16"
        >
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 border border-amber-500/30 text-amber-500 font-mono">
              <Lock size={10} /> Private SaaS // Glass-Box Architecture
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-2">
              Flask • Celery • Redis • Docker • SMTP
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold font-mono uppercase tracking-tight text-foreground mb-6">
            Certi<span className="text-primary">Own</span>
          </h1>
          <p className="text-muted font-mono text-sm md:text-base max-w-3xl leading-relaxed">
            An institutional certificate automation and verification platform built to eliminate manual spreadsheet-to-PDF bottlenecks. Because live institutional records are private, this page exposes the real system architecture, engineering trade-offs, and an interactive verification sandbox.
          </p>
        </motion.div>

        {/* 1. System Architecture Diagram */}
        <section className="mb-20">
          <div className="flex items-center gap-3 text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4 font-mono">
            <Server size={14} /> System Architecture
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-mono uppercase text-foreground mb-8">
            Request &amp; Async Pipeline
          </h2>

          <div className="p-6 md:p-10 rounded-2xl border border-theme bg-surface/60 backdrop-blur-md overflow-x-auto">
            <div className="min-w-[720px] grid grid-cols-5 gap-4 items-center">
              {[
                {
                  step: "01",
                  title: "Admin / CSV",
                  desc: "Template + participant batch upload",
                  icon: <Layers size={18} className="text-primary" />,
                },
                {
                  step: "02",
                  title: "Flask API + RBAC",
                  desc: "Validates schema & role permissions",
                  icon: <ShieldCheck size={18} className="text-primary" />,
                },
                {
                  step: "03",
                  title: "Redis + Celery",
                  desc: "Queues async PDF & mail jobs",
                  icon: <Cpu size={18} className="text-accent" />,
                },
                {
                  step: "04",
                  title: "PDF + SMTP",
                  desc: "Renders QR/ID & dispatches email",
                  icon: <Mail size={18} className="text-secondary" />,
                },
                {
                  step: "05",
                  title: "Public Verify",
                  desc: "Lookup by unique certificate ID",
                  icon: <CheckCircle2 size={18} className="text-emerald-500" />,
                },
              ].map((node, idx) => (
                <div key={node.step} className="relative flex items-center">
                  <div className="w-full p-4 rounded-xl border border-theme bg-surface-alt/60 hover:border-primary/40 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono font-black text-muted-2">{node.step}</span>
                      {node.icon}
                    </div>
                    <h3 className="text-xs font-mono font-bold text-foreground uppercase mb-1">
                      {node.title}
                    </h3>
                    <p className="text-[11px] font-mono text-muted leading-snug">
                      {node.desc}
                    </p>
                  </div>
                  {idx < 4 && (
                    <ArrowRight size={16} className="text-primary/60 shrink-0 mx-1" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Interactive Verification Sandbox */}
        <section className="mb-20">
          <div className="flex items-center gap-3 text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4 font-mono">
            <Terminal size={14} /> Interactive Sandbox (Mock Data)
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-mono uppercase text-foreground mb-3">
            Verification Flow Demo
          </h2>
          <p className="text-xs font-mono text-muted-2 mb-8">
            Client-side simulation of the public certificate verification endpoint. Pick a sample ID or enter any string to test valid and invalid states.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 p-6 md:p-8 rounded-2xl border border-theme bg-surface/60 backdrop-blur-md">
              <form onSubmit={handleVerify} className="space-y-4">
                <label className="block text-[10px] font-black text-primary uppercase tracking-[0.2em] font-mono">
                  Certificate ID
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={certId}
                    onChange={(e) => setCertId(e.target.value)}
                    placeholder="e.g. CRT-ICEM-2026-001"
                    className="flex-1 px-4 py-3 bg-background/60 border border-theme rounded-lg font-mono text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    className="px-5 py-3 bg-primary text-white rounded-lg font-mono text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-opacity"
                  >
                    <Search size={14} /> Verify
                  </button>
                </div>
              </form>

              <div className="mt-6">
                <p className="text-[10px] font-mono uppercase tracking-widest text-muted-2 mb-3">
                  Quick Sample IDs:
                </p>
                <div className="flex flex-wrap gap-2">
                  {["CRT-ICEM-2026-001", "CRT-SPPU-2025-084", "CRT-INVALID-TEST"].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => {
                        setCertId(sample);
                        setQueriedId(sample);
                      }}
                      className={`px-3 py-1.5 rounded text-[10px] font-mono border transition-colors ${
                        queriedId === sample
                          ? "border-primary bg-primary/10 text-primary font-bold"
                          : "border-theme bg-surface-alt/50 text-muted hover:text-foreground"
                      }`}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 p-6 md:p-8 rounded-2xl border border-theme bg-surface/60 backdrop-blur-md">
              {result ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-theme pb-4">
                    <div className="flex items-center gap-2 text-emerald-500 font-mono text-xs font-black uppercase tracking-widest">
                      <CheckCircle2 size={16} /> Record Verified (Sandbox)
                    </div>
                    <span className="text-[10px] font-mono text-muted-2">{result.id}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <p className="text-[10px] text-muted-2 uppercase">Recipient</p>
                      <p className="text-foreground font-bold mt-0.5">{result.recipient}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-2 uppercase">Issued Date</p>
                      <p className="text-foreground font-bold mt-0.5">{result.issuedAt}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] text-muted-2 uppercase">Event / Program</p>
                      <p className="text-foreground font-bold mt-0.5">{result.event}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] text-muted-2 uppercase">Issuing Authority</p>
                      <p className="text-muted mt-0.5">{result.issuer}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] text-muted-2 uppercase">Record Signature</p>
                      <p className="text-primary mt-0.5">{result.hash}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-3">
                  <div className="flex items-center gap-2 text-rose-500 font-mono text-xs font-black uppercase tracking-widest">
                    <XCircle size={16} /> No Matching Record
                  </div>
                  <p className="text-xs font-mono text-muted leading-relaxed">
                    ID <span className="text-foreground font-bold">{queriedId || "—"}</span> was not found in the sandbox registry. In production, unverified or tampered IDs are rejected at lookup before any certificate metadata is returned.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. Engineering Decision Log */}
        <section className="mb-16">
          <div className="flex items-center gap-3 text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4 font-mono">
            <Cpu size={14} /> Engineering Decisions
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-mono uppercase text-foreground mb-8">
            Architecture Trade-offs
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DECISION_LOG.map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-2xl border border-theme bg-surface/50 space-y-3"
              >
                <span className="inline-block text-[9px] font-mono font-black uppercase tracking-widest px-2.5 py-1 rounded bg-primary/10 text-primary border border-primary/20">
                  {item.tag}
                </span>
                <h3 className="text-base font-bold font-mono text-foreground">{item.title}</h3>
                <p className="text-xs font-mono text-muted-2 leading-relaxed">
                  <span className="text-foreground font-bold">Problem:</span> {item.problem}
                </p>
                <p className="text-xs font-mono text-muted leading-relaxed">
                  <span className="text-primary font-bold">Decision:</span> {item.decision}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer CTA */}
        <div className="p-8 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold font-mono text-foreground uppercase mb-1">
              Need an institutional walkthrough?
            </h3>
            <p className="text-xs font-mono text-muted">
              Reach out for a live walkthrough of the admin dashboard and deployment setup.
            </p>
          </div>
          <Link
            href="/contact"
            className="px-6 py-3 bg-primary text-white rounded-md font-mono text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity shrink-0"
          >
            Request Walkthrough
          </Link>
        </div>
      </div>
    </main>
  );
}
