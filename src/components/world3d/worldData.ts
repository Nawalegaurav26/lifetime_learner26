export interface WorldZone {
  id: "about" | "projects" | "experience" | "contact" | "achievements";
  label: string;
  title: string;
  subtitle: string;
  position: [number, number, number];
  triggerOffset: [number, number, number];
  spawnOffset: [number, number, number];
  color: string;
  pageHref: string;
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
    title: "Gaurav Raju Nawale (GNR_026)",
    subtitle: "Lifetime Learner • Computer Engineering @ ICEM Pune • CertiOwn Founder",
    position: [0, 0, -34],
    triggerOffset: [0, 0, 9.5],
    spawnOffset: [0, 1.2, -21],
    color: "#0ea5e9",
    pageHref: "/about",
    items: [
      {
        heading: "From First-Year Pain Point to SaaS",
        detail: "Built CertiOwn (Flask + Celery + Docker) after seeing manual institutional certificate workflows bottleneck ICEM Pune & SPPU events.",
        href: "/projects/certiown",
      },
      {
        heading: "Systems & BCI Curiosity",
        detail: "Focused on scalable backend automation, Next.js production portals, GATE CS foundations, and Brain-Computer Interfaces (BCI).",
        href: "/about",
      },
    ],
  },
  {
    id: "projects",
    label: "02 // ENGINEERING LAB",
    title: "Selected Creations",
    subtitle: "Production systems, institutional portals & automation engines",
    position: [34, 0, 0],
    triggerOffset: [-9.5, 0, 0],
    spawnOffset: [21, 1.2, 0],
    color: "#6366f1",
    pageHref: "/projects",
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
    position: [-34, 0, 0],
    triggerOffset: [9.5, 0, 0],
    spawnOffset: [-21, 1.2, 0],
    color: "#10b981",
    pageHref: "/experience",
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
        href: "/experience",
      },
    ],
  },
  {
    id: "contact",
    label: "04 // COMMS HUB",
    title: "Let's Connect",
    subtitle: "Open to systems engineering, SaaS collaborations & internships",
    position: [0, 0, 34],
    triggerOffset: [0, 0, -9.5],
    spawnOffset: [0, 1.2, 21],
    color: "#f43f5e",
    pageHref: "/contact",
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
  {
    id: "achievements",
    label: "05 // RECOGNITION VAULT",
    title: "Honors & Institutional Letters",
    subtitle: "Official institutional appreciation, national rankings & verified awards",
    position: [-15, 0, 40],
    triggerOffset: [0, 0, -6.5],
    spawnOffset: [-15, 1.2, 30],
    color: "#f59e0b",
    pageHref: "/achievements",
    items: [
      {
        heading: "CertiOwn Letters of Appreciation",
        detail: "Signed institutional commendations from Director Dr. Nilesh Uke & Dean Dr. Poorna Shankar (ICEM Pune).",
        href: "/achievements",
      },
      {
        heading: "Techfest IIT Bombay — Rank 5 India",
        detail: "Top-tier national College Ambassador (5,955 pts) & Pune Zonals MoU SPOC.",
        href: "/achievements",
      },
      {
        heading: "Google Student Ambassador & Library Award",
        detail: "Team Gemini (#7979) selection & ICEM Best Library User Institutional Honor.",
        href: "/achievements",
      },
    ],
  },
];
