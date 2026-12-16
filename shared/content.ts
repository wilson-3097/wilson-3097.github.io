// Every string and list the four options use. Facts only from the spec (D.0 to D.4) and portfolio-talking/src/lib/data.ts.
// `draft: true` marks copy the spec marks DRAFT (no source sentence in data.ts). Nothing here is invented.
// The phone number from data.ts is deliberately absent (it is on the resume).

export const PROFILE = {
  name: 'Wilson Patro', first: 'Wilson', initials: 'WP', role: 'Lead Software Engineer', employer: 'Toddle', location: 'Bengaluru, India',
  email: 'wilson.p3097@gmail.com', emailHref: 'mailto:wilson.p3097@gmail.com',
  github: 'https://github.com/wilson-3097', githubLabel: 'github.com/wilson-3097',
  linkedin: 'https://www.linkedin.com/in/wilson3097', linkedinLabel: 'linkedin.com/in/wilson3097',
  resume: '../shared/assets/Wilson-Patro-Resume.pdf',
  quote: 'Systems that give people their time back for the work only they can do.',
  introLine: 'Backend and AI products, built from scratch.',
  stippleAlt: 'Stippled portrait of Wilson Patro',
} as const;

/** Facts line (chips or a sentence, per option). */
export const FACTS = ['6 years', '4 products owned', '12 backend modules'] as const;
export const FACTS_LINE = '6 years, 4 products owned, 12 backend modules';

export interface Sub { title: string; place: string; when: string; bullets: string[] }
export interface Stop { when: string; year?: string; title: string; place: string; bullets: string[]; subs?: Sub[] }

/** The five stops from data.ts TIMELINE, in order. Nothing added or shortened. */
export const TIMELINE: Stop[] = [
  { when: 'Apr 2020 – Oct 2020', year: '2020', title: 'Where it started', place: '', bullets: [], subs: [
    { title: 'SDE Intern', place: 'Intellify, Delhi', when: 'Apr – Jul 2020', bullets: ['Designed and built APIs alongside the backend team.', 'Shipped and managed code on Heroku and AWS.'] },
    { title: 'Backend Intern', place: 'Green Turtle Gaming Technologies, Remote', when: 'May – Oct 2020', bullets: ['Built the real-time backend of a multiplayer Rummy game: gameplay logic, tables, matchmaking and move validation.', 'Made a project multi-lingual with the Google Translate API.'] },
    { title: 'Back End Developer (internship)', place: 'Hashtaglearn, Bengaluru', when: 'Aug – Oct 2020', bullets: ['First backend developer at the startup: built the Django REST backend from scratch.', 'Built login and signup on AWS Cognito, the classroom feature and the first version of the app.'] },
  ] },
  { when: 'Jan 2021 – Jun 2021', year: '2021', title: 'SDE Intern', place: 'Toddle - Your Teaching Partner, Bengaluru', bullets: ['Built the MYP projects backend: APIs and the scheduling engine.', 'Managed Sentry issues for the team.', 'Ran data porting and smaller-scale migrations.'] },
  { when: 'Jul 2021 – Jun 2024', year: '2021–24', title: 'Software Engineer', place: 'Toddle - Your Teaching Partner, Bengaluru', bullets: [
    'Owned the curriculum data behind 5+ product modules, kept consistent, backward compatible and migrated with zero downtime.',
    'Architected platform revamps: translation infrastructure for 10+ languages, a class planner redesign and a flexible course structure system.',
    'Automated releases with GitHub Actions and Slack alerts, so deployments broke less often.'] },
  { when: 'Jul 2024 – Jun 2026', title: 'Senior Software Engineer', place: 'Toddle - Your Teaching Partner, Bengaluru', bullets: [
    'Sole engineer on Curriculum Design Assistant: multi-week plans in minutes instead of hours, 90% less planning effort across thousands of schools.',
    'Led delivery for Curriculum Insights and Curriculum Publishing.',
    'Set up Temporal workflow orchestration and built developer utilities that sped up the whole team.'] },
  { when: 'Jul 2026 – Present', title: 'Lead Software Engineer', place: 'Toddle - Your Teaching Partner, Bengaluru', bullets: [
    'Architect the backend behind weekly planners, unit planning, Planning Insights and more.',
    'Own 4 products end to end, from problem framing and architecture to delivery, and lead the backend for a team across 12 modules.',
    'Run database migrations and complex scripts with zero downtime, so products change while teachers keep teaching.',
    'Building one AI assistant that connects agents across product modules.'] },
];

