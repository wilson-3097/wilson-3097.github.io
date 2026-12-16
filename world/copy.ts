// Product descriptions in Wilson's own words (15 Dec 2026). They replace the draft sentences in shared/content.ts, which is read-only.
const SENTENCE: Record<string, string> = {
  publishing: "Lets a school show what it will teach this year: its courses, the units in each and the subjects they cover.",
  insights: "Subject, grade, department, course and student views, with insights on coverage across units, assignments and portfolios.",
  plans: "Plans that build up students who are struggling in an area or have a disability.",
};
export const sentenceFor = (id: string, fallback: string): string => SENTENCE[id] ?? fallback;
