// Product descriptions in Wilson's own words (15 Dec 2026). They replace the draft sentences in shared/content.ts, which is read-only.
const SENTENCE: Record<string, string> = {
  publishing: "Lets a school show what it will teach this year: its courses, the units in each and the subjects they cover.",
  insights: "Subject, grade, department, course and student views, with insights on coverage across units, assignments and portfolios.",
  plans: "Plans that build up students who are struggling in an area or have a disability.",
  kaamkosh: "A voice-first app for independent technicians and service centers to record their work, with a community that helps them and conversational analytics.",
};
export const sentenceFor = (id: string, fallback: string): string => SENTENCE[id] ?? fallback;

// Extra fact lines shown before a panel's own chips (Wilson's words, 16 Dec 2026).
const FACTS: Record<string, string[]> = { kaamkosh: ["Work recorded by voice", "A community for technicians", "Conversational analytics"] };
export const factsFor = (id: string): string[] => FACTS[id] ?? [];