export type Group = 'AI' | 'Backend' | 'Data' | 'Cloud' | 'Leadership';
export interface Skill { name: string; group: Group; tier: 1 | 2 | 3; detail?: string }
export const TIERS = [
  { tier: 1, label: 'Core', note: 'What I lead with' },
  { tier: 2, label: 'Daily tools', note: 'What I reach for every week' },
  { tier: 3, label: 'Also', note: 'Comfortable with' },
] as const;
export const SKILLS: Skill[] = [
  { tier: 1, group: 'AI', name: 'LLM agents and multi-agent orchestration', detail: "Built a 10-agent Claude Code review loop and Clickwright's three-agent system; now connecting agents across Toddle's product modules." },
  { tier: 1, group: 'Backend', name: 'TypeScript', detail: 'The language of the Claude Agentic Harness and Clickwright.' },
  { tier: 1, group: 'Backend', name: 'Node.js', detail: 'Core of my backend stack, paired with TypeScript.' },
  { tier: 1, group: 'Data', name: 'PostgreSQL', detail: 'Complex scripts and zero-downtime migrations across 12 modules.' },
  { tier: 1, group: 'Backend', name: 'Temporal', detail: 'Set up Temporal workflow orchestration at Toddle and built developer utility libraries that sped up team adoption.' },
  { tier: 1, group: 'Backend', name: 'System design', detail: 'Architected platform revamps: translation for 10+ languages, a class planner redesign and a flexible course structure system.' },
  { tier: 2, group: 'AI', name: 'Claude, Gemini and OpenAI APIs', detail: "Claude and Gemini APIs power Clickwright; the OpenAI API is also in my stack." },
  { tier: 2, group: 'AI', name: 'Langfuse', detail: 'Traced every LLM call in Clickwright.' },
  { tier: 2, group: 'AI', name: 'Evals', detail: 'Built automatic eval-set harvesting and a recall and precision scorer for the Harness.' },
  { tier: 2, group: 'Data', name: 'ClickHouse', detail: 'Clickwright turns a feature spec into live ClickHouse tables.' },
  { tier: 2, group: 'Cloud', name: 'Docker', detail: 'Containers in my everyday toolkit.' },
  { tier: 2, group: 'Cloud', name: 'AWS', detail: 'AWS S3 and Lambda.' },
  ...(['Python', 'SQL', 'REST and GraphQL', 'CI/CD'] as const).map((name) => ({ tier: 3 as const, group: 'Backend' as const, name })),
  ...(['Team leadership', 'Technical roadmaps'] as const).map((name) => ({ tier: 3 as const, group: 'Leadership' as const, name })),
];

