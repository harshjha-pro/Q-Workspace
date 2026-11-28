import type { CoverArt, Episode, LearningPath } from "@/lib/types";

// Prototype catalogue. Every statistic is sample data labelled as such, so nothing invented
// is presented as a real cited fact (plan §7.5). Resources are fictional titles.

const SAMPLE_SOURCE = "Sample data (prototype)";

type Seed = {
  id: string;
  title: string;
  channelId: string;
  topic: string;
  durationMin: number;
  publishedAt: string;
  cover: CoverArt;
  hostIds?: string[];
  guestIds?: string[];
  number?: number;
  views?: number;
  saves?: number;
  trending?: boolean;
  featured?: boolean;
  upcoming?: boolean;
  leadTakeaway?: string;
  about?: string;
};

/** Fills every section from a topic-neutral template so any episode page renders fully. */
function build(seed: Seed, overrides: Partial<Episode> = {}): Episode {
  const d = seed.durationMin * 60;
  const at = (f: number) => Math.round(d * f);
  const subject = seed.title;
  const base: Episode = {
    id: seed.id,
    number: seed.number,
    title: seed.title,
    channelId: seed.channelId,
    hostIds: seed.hostIds ?? [],
    guestIds: seed.guestIds ?? [],
    topic: seed.topic,
    durationMin: seed.durationMin,
    publishedAt: seed.publishedAt,
    cover: seed.cover,
    views: seed.views ?? 12000,
    saves: seed.saves ?? 840,
    trending: seed.trending,
    featured: seed.featured,
    upcoming: seed.upcoming,
    about:
      seed.about ??
      `A practical conversation about ${subject.toLowerCase()}: what the evidence says, what practitioners do, and how to apply it this week.`,
    learn: ["The core ideas in plain language", "What works in practice, with examples", "One small step to try this week"],
    leadTakeaway: seed.leadTakeaway ?? "Start small, measure honestly, and iterate.",
    summary: `This episode explores ${subject.toLowerCase()} through real examples and turns the discussion into steps you can act on.`,
    keyPoints: ["Define the real problem first", "Test ideas cheaply before scaling", "Use feedback to decide what to keep", "Build habits that compound"],
    takeaways: [
      { id: `${seed.id}-t1`, text: seed.leadTakeaway ?? "Start small, measure honestly, and iterate.", ts: at(0.18) },
      { id: `${seed.id}-t2`, text: "Feedback beats assumptions.", ts: at(0.46) },
      { id: `${seed.id}-t3`, text: "Consistency compounds over time.", ts: at(0.78) },
    ],
    chapters: [
      { start: 0, title: "Introduction", description: "Why this topic matters now." },
      { start: at(0.15), title: "The core idea", description: "The main argument in plain terms." },
      { start: at(0.4), title: "In practice", description: "Examples from the guests' own work." },
      { start: at(0.65), title: "Common mistakes", description: "What to avoid and why." },
      { start: at(0.85), title: "Final thoughts", description: "One thing to try this week." },
    ],
    themes: [
      { word: "Growth", weight: 3, tint: "blue" },
      { word: "Habits", weight: 2, tint: "blue" },
      { word: "Feedback", weight: 2, tint: "green" },
      { word: "Focus", weight: 2, tint: "purple" },
      { word: "Strategy", weight: 1, tint: "blue" },
      { word: "Learning", weight: 1, tint: "green" },
      { word: "Mindset", weight: 1, tint: "purple" },
    ],
    themeTitle: "Practical Growth",
    themeInsight: "The episode keeps returning to one idea: small, measured steps beat big, untested plans.",
    mindMap: {
      center: "Core Idea",
      nodes: [
        { label: "Problem", icon: "target", tint: "blue" },
        { label: "Evidence", icon: "chart", tint: "green" },
        { label: "Practice", icon: "check", tint: "orange" },
        { label: "Habits", icon: "repeat", tint: "green" },
        { label: "Mindset", icon: "brain", tint: "purple" },
      ],
    },
    conceptMap: { root: "Core Idea", children: ["Learn", "Apply", "Reflect"], result: "Lasting Change" },
    process: { steps: ["Learn", "Try", "Measure", "Adjust"] },
    terms: [
      { term: "Feedback loop", definition: "A cycle where results inform the next attempt.", ts: at(0.3) },
      { term: "Leading indicator", definition: "An early signal that predicts a later outcome.", ts: at(0.5) },
      { term: "Compounding", definition: "Small gains that build on each other over time.", ts: at(0.7) },
    ],
    stats: {
      key: { value: 64, suffix: "%", caption: "of listeners in the sample tried the episode's first step within a week.", source: SAMPLE_SOURCE, year: 2026 },
      bars: { title: "Key Data Insights", source: SAMPLE_SOURCE, year: 2026, data: [
        { label: "Tried it", value: 64 },
        { label: "Kept going", value: 48 },
        { label: "Shared it", value: 31 },
      ] },
      trend: { title: "Progress over time", value: "71%", caption: "reported steady progress after 8 weeks.", source: SAMPLE_SOURCE, year: 2026, points: [22, 30, 35, 44, 50, 57, 63, 71] },
    },
    resources: [
      { id: `${seed.id}-r1`, type: "book", title: "Small Steps, Big Change", by: "J. Rowan", description: "A short guide to building habits that last.", palette: "orange", icon: "book" },
      { id: `${seed.id}-r2`, type: "tool", title: "FocusBoard", by: "focusboard.example", description: "A simple board for weekly priorities.", palette: "blue", icon: "layout" },
      { id: `${seed.id}-r3`, type: "article", title: "Why Feedback Loops Work", by: "The Learning Review", description: "An accessible overview of the research.", palette: "slate", icon: "newspaper" },
    ],
    quotes: [
      { text: "You learn more from one honest test than from ten opinions.", speaker: "Guest", ts: at(0.33) },
      { text: "Progress is quiet until it isn't.", speaker: "Host", ts: at(0.72) },
    ],
    questions: ["Where should a beginner start?", "How do you know it is working?", "What is the most common mistake?"],
    guide: {
      title: "Step-by-Step Guide",
      sections: [
        { title: "1. Understand", items: ["Write down the problem in one sentence", "List what you already know"], tip: "Keep it short and specific." },
        { title: "2. Try", items: ["Pick one small experiment", "Run it for one week"], tip: "Small is fine. Small is the point." },
        { title: "3. Review", items: ["Note what changed", "Decide to keep, change or drop"], tip: "Be honest with the result." },
      ],
    },
    actionPlan: {
      title: "Put This Episode Into Practice",
      tasks: [
        { id: `${seed.id}-a1`, title: "Pick one idea to try", due: "2026-12-05", priority: "High" },
        { id: `${seed.id}-a2`, title: "Run it for a week", due: "2026-12-12", priority: "Medium" },
        { id: `${seed.id}-a3`, title: "Review and adjust", due: "2026-12-14", priority: "Low" },
      ],
    },
  };
  return { ...base, ...overrides };
}

