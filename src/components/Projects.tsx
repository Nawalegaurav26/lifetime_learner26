"use client";

import { motion } from "framer-motion";
import { 
  Lock, 
  Globe, 
  Layout,
  Layers,
  ArrowRight,
  Cpu
} from "lucide-react";
import { GithubIcon as Github } from "./Icons";
import Link from "next/link";
import Image from "next/image";
import React from "react";

interface ProjectLink {
  label: string;
  href: string;
  icon: React.ReactNode;
  primary?: boolean;
  special?: boolean;
}

interface Project {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tech: string[];
  highlights: string[];
  status: "Public" | "Private";
  accessNote?: string;
  image: string;
  href?: string;
  liveUrl?: string;
  githubUrl?: string;
  links: ProjectLink[];
}

const projects: Project[] = [
  {
    id: "certiown",
    title: "CertiOwn",
    subtitle: "Institutional Certificate Automation",
    description: "Certificate automation and verification platform built for institutional workflows, workshops, and conferences.",
    tech: ["Flask", "Celery", "Redis", "Docker"],
    highlights: [
      "Decoupled bulk PDF/SMTP jobs via Celery + Redis so large batches never block HTTP workers",
      "Server-side ID verification endpoint prevents client-side PDF tampering",
      "Role-isolated admin panels for separate campus cells and SPPU-sponsored events"
    ],
    status: "Private",
    accessNote: "Institutional data is private — explore the live architecture & verification sandbox.",
    image: "/certiown.png",
    href: "/projects/certiown",
    links: [
      { label: "Architecture & Sandbox", href: "/projects/certiown", icon: <Cpu size={14} />, special: true },
      { label: "Request Walkthrough", href: "/contact", icon: <Lock size={14} />, primary: true }
    ]
  },
  {
    id: "mailing",
    title: "Mailing Automation System",
    subtitle: "Enterprise Bulk Communication",
    description: "Automated bulk mailing engine with Excel ingestion, template variable interpolation, and per-recipient delivery tracking.",
    tech: ["Python", "SMTP", "Excel Parsing", "Tracking"],
    highlights: [
      "Parses Excel/CSV rosters and validates recipient payloads before queue dispatch",
      "Throttled SMTP dispatch with per-recipient delivery state and failure logging",
      "Dynamic template placeholders eliminate manual copy-paste errors in outreach"
    ],
    status: "Private",
    accessNote: "Internal automation tool — architecture walkthrough available on request.",
    image: "/mailing.png",
    href: "/contact",
    links: [
      { label: "Request Walkthrough", href: "/contact", icon: <Lock size={14} />, primary: true }
    ]
  },
  {
    id: "sdetm",
    title: "SDETM ICEM",
    subtitle: "International Conference Portal",
    description: "Official academic conference website for SDETM 2026, built for fast navigation, paper submission clarity, and search visibility.",
    tech: ["Next.js", "SEO", "Responsive UI", "Deployment"],
    highlights: [
      "Structured multi-route information architecture for tracks, dates, and committees",
      "Semantic metadata and sitemap tuning for academic search discoverability",
      "Deployed and maintained for live international conference operations"
    ],
    status: "Public",
    liveUrl: "https://sdetm-icem.vercel.app/",
    image: "/sdetm.png",
    href: "/projects/sdetm",
    links: [
      { label: "Visit Website", href: "https://sdetm-icem.vercel.app/", icon: <Globe size={14} />, primary: true },
      { label: "View Case Study", href: "/projects/sdetm", icon: <Layout size={14} />, special: true }
    ]
  },
  {
    id: "uba",
    title: "UBA ICEM Portal",
    subtitle: "Institutional Program Platform",
    description: "Centralized portal for Unnat Bharat Abhiyan (ICEM) to document adopted village initiatives and streamline program visibility.",
    tech: ["Next.js", "Hosting", "SEO", "Testing"],
    highlights: [
      "End-to-end hosting, domain routing, and Vercel deployment orchestration",
      "Structured village & initiative pages aligned with IIT Bombay UBA reporting",
      "Cross-device testing and metadata optimization for institutional outreach"
    ],
    status: "Public",
    liveUrl: "https://uba-icem.vercel.app/",
    image: "/uba.png",
    href: "/projects/uba",
    links: [
      { label: "Visit Website", href: "https://uba-icem.vercel.app/", icon: <Globe size={14} />, primary: true },
      { label: "View Case Study", href: "/projects/uba", icon: <Layout size={14} />, special: true }
    ]
  },
  {
    id: "portfolio",
    title: "Next-Gen Portfolio",
    subtitle: "Systems-Inspired Portfolio",
    description: "Mission-control portfolio interface focused on engineering proof-of-work, fast client performance, and clean typography.",
    tech: ["Next.js", "Tailwind CSS", "Framer Motion", "TypeScript"],
    highlights: [
      "Modular App Router architecture with per-route metadata and dynamic sitemap",
      "GPU-friendly Three.js ambient backdrop with reduced-motion fallback",
      "TypeScript-enforced data models for projects, experience, and build logs"
    ],
    status: "Public",
    liveUrl: "https://www.gauravnawale.in/",
    githubUrl: "https://github.com/Nawalegaurav26/lifetime_learner26",
    image: "/gauravnawale.png",
    href: "/",
    links: [
      { label: "View Website", href: "https://www.gauravnawale.in/", icon: <Globe size={14} />, primary: true },
      { label: "View Code", href: "https://github.com/Nawalegaurav26/lifetime_learner26", icon: <Github size={14} /> }
    ]
  }
];

