"use client";

import { Globe, Moon, Sun, SunMoon } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Card, Select, Toggle } from "@/components/ui";
import { cn } from "@/lib/format";
import { useSession, type TextSize, type Theme } from "@/lib/store";

const SIZES: TextSize[] = ["sm", "md", "lg", "xl"];

export default function LanguageAppearance() {
  const settings = useSession((s) => s.settings);
  const setSetting = useSession((s) => s.setSetting);
  const themes: { v: Theme; label: string; I: typeof Sun }[] = [
    { v: "light", label: "Light", I: Sun },
    { v: "dark", label: "Dark", I: Moon },
    { v: "system", label: "System", I: SunMoon },
  ];
  return (
    <Page>
      <Header title="Language & Appearance" />
      <div className="space-y-6 px-5 pt-4">
        <section>
          <h2 className="mb-2 font-bold">Language</h2>
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <Select value={settings.language} onChange={(e) => setSetting("language", e.target.value)} className="pl-11" aria-label="Language">
              <option>English</option>
              <option>Hindi</option>
              <option>Spanish</option>
            </Select>
          </div>
          <p className="mt-1 text-xs text-subtle">Episode content is published in English first.</p>
        </section>

        <section>
          <h2 className="mb-2 font-bold">Appearance</h2>
          <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
            {themes.map(({ v, label, I }) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={settings.theme === v}
                onClick={() => setSetting("theme", v)}
                className={cn("flex flex-col items-center gap-2 rounded-2xl border-2 py-4 text-sm font-semibold", settings.theme === v ? "border-brand bg-brand-softer text-brand" : "border-border bg-surface")}
              >
                <I className="h-6 w-6" /> {label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 font-bold">Text Size</h2>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold">Aa</span>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={SIZES.indexOf(settings.textSize)}
              onChange={(e) => setSetting("textSize", SIZES[Number(e.target.value)])}
              aria-label="Text size"
              className="flex-1 accent-[var(--brand)]"
            />
            <span className="text-2xl font-semibold">Aa</span>
          </div>
          <p className="mt-2 text-sm text-muted">Preview: The quick brown fox listens to a podcast.</p>
        </section>

        <section>
          <h2 className="mb-2 font-bold">Playback Preferences</h2>
          <Card className="divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <span>Auto-play next episode</span>
              <Toggle checked={settings.autoplay} onChange={(v) => setSetting("autoplay", v)} label="Auto-play next episode" />
            </div>
            <div className="flex items-center justify-between p-4">
              <span>
                Play in background
                <span className="block text-xs text-muted">Not available for YouTube-only episodes</span>
              </span>
              <Toggle checked={settings.background} onChange={(v) => setSetting("background", v)} label="Play in background" />
            </div>
          </Card>
        </section>
      </div>
    </Page>
  );
}
