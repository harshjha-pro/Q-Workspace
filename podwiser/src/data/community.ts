// Prototype community content. In M9 this comes from posts/comments tables with moderation.

export type Post = { id: string; handle: string; topic: string; ago: string; text: string; episodeId: string; likes: number; comments: number };

export const posts: Post[] = [
  { id: "p1", handle: "priya", topic: "Business", ago: "2h ago", text: "This episode on decision making really changed my perspective!", episodeId: "psychology-of-decisions", likes: 124, comments: 32 },
  { id: "p2", handle: "rohit", topic: "Productivity", ago: "4h ago", text: "Loved the framework shared in this episode. Super practical!", episodeId: "productivity-hacks", likes: 88, comments: 14 },
  { id: "p3", handle: "vikram", topic: "Entrepreneurship", ago: "6h ago", text: "The validation guide from this one saved me weeks. Interview first, build second.", episodeId: "startup-playbook", likes: 203, comments: 41 },
  { id: "p4", handle: "ananya", topic: "Psychology", ago: "1d ago", text: "Small daily changes really do add up. Started the 20-minute walk today.", episodeId: "healthy-mind", likes: 57, comments: 9 },
];

export const publicCollections = [
  { id: "productivity-insights", title: "Productivity Insights", by: "Podwiser", description: "Top episodes and key takeaways to boost your productivity.", episodeIds: ["deep-work", "habit-formation", "time-management", "science-of-focus"], followers: 8500, palette: "purple" as const, icon: "brain" },
  { id: "founder-essentials", title: "Founder Essentials", by: "vikram", description: "Everything I wish I'd heard before starting a company.", episodeIds: ["startup-playbook", "validating-your-idea", "scaling-sustainably"], followers: 1200, palette: "sunset" as const, icon: "rocket" },
];

export const publicChecklists = [
  {
    id: "startup-validation",
    title: "Startup Validation Checklist",
    by: "priya",
    description: "A simple checklist to validate your startup idea.",
    uses: 3200,
    saves: 1100,
    episodeId: "startup-playbook",
    items: ["Identify the target customer segment", "Interview 10 potential customers", "Identify the biggest problem", "Create a minimum viable product", "Collect initial feedback"],
    tip: "Validate early, iterate fast!",
  },
];

/** Badge rules are an open decision (plan §9); these are placeholder definitions. */
export const badges = [
  { id: "explorer", name: "Explorer", rule: "Listened to episodes in 5 topics", tint: "blue" as const, icon: "compass" },
  { id: "learner", name: "Learner", rule: "Saved 25 takeaways", tint: "orange" as const, icon: "graduation" },
  { id: "achiever", name: "Achiever", rule: "Completed 5 checklists", tint: "teal" as const, icon: "trophy" },
];
