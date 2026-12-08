// Single source of truth. Every string below comes from WilsonPatro-ATS.pdf / WilsonPatro.html.

export const PROFILE = {
  name: "Wilson Patro",
  first: "Wilson",
  initials: "WP",
  role: "Lead Software Engineer",
  employer: "Toddle",
  location: "Bengaluru, India",
  phone: "9123146208",
  phoneHref: "tel:+919123146208",
  email: "wilson.p3097@gmail.com",
  emailHref: "mailto:wilson.p3097@gmail.com",
  github: "https://github.com/wilson-3097",
  githubLabel: "github.com/wilson-3097",
  linkedin: "https://www.linkedin.com/in/wilson3097",
  linkedinLabel: "linkedin.com/in/wilson3097",
  handle: "wilson3097",
  resume: "/Wilson-Patro-Resume.pdf",
  resumeSummary:
    "Solution Architect and Backend Lead with 6 years of experience designing scalable systems and building impactful products. Owning 4 products end to end and leading the backend across 12 modules at Toddle, with a focus on backend architecture, AI-driven solutions, and product engineering. Built an AI planning tool that reduced teacher planning effort by 90% across thousands of schools. 2nd place, Click-a-thon India 2026.",
  aboutExtra:
    "I own the PostgreSQL data layer: schema design and zero-downtime migrations, so products keep evolving while people keep using them.",
  quote: "Systems that give people their time back for the work only they can do.",
  introLine: "Backend and AI products, built from scratch.",
} as const;

export const NAV = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
] as const;

export type Group = "AI" | "Backend" | "Data" | "Cloud" | "Leadership";
export const GROUPS: Group[] = ["AI", "Backend", "Data", "Cloud", "Leadership"];

export type Skill = {
  name: string;
  group: Group;
  tier: 1 | 2 | 3; // 1 core, 2 daily tools, 3 also
  logo?: string; // key into BRAND or CONCEPT (see ui/TechLogo); tier 3 has none
  detail?: string; // one line, from the resume; tiers 1-2 only
};

export const TIERS = [
  { tier: 1, label: "Core", note: "What I lead with" },
  { tier: 2, label: "Daily tools", note: "What I reach for every week" },
  { tier: 3, label: "Also", note: "Comfortable with" },
] as const;

export const SKILLS: Skill[] = [
  { tier: 1, group: "AI", name: "LLM agents and multi-agent orchestration", logo: "orchestra", detail: "Built a 10-agent Claude Code review loop and Clickwright's three-agent system; now connecting agents across Toddle's product modules." },
  { tier: 1, group: "Backend", name: "TypeScript", logo: "typescript", detail: "The language of the Claude Agentic Harness and Clickwright." },
  { tier: 1, group: "Backend", name: "Node.js", logo: "nodejs", detail: "Core of my backend stack, paired with TypeScript." },
  { tier: 1, group: "Data", name: "PostgreSQL", logo: "postgresql", detail: "Complex scripts and zero-downtime migrations across 12 modules." },
  { tier: 1, group: "Backend", name: "Temporal", logo: "temporal", detail: "Set up Temporal workflow orchestration at Toddle and built developer utility libraries that sped up team adoption." },
  { tier: 1, group: "Backend", name: "System design", logo: "blocks", detail: "Architected platform revamps: translation for 10+ languages, a class planner redesign and a flexible course structure system." },
  { tier: 2, group: "AI", name: "Claude, Gemini and OpenAI APIs", logo: "claude", detail: "Claude and Gemini APIs power Clickwright; the OpenAI API is also in my stack." },
  { tier: 2, group: "AI", name: "Langfuse", logo: "trace", detail: "Traced every LLM call in Clickwright." },
  { tier: 2, group: "AI", name: "Evals", logo: "eval", detail: "Built automatic eval-set harvesting and a recall and precision scorer for the Harness." },
  { tier: 2, group: "Data", name: "ClickHouse", logo: "clickhouse", detail: "Clickwright turns a feature spec into live ClickHouse tables." },
  { tier: 2, group: "Cloud", name: "Docker", logo: "docker", detail: "Containers in my everyday toolkit." },
  { tier: 2, group: "Cloud", name: "AWS", logo: "amazonwebservices", detail: "AWS S3 and Lambda." },
  ...(["Python", "SQL", "REST and GraphQL", "CI/CD"] as const).map((name) => ({ tier: 3 as const, group: "Backend" as const, name })),
  ...(["Team leadership", "Technical roadmaps"] as const).map((name) => ({ tier: 3 as const, group: "Leadership" as const, name })),
];

