// Prototype notification feed. In M8 these rows are written by Supabase jobs (new-episode
// detection, reminder scheduler) and delivered by web push.

export type NotificationItem = {
  id: string;
  kind: "episode" | "guest" | "channel" | "reminder";
  title: string;
  body: string;
  ago: string;
  group: "Today" | "Earlier";
  href: string;
  episodeId?: string;
  personId?: string;
  channelId?: string;
};

export const notifications: NotificationItem[] = [
  { id: "nt1", kind: "episode", title: "New Episode", body: "Tech Today: The AI Productivity Revolution", ago: "2h ago", group: "Today", href: "/notifications/episode/ai-productivity", episodeId: "ai-productivity", channelId: "tech-today" },
  { id: "nt2", kind: "guest", title: "Followed Guest Update", body: "Dr. Sarah Chen appeared on Mindful Tech", ago: "3h ago", group: "Today", href: "/notifications/guests", personId: "sarah-chen" },
  { id: "nt3", kind: "channel", title: "Channel Update", body: "The Knowledge Lab released a new episode", ago: "4h ago", group: "Today", href: "/notifications/channels", channelId: "knowledge-lab" },
  { id: "nt4", kind: "reminder", title: "Reminder Due", body: 'Complete your checklist: "Startup Validation Checklist"', ago: "5h ago", group: "Today", href: "/my-space/checklists/startup-validation" },
  { id: "nt5", kind: "episode", title: "New Episode", body: "Business Focus: The Future of Work", ago: "1d ago", group: "Earlier", href: "/notifications/episode/business-focus-future-work", episodeId: "business-focus-future-work", channelId: "daily-brief" },
  { id: "nt6", kind: "guest", title: "Followed Guest Update", body: "Alex Rivera appeared on Better You", ago: "2d ago", group: "Earlier", href: "/notifications/guests", personId: "alex-rivera" },
  { id: "nt7", kind: "channel", title: "Channel Update", body: "Mindful Tech released “Digital Wellness in a Connected World”", ago: "2d ago", group: "Earlier", href: "/notifications/channels", channelId: "mindful-tech" },
];
