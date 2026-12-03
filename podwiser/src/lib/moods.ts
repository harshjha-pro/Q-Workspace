// Background sound moods. Podwiser plays no podcast audio; these ambient moods are the only
// audio in the app, offered while people read.

export type MoodId = "motivational" | "reading" | "focus" | "calm" | "sleepy" | "rain" | "forest";
export type Intensity = "low" | "medium" | "high";

export type Mood = {
  id: MoodId;
  name: string;
  blurb: string;
  icon: string; // key in the icon registry
  color: string; // card background
  ink: string; // text colour on the card
};

export const MOODS: Mood[] = [
  { id: "motivational", name: "Motivational", blurb: "Warm, rising chords to get you going", icon: "flame", color: "#FF6B3D", ink: "#2b0d00" },
  { id: "reading", name: "Reading", blurb: "Quiet room tone and a soft pad", icon: "book", color: "#7EE0C8", ink: "#05332a" },
  { id: "focus", name: "Deep Focus", blurb: "Steady, gentle noise to block distractions", icon: "focus", color: "#C7E65A", ink: "#1f2a00" },
  { id: "calm", name: "Calm", blurb: "Slow waves and distant chimes", icon: "wind", color: "#9CC3FF", ink: "#06224d" },
  { id: "sleepy", name: "Sleepy", blurb: "Deep, low hush for winding down", icon: "moon", color: "#B9A6FF", ink: "#1d1150" },
  { id: "rain", name: "Cozy Rain", blurb: "Rain on the window, the odd rumble", icon: "rain", color: "#8FB3C9", ink: "#0d2533" },
  { id: "forest", name: "Forest", blurb: "Wind through trees and birdsong", icon: "trees", color: "#6FD08C", ink: "#06331a" },
];

export const INTENSITIES: { value: Intensity; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const getMood = (id: MoodId) => MOODS.find((m) => m.id === id)!;
