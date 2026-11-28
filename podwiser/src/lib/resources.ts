import { BookOpen, ExternalLink, Play, ShoppingCart } from "lucide-react";
import type { ResourceType } from "@/lib/types";

// One resource-type list used on the episode page and in Saved Resources (design fix).
export const RESOURCE_TABS: { value: ResourceType; label: string }[] = [
  { value: "book", label: "Books" },
  { value: "tool", label: "Tools" },
  { value: "website", label: "Websites" },
  { value: "article", label: "Articles" },
  { value: "course", label: "Courses" },
];

export const resourceAction: Record<ResourceType, { label: string; icon: typeof BookOpen; primary?: boolean }> = {
  book: { label: "Buy the book", icon: ShoppingCart, primary: true },
  tool: { label: "Visit Website", icon: ExternalLink },
  website: { label: "Visit Website", icon: ExternalLink },
  article: { label: "Read Article", icon: BookOpen },
  course: { label: "View Course", icon: Play },
};