/** Long-form project text from data.ts (the panels below are the short form). Per-project colours are dropped (spec B.2). */
export const PROJECTS = [
  { id: 'cda', title: 'Curriculum Design Assistant', kicker: 'Toddle, AI unit planning tool',
    description: 'Planning a unit used to take a teacher hours. I designed and built, as the sole engineer, an AI unit planning tool that generates multi-week curriculum flows in minutes, cutting planning effort by 90% across thousands of schools. The hours saved go back into teaching and creativity.',
    features: ['Hours of planning down to minutes', '90% less planning effort', 'Thousands of schools', 'Sole engineer, end to end'] },
  { id: 'harness', title: 'Claude Agentic Harness', kicker: 'Open source, Engineering time',
    description: 'Code review eats engineering hours. I built a system of 10 Claude Code agents that runs a full review loop from one command, routes each task to the right agent and model, and spends tokens in proportion to risk, so engineers spend their time on design. It keeps per-repo lessons, harvests eval sets automatically and scores itself on recall and precision, with tests covering the installer, budget governor and scorer.',
    features: ['10 Claude Code agents in agents/, each role in its own file', 'Read-only reviewers, enforced through disallowedTools', 'Installable as a Claude Code plugin with one command', 'Full code-review loop from one command (skills/review-loop)', 'Routes each task to the right agent and model', 'Token spend sized by risk', 'Per-repo lessons', 'Recall and precision scorer', 'Design notes in docs/DESIGN.md'],
    why: 'Beats a flat setup: each role lives in its own file, read-only is enforced rather than requested, and one command installs the lot.',
    github: 'https://github.com/wilson-3097/claude-agentic-harness', githubLabel: 'github.com/wilson-3097/claude-agentic-harness' },
  { id: 'clickwright', title: 'Clickwright', kicker: 'Agentic analytics, 2nd place, Click-a-thon India 2026',
    description: 'Agentic analytics from product specs. Going from a feature idea to trustworthy insight usually means hand-building tables and queries. With a team of three I built the backend of Clickwright, a three-agent system that turns a product spec into live ClickHouse tables and cited insights, with human approval before any irreversible change. A seven-layer correctness stack (SQL guard, citation check, Wilson confidence intervals, execution-backed verification) and full Langfuse tracing keep the answers trustworthy. It placed 2nd at Click-a-thon India 2026.',
    features: ['Three-agent system', 'From spec to live ClickHouse tables', 'Cited product insights', 'Human approval before irreversible changes', 'Seven-layer correctness stack', 'Every LLM call traced in Langfuse'],
    github: 'https://github.com/wilson-3097/Clickwright', githubLabel: 'github.com/wilson-3097/Clickwright' },
  { id: 'assistant', title: 'One AI assistant across products', kicker: 'Toddle, In progress',
    description: 'Teachers still move between products to finish related tasks. I am building a centralised AI assistant that connects agents across Curriculum Design Assistant, Curriculum Insights, Curriculum Publishing and Student Plans, so work that spans products is carried out end to end in one place.',
    features: ['Agents connected across product modules', 'Related tasks carried out end to end', 'Four products behind one assistant'] },
  { id: 'toddle', title: 'Toddle backend platform', kicker: 'Toddle, Lead',
    description: 'Every product teachers rely on sits on a backend I architect: weekly planners, unit planning, Planning Insights and more. I lead the complete backend across 12 modules and run the database work, complex scripts and zero-downtime migrations, so products keep changing while teachers keep teaching.',
    features: ['Weekly planners, unit planning, Planning Insights and more', 'Complete backend for 12 modules', 'Own 4 products end to end', 'Zero-downtime database migrations'] },
] as const;

export interface Achievement { numeral: string; line1: string; line2: string }
export const ACHIEVEMENTS: Achievement[] = [
  { numeral: '2nd', line1: 'Click-a-thon India 2026', line2: 'Clickwright, from spec to cited insight. Team of three.' },
  { numeral: 'Top 15', line1: 'KaamKosh, Scaler x Wispr Flow voice hackathon', line2: 'Selected from 1 lakh+ participants and 5000+ teams.' },
  { numeral: '90%', line1: 'Less teacher planning effort', line2: 'Curriculum Design Assistant, across thousands of schools.' },
  { numeral: '10', line1: 'Claude Code agents', line2: 'Open-source Claude Agentic Harness. One command runs the full review loop.' },
];

export const CONTACT = {
  heading: "Let's build something that gives time back.",
  lede: 'Systems that give people their time back for the work only they can do.',
  location: 'Bengaluru, India',
  actions: [
    { label: 'Email Wilson', href: 'mailto:wilson.p3097@gmail.com', primary: true },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/wilson3097' },
    { label: 'GitHub', href: 'https://github.com/wilson-3097' },
    { label: 'Résumé', href: '../shared/assets/Wilson-Patro-Resume.pdf' },
  ],
  labels: { linkedin: 'linkedin.com/in/wilson3097', github: 'github.com/wilson-3097', email: 'wilson.p3097@gmail.com' },
} as const;

