import type { ReactNode } from "react";

/** Real brand logos (devicon "original" / simple-icons) live in public/logos with their licences. */
export const BRAND: Record<string, { src: string; glow: string; label: string }> = {
  typescript: { src: "/logos/typescript.svg", glow: "#3178c6", label: "TypeScript" },
  javascript: { src: "/logos/javascript.svg", glow: "#f7df1e", label: "JavaScript" },
  python: { src: "/logos/python.svg", glow: "#3776ab", label: "Python" },
  cplusplus: { src: "/logos/cplusplus.svg", glow: "#00599c", label: "C++" },
  nodejs: { src: "/logos/nodejs.svg", glow: "#5fa04e", label: "Node.js" },
  graphql: { src: "/logos/graphql.svg", glow: "#e10098", label: "GraphQL" },
  express: { src: "/logos/express.svg", glow: "#888888", label: "Express" },
  django: { src: "/logos/django.svg", glow: "#092e20", label: "Django" },
  temporal: { src: "/logos/temporal.svg", glow: "#888888", label: "Temporal" },
  postgresql: { src: "/logos/postgresql.svg", glow: "#336791", label: "PostgreSQL" },
  mysql: { src: "/logos/mysql.svg", glow: "#00758f", label: "MySQL" },
  redis: { src: "/logos/redis.svg", glow: "#dc382d", label: "Redis" },
  clickhouse: { src: "/logos/clickhouse.svg", glow: "#faff69", label: "ClickHouse" },
  amazonwebservices: { src: "/logos/amazonwebservices.svg", glow: "#ff9900", label: "AWS" },
  docker: { src: "/logos/docker.svg", glow: "#2496ed", label: "Docker" },
  githubactions: { src: "/logos/githubactions.svg", glow: "#2088ff", label: "GitHub Actions" },
  claude: { src: "/logos/claude.svg", glow: "#d97757", label: "Claude" },
  googlegemini: { src: "/logos/googlegemini.svg", glow: "#8e75b2", label: "Gemini" },
};

const L = (d: ReactNode) => d; // thin 1.4px line icons, 24px grid
export const CONCEPT: Record<string, ReactNode> = {
  agent: L(<><circle cx="12" cy="7" r="3" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /><path d="M12 2v2M18 5l-1.2 1.2" /></>),
  orchestra: L(<><circle cx="12" cy="5" r="2.2" /><circle cx="5" cy="18" r="2.2" /><circle cx="19" cy="18" r="2.2" /><path d="M12 7.2v4M12 11.2L6 16M12 11.2L18 16" /></>),
  prompt: L(<><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>),
  rag: L(<><circle cx="10" cy="10" r="5.5" /><path d="M14 14l6 6M8 10h4M10 8v4" /></>),
  braces: L(<><path d="M9 4C6 4 7 8 5 10c2 2 1 6 4 6M15 4c3 0 2 4 4 6-2 2-1 6-4 6" transform="translate(0 2)" /></>),
  eval: L(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /><path d="M13 7l2 2 4-4" /></>),
  cloudapi: L(<><path d="M7 18a4 4 0 010-8 5 5 0 019.5-1A3.5 3.5 0 0117 18z" /><path d="M9 14h6" /></>),
  trace: L(<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  sql: L(<><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>),
  rest: L(<><path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4" /></>),
  blocks: L(<><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="8" rx="1.5" /><rect x="8" y="13" width="8" height="8" rx="1.5" /></>),
  pipeline: L(<><circle cx="5" cy="12" r="2.5" /><circle cx="19" cy="12" r="2.5" /><path d="M7.5 12h9M13 9l3.5 3-3.5 3" /></>),
  people: L(<><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.5 6 5" /></>),
  sprint: L(<><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4M8 15h3" /></>),
  roadmap: L(<><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>),
  link: L(<><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></>),
};

export const isBrand = (k: string) => k in BRAND;

export default function TechLogo({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const b = BRAND[name];
  if (b) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={b.src} alt="" width={size} height={size} className={className} loading="lazy" decoding="async" />;
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={size > 60 ? 0.6 : 1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {CONCEPT[name]}
    </svg>
  );
}
