export interface WorldZone {
  id: "about" | "projects" | "experience" | "contact";
  label: string;
  title: string;
  subtitle: string;
  position: [number, number, number];
  triggerOffset: [number, number, number];
  spawnOffset: [number, number, number];
  color: string;
  items: {
    heading: string;
    detail: string;
    href?: string;
    external?: boolean;
  }[];
}

export const WORLD_ZONES: WorldZone[] = [
  {
    id: "about",
    label: "01 // ABOUT STUDIO",
    title: "Gaurav Raju Nawale",
    subtitle: "Computer Engineering @ ICEM Pune • Systems Builder & SaaS Founder",
    position: [0, 0, -102],
    triggerOffset: [0, 0, 14],
    spawnOffset: [0, 1.4, -80],
    color: "#0ea5e9",
    items: [
      {
        heading: "CertiOwn Founder",
        detail: "Built an async Flask + Celery + Docker certificate issuance and verification platform used at ICEM Pune & SPPU-sponsored events.",
        href: "/projects/certiown",
      },
      {
        heading: "Core Focus",
        detail: "Backend architecture, automation workflows, Next.js production portals, and exploring Brain-Computer Interfaces (BCI).",
        href: "/about",
      },
    ],
  },
  {
    id: "projects",
    label: "02 // ENGINEERING LAB",
    title: "Selected Creations",
    subtitle: "Production systems, institutional portals & automation engines",
    position: [102, 0, 0],
    triggerOffset: [-14, 0, 0],
    spawnOffset: [80, 1.4, 0],
    color: "#6366f1",
    items: [
      {
        heading: "CertiOwn (Glass-Box Architecture)",
        detail: "Flask, Celery, Redis, Docker — bulk PDF/SMTP pipeline & interactive verification sandbox.",
        href: "/projects/certiown",
      },
      {
        heading: "SDETM 2026 International Conference",
        detail: "End-to-end Next.js conference portal with technical SEO & committee workflows.",
        href: "/projects/sdetm",
      },
      {
        heading: "Unnat Bharat Abhiyan (UBA) ICEM",
        detail: "Institutional village-initiative portal aligned with IIT Bombay & Govt. of India.",
        href: "/projects/uba",
      },
    ],
  },
  {
    id: "experience",
    label: "03 // LEADERSHIP HALL",
    title: "Career & Leadership Log",
    subtitle: "National-level event ops, campus leadership & full-stack delivery",
    position: [-102, 0, 0],
    triggerOffset: [14, 0, 0],
    spawnOffset: [-80, 1.4, 0],
    color: "#10b981",
    items: [
      {
        heading: "Techfest, IIT Bombay — All-India Rank 5",
        detail: "Organiser & College Ambassador (5,955 pts), RoboReach Judge, ThetaShift Evaluator & Pune Zonals SPOC (ICEM MoU).",
        href: "/experience",
      },
      {
        heading: "Google Student Ambassador (#TeamGemini)",
        detail: "GID: 7979 — leading campus AI workshops and Gemini developer workflows.",
        href: "/experience",
      },
      {
        heading: "Technical Secretary — ICEM Student Council",
        detail: "Sr. No. 17, TechFest 2026 Managing Head & SPPU SDC Assistant Internal Auditor.",
        href: "/achievements",
      },
    ],
  },
  {
    id: "contact",
    label: "04 // COMMS HUB",
    title: "Let's Connect",
    subtitle: "Open to systems engineering, SaaS collaborations & internships",
    position: [0, 0, 102],
    triggerOffset: [0, 0, -14],
    spawnOffset: [0, 1.4, 80],
    color: "#f43f5e",
    items: [
      {
        heading: "Email",
        detail: "nawalegaurav26@gmail.com",
        href: "mailto:nawalegaurav26@gmail.com",
        external: true,
      },
      {
        heading: "LinkedIn",
        detail: "linkedin.com/in/nawalegaurav26",
        href: "https://www.linkedin.com/in/nawalegaurav26/",
        external: true,
      },
      {
        heading: "GitHub",
        detail: "github.com/Nawalegaurav26",
        href: "https://github.com/Nawalegaurav26",
        external: true,
      },
      {
        heading: "WhatsApp / Full Contact Page",
        detail: "Open interactive contact form",
        href: "/contact",
      },
    ],
  },
];