export interface Panel { id: string; title: string; kicker: string; sentence: string; chips: string[]; link?: { href: string; label: string }; draft?: boolean }
/** The seven accordion panels (D.0.2), in order. `draft` = the spec marks the sentence DRAFT. */
export const PANELS: Panel[] = [
  { id: 'cda', title: 'Curriculum Design Assistant', kicker: 'Toddle, AI unit planning tool', sentence: 'Multi-week curriculum flows in minutes instead of hours. Designed and built as the sole engineer.', chips: ['90% less planning effort', 'Thousands of schools'] },
  { id: 'insights', title: 'Curriculum Insights', kicker: 'Toddle', sentence: 'Led delivery. One of the four products I own end to end.', chips: ['Led delivery'], draft: true },
  { id: 'publishing', title: 'Curriculum Publishing', kicker: 'Toddle', sentence: 'Led delivery. One of the four products I own end to end.', chips: ['Led delivery'], draft: true },
  { id: 'plans', title: 'Student Plans', kicker: 'Toddle', sentence: 'One of the four products I own end to end, from problem framing and architecture to delivery.', chips: ['Owned end to end'], draft: true },
  { id: 'clickwright', title: 'Clickwright', kicker: 'Agentic analytics, 2nd place, Click-a-thon India 2026', sentence: 'A three-agent system that turns a product spec into live ClickHouse tables and cited insights, with human approval before any irreversible change.', chips: ['Seven-layer correctness stack', 'Every LLM call traced in Langfuse'], link: { href: 'https://github.com/wilson-3097/Clickwright', label: 'github.com/wilson-3097/Clickwright' } },
  { id: 'harness', title: 'Claude Agentic Harness', kicker: 'Open source', sentence: '10 Claude Code agents run a full code-review loop from one command and spend tokens in proportion to risk.', chips: ['Read-only reviewers', 'Recall and precision scorer'], link: { href: 'https://github.com/wilson-3097/claude-agentic-harness', label: 'github.com/wilson-3097/claude-agentic-harness' } },
  { id: 'kaamkosh', title: 'KaamKosh', kicker: 'Scaler x Wispr Flow voice hackathon', sentence: 'Selected in the top 15 of 1 lakh+ participants and 5000+ teams.', chips: ['Top 15 of 5000+ teams'] },
];

/** The four owned products as cards (own section): the first four panels. */
export const OWN_CARDS = PANELS.slice(0, 4);

export interface PlaceCopy {
  id: string;           // section id (D.0.1): hero own story work system path skills proof contact
  name: string;         // the place name, written to the live region and the wayfinding
  nav?: string;         // nav label where the spec gives one
  h?: string;           // h1 or h2 text
  lede?: string; text?: string; caption?: string; numeral?: string; hint?: string; button?: string;
  actions?: string[]; facts?: string[]; labels?: string[]; extra?: Record<string, string | string[]>;
}
export interface OptionCopy {
  n: 1 | 2 | 3 | 4; slug: string; name: string; idea: string; camera: string; surface: string; face: 'face' | 'no face';
  walk: { next: Record<string, string>; back: Record<string, string> };   // by place id: label of the forward / back control while on that place
  places: PlaceCopy[];
}

const STORY_TEXT = 'Curriculum Design Assistant generates multi-week curriculum flows in minutes. I designed and built it as the sole engineer. The hours saved go back into teaching and creativity.';
const BACKEND_TEXT = 'I lead the complete backend across 12 modules and run the database work: complex scripts and zero-downtime migrations, so products keep changing while teachers keep teaching.';
const BACKEND_PLATES = ['One AI assistant, in progress', '4 products', '12 backend modules', 'Temporal workflow orchestration', 'PostgreSQL data layer, zero-downtime migrations'];
const STORY_CAPTION = 'less planning effort, across thousands of schools';
const CONTACT_PLACE = (name: string, extra?: Record<string, string | string[]>): PlaceCopy => ({ id: 'contact', name, h: CONTACT.heading, lede: CONTACT.lede, actions: CONTACT.actions.map((a) => a.label), extra: { location: CONTACT.location, ...extra } });
const OWN_LEDE = 'From problem framing and architecture to delivery, on a backend I lead across 12 modules.';
const HERO_LEDE = "I'm Wilson Patro, Lead Software Engineer at Toddle. Six years of backend and AI products, built from scratch.";

