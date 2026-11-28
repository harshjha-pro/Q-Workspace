import type { Topic } from "@/lib/types";

// One taxonomy used on every screen (Explore, onboarding, Interests & Preferences).
// Main categories follow plan §5.2. Counts are prototype placeholders.

const t = (
  slug: string,
  name: string,
  icon: string,
  tint: Topic["tint"],
  episodeCount: number,
  contentHours: number,
  palette: Topic["cover"]["palette"],
  description: string,
  subtopics: Topic["subtopics"] = [],
): Topic => ({ slug, name, icon, tint, episodeCount, contentHours, description, cover: { palette, icon }, subtopics });

export const topics: Topic[] = [
  t("business", "Business", "briefcase", "blue", 1480, 1190, "blue", "Strategy, operations and the ideas that move companies forward."),
  t(
    "entrepreneurship",
    "Entrepreneurship",
    "rocket",
    "purple",
    1240,
    980,
    "sunset",
    "Learn from founders, investors and industry experts about building, funding and growing a successful business.",
    [
      { slug: "startup-strategy", name: "Startup Strategy", episodes: 124, icon: "rocket", tint: "blue" },
      { slug: "fundraising", name: "Fundraising", episodes: 98, icon: "coins", tint: "green" },
      { slug: "product-market-fit", name: "Product-Market Fit", episodes: 112, icon: "target", tint: "purple" },
      { slug: "leadership", name: "Leadership", episodes: 97, icon: "users", tint: "orange" },
      { slug: "marketing", name: "Marketing", episodes: 103, icon: "megaphone", tint: "green" },
    ],
  ),
  t("finance", "Finance", "coins", "green", 860, 640, "green", "Money, markets and personal finance explained clearly."),
  t("investing", "Investing", "trending", "teal", 540, 420, "teal", "How investors think about risk, return and the long term."),
  t("technology", "Technology", "cpu", "blue", 1320, 1010, "slate", "The tools and platforms shaping how we live and work."),
  t("ai", "AI", "brain", "purple", 940, 720, "purple", "Artificial intelligence: what it can do, what it cannot, and how to use it well."),
  t("science", "Science", "flask", "teal", 610, 520, "teal", "Discoveries and the people behind them."),
  t("psychology", "Psychology", "brain", "orange", 720, 590, "orange", "How we think, feel and decide."),
  t("health", "Health & Wellness", "heart", "pink", 830, 660, "pink", "Evidence-led conversations about body and mind."),
  t("self-improvement", "Self-improvement", "sprout", "green", 690, 510, "forest", "Mindset, habits and personal growth."),
  t("productivity", "Productivity", "check", "teal", 580, 410, "teal", "Focus, systems and getting the right things done."),
  t("marketing", "Marketing", "megaphone", "orange", 470, 350, "orange", "Building audiences and telling stories that land."),
  t("sales", "Sales", "handshake", "amber", 260, 190, "sunset", "Selling with trust and clarity."),
  t("education", "Education", "graduation", "blue", 300, 240, "blue", "Learning, teaching and the future of school."),
  t("career", "Career", "briefcase", "purple", 410, 300, "purple", "Growing your career on purpose."),
  t("leadership", "Leadership", "users", "orange", 520, 400, "orange", "Leading people and teams well."),
  t("management", "Management", "layers", "blue", 280, 210, "slate", "Running teams, projects and organisations."),
  t("relationships", "Relationships", "heart", "pink", 240, 180, "pink", "Connection, communication and community."),
  t("society", "Society & Culture", "globe", "teal", 390, 330, "teal", "Ideas and trends shaping culture."),
  t("politics", "Politics & Current Affairs", "landmark", "blue", 350, 300, "navy", "Policy and current events, explained."),
];

/** Shown in the onboarding picker and the Interests & Preferences screen. */
export const primaryTopicSlugs = [
  "business",
  "ai",
  "finance",
  "psychology",
  "productivity",
  "technology",
  "entrepreneurship",
  "health",
  "science",
  "self-improvement",
];

/** Popular Categories grid on Explore */
export const popularTopicSlugs = ["business", "ai", "finance", "psychology", "productivity", "entrepreneurship"];

/** Trending Topics with a photo-style tile on Explore */
export const trendingTopicTiles = [
  { title: "Future of Work", episodes: 245, palette: "blue" as const, icon: "building", slug: "career" },
  { title: "Mental Wellbeing", episodes: 189, palette: "sunset" as const, icon: "sun", slug: "health" },
  { title: "AI Agents", episodes: 132, palette: "purple" as const, icon: "bot", slug: "ai" },
];

/** Trending Topics icon row on Home */
export const homeTrendingSlugs = ["ai", "business", "health", "productivity"];

export function getTopic(slug: string) {
  return topics.find((x) => x.slug === slug);
}