// ---------- The fully authored episode from the designs ----------
const startupPlaybook = build(
  {
    id: "startup-playbook",
    number: 248,
    title: "The Startup Playbook",
    channelId: "founders-table",
    topic: "entrepreneurship",
    durationMin: 42,
    publishedAt: "2026-12-05",
    cover: { palette: "navy", icon: "mic", label: "The Startup Playbook" },
    hostIds: ["emma-lawson"],
    guestIds: ["mark-davis"],
    views: 48200,
    saves: 3900,
    featured: true,
    leadTakeaway: "Your first 100 customers matter more than followers.",
  },
  {
    about:
      "Learn the proven strategies to build, validate and grow a successful startup from industry experts. Emma and Mark walk through finding a real problem, testing an MVP and scaling only what works.",
    learn: ["Validate ideas with real customers", "Build a minimum viable product", "Scale sustainably"],
    summary:
      "This episode breaks down the key elements of startup success — from finding a real problem to building a scalable business.",
    keyPoints: [
      "Start with a real customer problem",
      "Validate ideas before scaling",
      "Focus on retention, not just growth",
      "Iterate based on feedback",
    ],
    takeaways: [
      { id: "sp-t1", text: "Your first 100 customers matter more than followers.", ts: 980 },
      { id: "sp-t2", text: "Validate, iterate and grow.", ts: 1580 },
      { id: "sp-t3", text: "Build a sustainable business.", ts: 2100 },
    ],
    chapters: [
      { start: 0, title: "Introduction", description: "Why startups fail and what to do differently." },
      { start: 272, title: "Finding a real problem", description: "Identify genuine customer pain." },
      { start: 615, title: "Building an MVP", description: "Test the core idea quickly." },
      { start: 980, title: "Customer validation", description: "Learn from early feedback." },
      { start: 1338, title: "Growth strategy", description: "Scale what works." },
      { start: 2045, title: "Final thoughts", description: "Iterate continuously." },
    ],
    themes: [
      { word: "Funding", weight: 2, tint: "blue" },
      { word: "Strategy", weight: 2, tint: "blue" },
      { word: "Product", weight: 2, tint: "blue" },
      { word: "Customers", weight: 2, tint: "blue" },
      { word: "Innovation", weight: 2, tint: "blue" },
      { word: "Market", weight: 1, tint: "green" },
      { word: "Technology", weight: 1, tint: "purple" },
      { word: "Validation", weight: 1, tint: "blue" },
      { word: "Leadership", weight: 1, tint: "green" },
    ],
    themeTitle: "Startup Growth",
    themeInsight: "The episode focuses on sustainable startup growth through customer validation and innovation.",
    mindMap: {
      center: "Startup Growth",
      nodes: [
        { label: "Marketing Strategy", icon: "chart", tint: "blue" },
        { label: "Customer Discovery", icon: "users", tint: "green" },
        { label: "Validation", icon: "shield", tint: "orange" },
        { label: "Business Model", icon: "landmark", tint: "green" },
        { label: "Product Market Fit", icon: "box", tint: "purple" },
      ],
    },
    conceptMap: { root: "Startup Growth", children: ["Product", "Marketing", "Sales"], result: "Growth Strategy" },
    process: { steps: ["Plan", "Build", "Launch", "Grow"] },
    terms: [
      { term: "Product-Market Fit", definition: "The point where a product meets real customer needs.", ts: 920 },
      { term: "Lean Startup", definition: "A methodology for building with less waste.", ts: 1125 },
      { term: "Growth Hacking", definition: "Creative ways to grow a user base quickly.", ts: 1330 },
      { term: "Unit Economics", definition: "The revenue and cost per customer.", ts: 1530 },
      { term: "Go-to-Market", definition: "How a product reaches its target customers.", ts: 1700 },
      { term: "MVP", definition: "A Minimum Viable Product to test your idea.", ts: 1875 },
      { term: "Customer Discovery", definition: "Learning about customer problems and needs.", ts: 2080 },
      { term: "Value Proposition", definition: "The unique value you offer to customers.", ts: 2245 },
    ],
    stats: {
      key: { value: 67, suffix: "%", caption: "of surveyed founders validated demand before scaling.", source: SAMPLE_SOURCE, year: 2026 },
      bars: { title: "Key Data Insights", source: SAMPLE_SOURCE, year: 2026, data: [
        { label: "Validation", value: 67 },
        { label: "MVP Testing", value: 51 },
        { label: "Customer Feedback", value: 37 },
      ] },
      trend: { title: "Startup Success Rate", value: "75%", caption: "of sampled startups that validated early were still operating after 3 years.", source: SAMPLE_SOURCE, year: 2026, points: [30, 38, 44, 50, 56, 62, 69, 75] },
    },
    resources: [
      { id: "sp-r1", type: "book", title: "The Lean Launch", by: "E. Rivers", description: "A must-read for validating ideas.", palette: "blue", icon: "book" },
      { id: "sp-r2", type: "book", title: "Zero to Customers", by: "M. Okafor", description: "Finding your first hundred customers.", palette: "orange", icon: "book" },
      { id: "sp-r3", type: "tool", title: "GrowthDesk CRM", by: "growthdesk.example", description: "Great for building and growing your audience.", palette: "orange", icon: "layout" },
      { id: "sp-r4", type: "website", title: "Founder Field Notes", by: "fieldnotes.example", description: "Free interview scripts and templates.", palette: "teal", icon: "globe" },
      { id: "sp-r5", type: "article", title: "The Future of Work", by: "Business Weekly (sample)", description: "Insights on new work models.", palette: "slate", icon: "newspaper" },
      { id: "sp-r6", type: "course", title: "Product Management Essentials", by: "OpenLearn (sample)", description: "Learn product strategy.", palette: "blue", icon: "graduation" },
    ],
    quotes: [
      { text: "Fall in love with the problem, not the solution.", speaker: "Emma Lawson", ts: 300 },
      { text: "If you can't find ten people who need it, you can't find ten thousand.", speaker: "Mark Davis", ts: 1010 },
      { text: "Growth that leaks is just expensive marketing.", speaker: "Mark Davis", ts: 1420 },
    ],
    questions: ["How do I know a problem is real?", "How small should an MVP be?", "When is it time to scale?"],
    guide: {
      title: "Startup Validation Guide",
      sections: [
        { title: "1. Research the Problem", items: ["Understand the target audience", "Analyze existing solutions"], tip: "Learn about the problem space and identify gaps." },
        { title: "2. Validate with Users", items: ["Conduct user interviews", "Collect and analyze feedback"], tip: "Talk to at least 5 potential users." },
        { title: "3. Test the Solution", items: ["Build a simple MVP", "Get feedback on the prototype"], tip: "Keep it simple and test early." },
        { title: "4. Review & Improve", items: ["Analyze results", "Iterate and improve"], tip: "Use insights to refine your idea." },
      ],
    },
    actionPlan: {
      title: "Validate My Podcast Idea",
      tasks: [
        { id: "sp-a1", title: "Interview 5 potential users", due: "2026-12-05", priority: "High" },
        { id: "sp-a2", title: "Test a simple solution", due: "2026-12-08", priority: "Medium" },
        { id: "sp-a3", title: "Review feedback", due: "2026-12-10", priority: "Low" },
        { id: "sp-a4", title: "Refine the idea", due: "2026-12-12", priority: "Medium" },
      ],
    },
  },
);