export const OPTIONS: Record<1 | 2 | 3 | 4, OptionCopy> = {
  1: { n: 1, slug: 'option-1', name: 'Resolution', idea: 'One system seen at every scale, from the engineer down to a row of data.', camera: 'Wide-angle push-in', surface: 'Paper, two night places', face: 'face',
    walk: { next: { hero: 'Go deeper: products', own: 'Go deeper: the feature', story: 'Go deeper: the work', work: 'Go deeper: the backend', system: 'Go deeper: the history', path: 'Go deeper: the tools', skills: 'Go deeper: the record', proof: 'Pull back out' }, back: { default: 'Back out' } },
    places: [
      { id: 'hero', name: 'The engineer', h: 'Systems that give people time back.', lede: HERO_LEDE, actions: ['Go deeper', 'Résumé'] },
      { id: 'own', name: 'The products', nav: 'About', h: 'Four products, owned end to end.', lede: OWN_LEDE, facts: [...FACTS] },
      { id: 'story', name: 'The feature', h: 'Hours of planning, down to minutes.', numeral: '90%', caption: STORY_CAPTION, text: STORY_TEXT, labels: ['Before: hours', 'After: minutes'] },
      { id: 'work', name: 'The builds', nav: 'Work', h: 'The work, panel by panel.', extra: { chip: 'Underneath all of it: one backend' } },
      { id: 'system', name: 'The backend', h: 'One backend under every product.', text: BACKEND_TEXT, labels: BACKEND_PLATES },
      { id: 'path', name: 'The history', nav: 'Experience', h: 'Six years, one direction.' },
      { id: 'skills', name: 'The tools', nav: 'Skills', h: 'What I reach for.', hint: 'Move across the space to lay them out.', button: 'Scatter' },
      { id: 'proof', name: 'The record', nav: 'Achievements', h: 'Proof, in numbers.' },
      CONTACT_PLACE('The person'),
    ] },
  2: { n: 2, slug: 'option-2', name: 'Workstation', idea: 'A desk at night, and the screen on it: you go into the screen and move between its apps.', camera: 'Walkthrough fly-through', surface: 'Night throughout', face: 'face',
    walk: { next: { hero: 'Open the terminal', own: 'Open the browser', story: 'Open the switcher', work: 'Open the inspector', system: 'Open the terminal', path: 'Open the editor', skills: 'Open notifications', proof: 'Write a message' }, back: { default: 'Back to the switcher', contact: 'Back to the desk' } },
    places: [
      { id: 'hero', name: 'Lock screen', h: 'Backend and AI products, built from scratch.', lede: "I'm Wilson Patro, Lead Software Engineer at Toddle. I own four products and lead the backend across 12 modules.", actions: ['Step inside', 'Résumé'] },
      { id: 'own', name: 'Launcher', nav: 'About', h: 'Four products, owned end to end.', lede: FACTS_LINE },
      { id: 'story', name: 'Browser', h: 'Hours of planning, down to minutes.', numeral: '90%', caption: STORY_CAPTION, text: STORY_TEXT, extra: { tab: 'Curriculum Design Assistant' } },
      { id: 'work', name: 'Switcher', nav: 'Work', h: 'Open any window.' },
      { id: 'system', name: 'Inspector', h: 'Clickwright, taken apart.', text: 'With a team of three I built the backend: a three-agent system that turns a product spec into live ClickHouse tables and cited insights.',
        labels: ['Product spec', 'Three agents', 'Human approval before any irreversible change', 'Seven-layer correctness stack: SQL guard, citation check, Wilson confidence intervals, execution-backed verification', 'Live ClickHouse tables', 'Cited insights', 'Every LLM call traced in Langfuse'], extra: { chip: '2nd place, Click-a-thon India 2026' } },
      { id: 'path', name: 'Terminal', nav: 'Experience', h: 'Six years, one direction.' },
      { id: 'skills', name: 'Editor', nav: 'Skills', h: 'What I reach for.', labels: ['core', 'daily tools', 'also'] },
      { id: 'proof', name: 'Notifications', nav: 'Achievements', h: 'Proof, in numbers.', hint: 'Move across the space.', button: 'Scatter' },
      CONTACT_PLACE('New message'),
    ] },
  3: { n: 3, slug: 'option-3', name: 'Stack Dive', idea: 'The layers of a backend, entered from above and fallen through.', camera: 'Zoom through the UI', surface: 'Paper drafting sheet, night at the bottom', face: 'no face',
    walk: { next: { hero: 'Drop in', own: 'Drop to the request', story: 'Drop to services', work: 'Drop to the cross-section', system: 'Drop to workflows', path: 'Drop to data', skills: 'Drop to records', proof: 'Drop to bedrock' }, back: { default: 'Climb to services', contact: 'Back to the surface' } },
    places: [
      { id: 'hero', name: 'Above the stack', h: 'Four products. Twelve modules. One backend.', lede: HERO_LEDE, actions: ['Drop in', 'Résumé'] },
      { id: 'own', name: 'Products', nav: 'About', h: 'Four products, owned end to end.', facts: [...FACTS] },
      { id: 'story', name: 'One request', h: 'Hours of planning, down to minutes.', caption: '90% less planning effort', text: STORY_TEXT, extra: { gridLabel: '90 of 100 squares removed' } },
      { id: 'work', name: 'Services', nav: 'Work', h: 'Seven builds.', hint: 'Move across the sheet.', button: 'Scatter' },
      { id: 'system', name: 'Cross-section', h: 'One backend under every product.', labels: BACKEND_PLATES },
      { id: 'path', name: 'Workflows', nav: 'Experience', h: 'Six years, one direction.' },
      { id: 'skills', name: 'Data', nav: 'Skills', h: 'Bill of materials.', labels: ['Skill', 'Tier', 'Used for'] },
      { id: 'proof', name: 'Records', nav: 'Achievements', h: 'Proof, in numbers.' },
      { ...CONTACT_PLACE('Bedrock', { rows: ['Name, Wilson Patro', 'Role, Lead Software Engineer, Toddle', 'Location, Bengaluru, India', 'Email, wilson.p3097@gmail.com'] }), actions: [...CONTACT.actions.map((a) => a.label), 'Back to the surface'] },
    ] },
  4: { n: 4, slug: 'option-4', name: 'Pipeline', idea: 'A code-to-product pipeline: one artifact rides the rail and is rebuilt at each station.', camera: 'Particle morph on a sideways track', surface: 'Paper and night alternating', face: 'face',
    walk: { next: { hero: 'Run next stage: build', own: 'Run next stage: diff', story: 'Run next stage: build', work: 'Run next stage: history', path: 'Run next stage: dependencies', skills: 'Run next stage: checks', proof: 'Run next stage: ship' }, back: { default: 'Previous stage' } },
    places: [
      { id: 'hero', name: 'Author', h: "I build the systems teachers plan with.", lede: "I'm Wilson Patro, Lead Software Engineer at Toddle. Six years, four products owned, a backend of 12 modules.", actions: ['Run the pipeline', 'Résumé'] },
      { id: 'own', name: 'Source', nav: 'About', h: 'Four products, owned end to end.', hint: 'Move to lay the tiles.', button: 'Scatter' },
      { id: 'story', name: 'Diff', h: 'Hours of planning, down to minutes.', caption: STORY_CAPTION,
        labels: ['Unit idea, from a teacher', 'Week 1', 'Week 2', 'Week 3', 'Week 4', 'Plan ready, in minutes', 'Sole engineer, end to end'], extra: { diffOld: 'hours of planning', diffNew: 'minutes' } },
      { id: 'work', name: 'Build', nav: 'Work', h: 'The work, tile by tile.' },
      { id: 'path', name: 'History', nav: 'Experience', h: 'Six years, one direction.' },
      { id: 'skills', name: 'Dependencies', nav: 'Skills', h: 'What I reach for.' },
      { id: 'proof', name: 'Checks', nav: 'Achievements', h: 'Proof, in numbers.' },
      CONTACT_PLACE('Ship'),
    ] },
};

/** Words the illustrative artwork may show (rule 10). */
export const ILLUS_WORDS = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Unit idea', 'Plan ready', 'Spec', 'Approve', 'Published', 'review-loop', 'Top 15', 'Illustrative'] as const;
