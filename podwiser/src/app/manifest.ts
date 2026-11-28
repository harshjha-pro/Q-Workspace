import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Podwiser",
    short_name: "Podwiser",
    description: "Listen. Learn. Take Action. Discover podcast episodes, understand them and turn ideas into action.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b1a3a",
    theme_color: "#0b1a3a",
    categories: ["education", "books", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Search", url: "/search", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My Space", url: "/my-space", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