const seeds: Seed[] = [
  { id: "future-of-ai", title: "The Future of AI", channelId: "tech-today", topic: "ai", durationMin: 42, publishedAt: "2026-11-26", cover: { palette: "slate", icon: "mic" }, guestIds: ["daniel-kim"], trending: true, views: 96000, saves: 7200, leadTakeaway: "AI will augment human creativity, not replace it." },
  { id: "mindset-for-success", title: "Mindset for Success", channelId: "better-you", topic: "self-improvement", durationMin: 36, publishedAt: "2026-11-20", cover: { palette: "purple", icon: "brain" }, featured: true, leadTakeaway: "Your habits are votes for who you become." },
  { id: "psychology-of-decisions", number: 247, title: "The Psychology of Decisions", channelId: "mind-matters", topic: "psychology", durationMin: 42, publishedAt: "2026-11-18", cover: { palette: "sunset", icon: "mic" }, guestIds: ["elena-brooks"], featured: true, leadTakeaway: "Great decisions come from diverse perspectives." },
  { id: "successful-startup-2026", title: "Building a Successful Startup in 2026", channelId: "founders-table", topic: "entrepreneurship", durationMin: 32, publishedAt: "2026-11-15", cover: { palette: "orange", icon: "rocket" }, guestIds: ["alex-morgan"], featured: true },
  { id: "entrepreneurial-mindset", title: "The Entrepreneurial Mindset", channelId: "founders-table", topic: "entrepreneurship", durationMin: 32, publishedAt: "2026-10-02", cover: { palette: "forest", icon: "sprout" } },
  { id: "validating-your-idea", title: "Validating Your Idea", channelId: "founders-table", topic: "entrepreneurship", durationMin: 28, publishedAt: "2026-10-09", cover: { palette: "blue", icon: "target" } },
  { id: "business-plan", title: "Building a Business Plan", channelId: "founders-table", topic: "entrepreneurship", durationMin: 30, publishedAt: "2026-10-16", cover: { palette: "teal", icon: "clipboard" } },
  { id: "ai-in-education", title: "The Future of AI in Education", channelId: "tech-today", topic: "ai", durationMin: 42, publishedAt: "2026-11-02", cover: { palette: "slate", icon: "mic" } },
  { id: "healthy-mind", title: "Healthy Mind, Healthy Life", channelId: "wellness-podcast", topic: "health", durationMin: 38, publishedAt: "2026-11-08", cover: { palette: "blue", icon: "bot" }, leadTakeaway: "Small daily changes create lasting impact." },
  { id: "climate-solutions", title: "Climate Solutions That Work", channelId: "our-planet", topic: "science", durationMin: 44, publishedAt: "2026-11-01", cover: { palette: "teal", icon: "leaf" } },
  { id: "psychology-of-change", title: "The Psychology of Change", channelId: "mind-matters", topic: "psychology", durationMin: 48, publishedAt: "2026-11-12", cover: { palette: "pink", icon: "brain" } },
  { id: "innovation-healthcare", title: "Innovation in Healthcare", channelId: "tech-today", topic: "health", durationMin: 52, publishedAt: "2026-11-08", cover: { palette: "blue", icon: "stethoscope" } },
  { id: "economics-changing-world", title: "Economics for a Changing World", channelId: "daily-brief", topic: "finance", durationMin: 45, publishedAt: "2026-11-05", cover: { palette: "navy", icon: "chart" }, leadTakeaway: "Sustainable growth requires long-term thinking." },
  { id: "science-of-happiness", title: "The Science of Happiness", channelId: "wellness-podcast", topic: "health", durationMin: 40, publishedAt: "2026-11-02", cover: { palette: "sunset", icon: "smile" } },
  { id: "better-habits", title: "Building Better Habits", channelId: "better-you", topic: "self-improvement", durationMin: 12, publishedAt: "2026-11-24", cover: { palette: "sunset", icon: "flame" } },
  { id: "micro-habits", title: "The Power of Micro Habits", channelId: "mind-matters", topic: "self-improvement", durationMin: 34, publishedAt: "2026-11-12", cover: { palette: "blue", icon: "sprout" }, leadTakeaway: "Start small, think big." },
  { id: "climate-action-now", title: "Climate Action Now", channelId: "our-planet", topic: "science", durationMin: 39, publishedAt: "2026-11-10", cover: { palette: "teal", icon: "wind" }, leadTakeaway: "Individual actions make a difference." },
  { id: "digital-wellbeing", title: "Digital Wellbeing", channelId: "mindful-tech", topic: "health", durationMin: 40, publishedAt: "2026-11-24", cover: { palette: "forest", icon: "phone" }, leadTakeaway: "Set boundaries for a healthier you." },
  { id: "ai-productivity", title: "The AI Productivity Revolution", channelId: "tech-today", topic: "ai", durationMin: 42, publishedAt: "2026-11-28", cover: { palette: "navy", icon: "sparkles" }, guestIds: ["sarah-chen"], leadTakeaway: "AI tools can enhance productivity without replacing human creativity." },
  { id: "future-of-work", title: "The Future of Work", channelId: "ideas-unlocked", topic: "career", durationMin: 32, publishedAt: "2026-11-21", cover: { palette: "slate", icon: "building" }, leadTakeaway: "Flexibility boosts productivity when done right." },
  { id: "mental-health-matters", title: "Mental Health Matters", channelId: "better-you", topic: "health", durationMin: 28, publishedAt: "2026-11-19", cover: { palette: "pink", icon: "brain" } },
  { id: "startup-success-tips", title: "Startup Success Tips", channelId: "founders-table", topic: "entrepreneurship", durationMin: 30, publishedAt: "2026-11-11", cover: { palette: "sunset", icon: "rocket" } },
  { id: "science-of-focus", title: "The Science of Focus", channelId: "better-you", topic: "productivity", durationMin: 27, publishedAt: "2026-11-09", cover: { palette: "orange", icon: "target" } },
  { id: "innovation-today", title: "Innovation Today", channelId: "tech-today", topic: "technology", durationMin: 30, publishedAt: "2026-11-04", cover: { palette: "purple", icon: "rocket" } },
  { id: "deep-work", title: "Deep Work: Focus in a Distracted World", channelId: "better-you", topic: "productivity", durationMin: 42, publishedAt: "2026-10-20", cover: { palette: "slate", icon: "focus" }, views: 256000 },
  { id: "habit-formation", title: "Habit Formation That Lasts", channelId: "mind-matters", topic: "productivity", durationMin: 38, publishedAt: "2026-10-12", cover: { palette: "forest", icon: "repeat" }, views: 198000 },
  { id: "time-management", title: "Time Management for Busy People", channelId: "better-you", topic: "productivity", durationMin: 40, publishedAt: "2026-10-05", cover: { palette: "purple", icon: "clock" }, views: 175000 },
  { id: "productivity-hacks", number: 202, title: "Productivity Hacks That Work", channelId: "ideas-unlocked", topic: "productivity", durationMin: 38, publishedAt: "2026-09-30", cover: { palette: "navy", icon: "mic" } },
  { id: "ai-agents", title: "The Future of AI Agents", channelId: "founders-table", topic: "ai", durationMin: 45, publishedAt: "2026-11-25", cover: { palette: "blue", icon: "bot" }, guestIds: ["alex-morgan"], hostIds: ["sarah-mitchell"] },
  { id: "scaling-sustainably", title: "Scaling Sustainably with Daniel Kim", channelId: "founders-table", topic: "entrepreneurship", durationMin: 42, publishedAt: "2026-11-11", cover: { palette: "orange", icon: "trending" }, guestIds: ["daniel-kim"], hostIds: ["sarah-mitchell"] },
  { id: "productivity-ai-era", title: "Productivity in the AI Era", channelId: "founders-table", topic: "productivity", durationMin: 50, publishedAt: "2026-11-04", cover: { palette: "slate", icon: "sparkles" }, hostIds: ["sarah-mitchell"] },
  { id: "global-startups", title: "Building Global Startups", channelId: "founders-table", topic: "entrepreneurship", durationMin: 47, publishedAt: "2026-10-28", cover: { palette: "teal", icon: "globe" }, hostIds: ["sarah-mitchell"] },
  { id: "next-frontier-tech", title: "The Next Frontier in Tech", channelId: "founders-table", topic: "technology", durationMin: 52, publishedAt: "2026-10-21", cover: { palette: "purple", icon: "rocket" }, guestIds: ["alex-morgan"], hostIds: ["sarah-mitchell"] },
  { id: "ai-opportunity-healthcare", title: "The AI Opportunity in Healthcare", channelId: "tech-today", topic: "ai", durationMin: 48, publishedAt: "2026-11-14", cover: { palette: "blue", icon: "stethoscope" }, guestIds: ["alex-morgan"] },
  { id: "leadership-uncertain-times", title: "Leadership in Uncertain Times", channelId: "daily-brief", topic: "leadership", durationMin: 44, publishedAt: "2026-11-06", cover: { palette: "navy", icon: "users" }, guestIds: ["alex-morgan"] },
  { id: "mindful-tech-habits", title: "Building Better Digital Habits", channelId: "mindful-tech", topic: "health", durationMin: 36, publishedAt: "2026-11-27", cover: { palette: "forest", icon: "phone" }, guestIds: ["alex-rivera"] },
  { id: "business-focus-future-work", title: "Business Focus: The Future of Work", channelId: "daily-brief", topic: "business", durationMin: 41, publishedAt: "2026-11-26", cover: { palette: "slate", icon: "briefcase" }, guestIds: ["alex-rivera"] },
  { id: "small-changes", title: "Growth Mindset: Small Changes, Big Impact", channelId: "better-you", topic: "self-improvement", durationMin: 33, publishedAt: "2026-11-25", cover: { palette: "green", icon: "sprout" }, guestIds: ["alex-rivera"] },
  { id: "exploring-next-frontier", title: "Exploring the Next Frontier", channelId: "knowledge-lab", topic: "science", durationMin: 38, publishedAt: "2026-11-28", cover: { palette: "purple", icon: "telescope" } },
  { id: "science-better-tomorrow", title: "Science for a Better Tomorrow", channelId: "knowledge-lab", topic: "science", durationMin: 45, publishedAt: "2026-11-27", cover: { palette: "purple", icon: "flask" } },
  { id: "connected-world", title: "Digital Wellness in a Connected World", channelId: "mindful-tech", topic: "health", durationMin: 40, publishedAt: "2026-11-26", cover: { palette: "forest", icon: "wifi" } },
  // Upcoming (Release Tracker)
  { id: "quantum-computing", title: "The Future of Quantum Computing", channelId: "founders-table", topic: "technology", durationMin: 45, publishedAt: "2026-12-12", cover: { palette: "blue", icon: "atom" }, guestIds: ["alex-morgan"], upcoming: true },
  { id: "humans-in-mind", title: "Building with Humans in Mind", channelId: "founders-table", topic: "technology", durationMin: 42, publishedAt: "2026-12-19", cover: { palette: "pink", icon: "heart" }, guestIds: ["alex-morgan"], upcoming: true },
];