export type Project = {
  id: string;
  short: string;
  index: string;
  title: string;
  kicker: string;
  description: string;
  features: string[];
  tech: string[]; // skill names (resolved to logos where one exists)
  why?: string; // one-line differentiator
  github?: string;
  githubLabel?: string;
  ui: "flow" | "tree" | "pipeline" | "hub" | "stack";
  accent: string; // card colour
};

export const PROJECTS: Project[] = [
  {
    id: "cda",
    short: "Curriculum",
    index: "01",
    title: "Curriculum Design Assistant",
    kicker: "Toddle · AI unit planning tool",
    description:
      "Planning a unit used to take a teacher hours. I designed and built, as the sole engineer, an AI unit planning tool that generates multi-week curriculum flows in minutes, cutting planning effort by 90% across thousands of schools. The hours saved go back into teaching and creativity.",
    features: [
      "Hours of planning down to minutes",
      "90% less planning effort",
      "Thousands of schools",
      "Sole engineer, end to end",
    ],
    tech: [],
    ui: "flow",
    accent: "#ff6a2b",
  },
  {
    id: "harness",
    short: "Harness",
    index: "02",
    title: "Claude Agentic Harness",
    kicker: "Open source · Engineering time",
    description:
      "Code review eats engineering hours. I built a system of 10 Claude Code agents that runs a full review loop from one command, routes each task to the right agent and model, and spends tokens in proportion to risk, so engineers spend their time on design. It keeps per-repo lessons, harvests eval sets automatically and scores itself on recall and precision, with tests covering the installer, budget governor and scorer.",
    features: [
      "10 Claude Code agents in agents/, each role in its own file",
      "Read-only reviewers, enforced through disallowedTools",
      "Installable as a Claude Code plugin with one command",
      "Full code-review loop from one command (skills/review-loop)",
      "Routes each task to the right agent and model",
      "Token spend sized by risk",
      "Per-repo lessons",
      "Recall and precision scorer",
      "Design notes in docs/DESIGN.md",
    ],
    why: "Beats a flat setup: each role lives in its own file, read-only is enforced rather than requested, and one command installs the lot.",
    tech: ["TypeScript", "Claude", "Evals"],
    github: "https://github.com/wilson-3097/claude-agentic-harness",
    githubLabel: "github.com/wilson-3097/claude-agentic-harness",
    ui: "tree",
    accent: "#1f7bff",
  },
  {
    id: "clickwright",
    short: "Clickwright",
    index: "03",
    title: "Clickwright",
    kicker: "Agentic analytics · 2nd place, Click-a-thon India 2026",
    description:
      "Agentic analytics from product specs. Going from a feature idea to trustworthy insight usually means hand-building tables and queries. With a team of three I built the backend of Clickwright, a three-agent system that turns a product spec into live ClickHouse tables and cited insights, with human approval before any irreversible change. A seven-layer correctness stack (SQL guard, citation check, Wilson confidence intervals, execution-backed verification) and full Langfuse tracing keep the answers trustworthy. It placed 2nd at Click-a-thon India 2026.",
    features: [
      "Three-agent system",
      "From spec to live ClickHouse tables",
      "Cited product insights",
      "Human approval before irreversible changes",
      "Seven-layer correctness stack",
      "Every LLM call traced in Langfuse",
    ],
    tech: ["TypeScript", "ClickHouse", "Langfuse", "Gemini", "Claude", "React"],
    github: "https://github.com/wilson-3097/Clickwright",
    githubLabel: "github.com/wilson-3097/Clickwright",
    ui: "pipeline",
    accent: "#e0457b",
  },
  {
    id: "assistant",
    short: "Assistant",
    index: "04",
    title: "One AI assistant across products",
    kicker: "Toddle · In progress",
    description:
      "Teachers still move between products to finish related tasks. I am building a centralised AI assistant that connects agents across Curriculum Design Assistant, Curriculum Insights, Curriculum Publishing and Student Plans, so work that spans products is carried out end to end in one place.",
    features: [
      "Agents connected across product modules",
      "Related tasks carried out end to end",
      "Four products behind one assistant",
    ],
    tech: [],
    ui: "hub",
    accent: "#0fb27a",
  },
  {
    id: "toddle",
    short: "Backend",
    index: "05",
    title: "Toddle backend platform",
    kicker: "Toddle · Lead",
    description:
      "Every product teachers rely on sits on a backend I architect: weekly planners, unit planning, Planning Insights and more. I lead the complete backend across 12 modules and run the database work, complex scripts and zero-downtime migrations, so products keep changing while teachers keep teaching.",
    features: [
      "Weekly planners, unit planning, Planning Insights and more",
      "Complete backend for 12 modules",
      "Own 4 products end to end",
      "Zero-downtime database migrations",
    ],
    tech: [],
    ui: "stack",
    accent: "#0a8fb0",
  },
];