const demonstrations = [
  {
    title: "CertiOwn Architecture & Sandbox",
    subtitle: "Flask + Celery pipeline & interactive verification demo",
    href: "/projects/certiown",
    tag: "GLASS BOX",
  },
  {
    title: "SDETM 2026 Case Study",
    subtitle: "10-phase conference portal build & deployment breakdown",
    href: "/projects/sdetm",
    tag: "CASE STUDY",
  },
  {
    title: "UBA ICEM Case Study",
    subtitle: "Institutional infrastructure & village mapping portal",
    href: "/projects/uba",
    tag: "CASE STUDY",
  },
];

export default function Projects() {
  return (
    <section id="projects" className="py-24 relative overflow-hidden bg-background/50 border-t border-theme">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="max-w-3xl mb-24">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex items-center gap-3 text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4 font-mono"
          >
            <Layers size={14} />
            Product Ecosystem
          </motion.div>
          
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-6xl font-bold text-foreground tracking-tight font-mono uppercase mb-8"
          >
            Selected <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-secondary filter drop-shadow-[0_0_15px_var(--primary-glow)]">Creations.</span>
          </motion.h2>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-muted text-base md:text-lg font-mono leading-relaxed max-w-2xl"
          >
            A collection of real-world systems and products designed to solve practical problems, with a focus on <span className="text-primary font-bold">scalability</span>, <span className="text-accent font-bold">automation</span>, and <span className="text-foreground">user experience</span>.
          </motion.p>
        </div>

        {/* Project Grid */}
        <div className="grid grid-cols-1 gap-20">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: index * 0.1 }}
              className="group relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center"
            >
              {/* Media Column */}
              <div className={`lg:col-span-7 relative ${index % 2 === 1 ? "lg:order-2" : ""}`}>
                <Link href={project.href || "#"} className="block group/img-link">
                  <div className="relative aspect-video rounded-xl overflow-hidden glass border border-theme shadow-2xl group-hover/img-link:shadow-[0_0_32px_var(--primary-glow)] transition-all duration-700">
                    {project.image ? (
                      <Image 
                        src={project.image} 
                        alt={project.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 60vw"
                        className="object-cover group-hover/img-link:scale-105 transition-transform duration-1000 grayscale-[0.2] group-hover/img-link:grayscale-0"
                      />
                    ) : (
                      <div className="aspect-video w-full flex flex-col items-center justify-center bg-surface-alt/40 p-6 text-center">
                        <Cpu className="text-primary mb-2" size={32} />
                        <p className="text-xs font-mono uppercase tracking-widest text-foreground">{project.title}</p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-60 pointer-events-none" />
                    
                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover/img-link:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                      <div className="bg-surface/80 px-4 py-2 rounded-full border border-primary/30 text-[10px] font-black text-primary uppercase tracking-[0.2em] shadow-2xl">
                        View Project Experience
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className={`absolute top-6 left-6 flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border backdrop-blur-md z-20 ${
                      project.status === "Private" 
                      ? "bg-amber-500/10 border-amber-500/30 text-amber-500" 
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                    }`}>
                      {project.status === "Private" ? <Lock size={10} /> : <Globe size={10} />}
                      {project.status} Access
                    </div>
                  </div>
                </Link>

                {/* Decorative Elements */}
                <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-primary/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              {/* Content Column */}
              <div className="lg:col-span-5 flex flex-col justify-center">
                <div className="flex items-center gap-4 mb-6">
                  {project.tech.map((t) => (
                    <span key={t} className="text-[9px] font-black text-muted-2 uppercase tracking-widest font-mono border-b border-theme pb-1">
                      {t}
                    </span>
                  ))}
                </div>

                <h3 className="text-3xl md:text-4xl font-bold text-foreground mb-2 font-mono group-hover:text-primary transition-colors">
                  {project.title}
                </h3>
                <p className="text-sm font-mono text-primary/70 uppercase tracking-[0.2em] mb-6">
                  {project.subtitle}
                </p>

                <p className="text-muted text-sm md:text-base font-mono leading-relaxed mb-8">
                  {project.description}
                </p>

                {/* Highlights */}
                <div className="space-y-3 mb-10">
                  {project.highlights.map((item, i) => (
                    <div key={i} className="flex items-start gap-3 group/item">
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary/40 group-hover/item:bg-primary transition-colors" />
                      <span className="text-xs font-mono text-muted group-hover/item:text-foreground transition-colors">{item}</span>
                    </div>
                  ))}
                </div>

                {project.accessNote && (
                  <p className="text-[10px] italic text-muted-2 mb-8 border-l-2 border-amber-500/20 pl-4 py-1">
                    {project.accessNote}
                  </p>
                )}

                {/* CTAs */}
                <div className="flex flex-wrap gap-4 mt-auto">
                  {project.links.map((link, i) => (
                    <Link
                      key={i}
                      href={link.href}
                      target={link.href.startsWith("/") ? "_self" : "_blank"}
                      className={`relative flex items-center gap-2 px-5 py-2.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-500 font-mono overflow-hidden group/btn ${
                        link.special
                        ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)] hover:scale-105"
                        : link.primary 
                        ? "bg-primary text-white hover:opacity-95 hover:shadow-[0_0_20px_var(--primary-glow)]" 
                        : "bg-surface-alt/40 text-muted hover:bg-surface-alt hover:text-foreground border border-theme"
                      }`}
                    >
                      {link.special && (
                        <motion.div 
                          animate={{ x: ["-100%", "200%"] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 pointer-events-none"
                        />
                      )}
                      {link.icon}
                      {link.label}
                      {link.special && (
                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Deep Dives & Walkthroughs Section */}
        <div className="mt-36">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-foreground tracking-tight font-mono uppercase mb-4">
              Architecture &amp; <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-secondary filter drop-shadow-[0_0_10px_rgba(244,63,94,0.3)]">Case Studies.</span>
            </h2>
            <p className="text-muted-2 text-xs font-mono tracking-[0.3em] uppercase">
              Interactive sandboxes and full build breakdowns
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {demonstrations.map((demo, index) => (
              <motion.div
                key={demo.href}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Link
                  href={demo.href}
                  className="group block h-full p-7 rounded-2xl border border-theme bg-surface/60 hover:border-primary/40 transition-all"
                >
                  <span className="inline-block text-[9px] font-mono font-black uppercase tracking-widest px-2.5 py-1 rounded bg-primary/10 text-primary border border-primary/20 mb-4">
                    {demo.tag}
                  </span>
                  <h3 className="text-lg font-bold font-mono text-foreground group-hover:text-primary transition-colors mb-2">
                    {demo.title}
                  </h3>
                  <p className="text-xs font-mono text-muted leading-relaxed mb-6">
                    {demo.subtitle}
                  </p>
                  <span className="inline-flex items-center gap-2 text-[10px] font-mono font-black uppercase tracking-widest text-primary">
                    Open Deep Dive <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