export const episodes: Episode[] = [startupPlaybook, ...seeds.map((s) => build(s))];

export function getEpisode(id: string) {
  return episodes.find((e) => e.id === id);
}

export const published = episodes.filter((e) => !e.upcoming);

export const learningPaths: LearningPath[] = [
  {
    id: "entrepreneurship-basics",
    title: "Entrepreneurship Basics",
    level: "Beginner",
    topic: "entrepreneurship",
    summary: "Build a strong foundation in entrepreneurship.",
    durationMin: 150,
    episodeIds: ["entrepreneurial-mindset", "validating-your-idea", "business-plan", "startup-playbook", "startup-success-tips"],
    learn: ["Key principles of entrepreneurship", "How to validate an idea", "Tips for getting started"],
    cover: { palette: "forest", icon: "sprout" },
  },
  {
    id: "startup-mindset",
    title: "Startup Mindset",
    level: "Beginner",
    topic: "entrepreneurship",
    summary: "Develop the right mindset for entrepreneurial success.",
    durationMin: 195,
    episodeIds: ["mindset-for-success", "entrepreneurial-mindset", "successful-startup-2026", "global-startups", "scaling-sustainably", "startup-playbook"],
    learn: ["Think in experiments", "Handle setbacks", "Stay focused on customers"],
    cover: { palette: "navy", icon: "lightbulb" },
  },
  {
    id: "ai-foundations",
    title: "AI Foundations",
    level: "Beginner",
    topic: "ai",
    summary: "Understand what AI can and cannot do today.",
    durationMin: 176,
    episodeIds: ["future-of-ai", "ai-productivity", "ai-in-education", "ai-agents"],
    learn: ["Core AI concepts", "Where AI helps at work", "Limits and risks"],
    cover: { palette: "purple", icon: "brain" },
  },
];

export function getPath(id: string) {
  return learningPaths.find((p) => p.id === id);
}