export type Sub = { title: string; place: string; when: string; bullets: string[] };
export type Stop = { when: string; year?: string; title: string; place: string; bullets: string[]; subs?: Sub[]; kind: "work" };

// Chronological by start date: education and experience as one path.
export const TIMELINE: Stop[] = [
  {
    when: "Apr 2020 – Oct 2020",
    year: "2020",
    title: "Where it started",
    place: "",
    bullets: [],
    subs: [
      {
        title: "SDE Intern",
        place: "Intellify · Delhi",
        when: "Apr – Jul 2020",
        bullets: ["Designed and built APIs alongside the backend team.", "Shipped and managed code on Heroku and AWS."],
      },
      {
        title: "Backend Intern",
        place: "Green Turtle Gaming Technologies · Remote",
        when: "May – Oct 2020",
        bullets: ["Built the real-time backend of a multiplayer Rummy game: gameplay logic, tables, matchmaking and move validation.", "Made a project multi-lingual with the Google Translate API."],
      },
      {
        title: "Back End Developer (internship)",
        place: "Hashtaglearn · Bengaluru",
        when: "Aug – Oct 2020",
        bullets: ["First backend developer at the startup: built the Django REST backend from scratch.", "Built login and signup on AWS Cognito, the classroom feature and the first version of the app."],
      },
    ],
    kind: "work",
  },
  {
    when: "Jan 2021 – Jun 2021",
    year: "2021",
    title: "SDE Intern",
    place: "Toddle - Your Teaching Partner · Bengaluru",
    bullets: ["Built the MYP projects backend: APIs and the scheduling engine.", "Managed Sentry issues for the team.", "Ran data porting and smaller-scale migrations."],
    kind: "work",
  },
  {
    when: "Jul 2021 – Jun 2024",
    year: "2021–24",
    title: "Software Engineer",
    place: "Toddle - Your Teaching Partner · Bengaluru",
    bullets: [
      "Owned the curriculum data behind 5+ product modules, kept consistent, backward compatible and migrated with zero downtime.",
      "Architected platform revamps: translation infrastructure for 10+ languages, a class planner redesign and a flexible course structure system.",
      "Automated releases with GitHub Actions and Slack alerts, so deployments broke less often.",
    ],
    kind: "work",
  },
  {
    when: "Jul 2024 – Jun 2026",
    title: "Senior Software Engineer",
    place: "Toddle - Your Teaching Partner · Bengaluru",
    bullets: [
      "Sole engineer on Curriculum Design Assistant: multi-week plans in minutes instead of hours, 90% less planning effort across thousands of schools.",
      "Led delivery for Curriculum Insights and Curriculum Publishing.",
      "Set up Temporal workflow orchestration and built developer utilities that sped up the whole team.",
    ],
    kind: "work",
  },
  {
    when: "Jul 2026 – Present",
    title: "Lead Software Engineer",
    place: "Toddle - Your Teaching Partner · Bengaluru",
    bullets: [
      "Architect the backend behind weekly planners, unit planning, Planning Insights and more.",
      "Own 4 products end to end, from problem framing and architecture to delivery, and lead the backend for a team across 12 modules.",
      "Run database migrations and complex scripts with zero downtime, so products change while teachers keep teaching.",
      "Building one AI assistant that connects agents across product modules.",
    ],
    kind: "work",
  },
];

export type Achievement = {
  label: string;
  caption: string;
  detail: string;
  value: number;
  suffix: string;
  logo: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    label: "Click-a-thon India 2026",
    caption: "2nd place: Clickwright, from spec to cited insight",
    detail: "Team of three",
    value: 2,
    suffix: "nd",
    logo: "clickhouse",
  },
  {
    label: "Teacher planning effort",
    caption: "Cut by Curriculum Design Assistant",
    detail: "Hours handed back to teachers across thousands of schools",
    value: 90,
    suffix: "%",
    logo: "agent",
  },
  {
    label: "Claude Code agents",
    caption: "Open-source Claude Agentic Harness",
    detail: "One command runs the full review loop, freeing engineers for design",
    value: 10,
    suffix: "",
    logo: "claude",
  },
];
