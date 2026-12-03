"use client";

import { Globe, Headphones } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Button, Select } from "@/components/ui";
import { cn } from "@/lib/format";
import { getMood, INTENSITIES } from "@/lib/moods";
import { setIntensity, useSound } from "@/lib/sound";
import { useSession, type TextSize } from "@/lib/store";

const SIZES: TextSize[] = ["sm", "md", "lg", "xl"];

/** Language, text size and background-sound defaults. Podwiser is light mode only. */
export default function LanguageDisplay() {
  const settings = useSession((s) => s.settings);
  const setSetting = useSession((s) => s.setSetting);
  const intensity = useSound((s) => s.intensity);
  const mood = useSound((s) => s.mood);
  const openSheet = useSound((s) => s.openSheet);

  return (
    <Page>
      <Header title="Language & Display" />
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
          <p className="mt-2 text-sm text-muted">Preview: The quick brown fox reads a podcast summary.</p>
        </section>

        <section>
          <h2 className="mb-1 font-bold">Background Sound</h2>
          <p className="mb-3 text-sm text-muted">Ambient moods to play while you read. Podwiser doesn&apos;t play podcast audio.</p>
          <p className="mb-2 text-sm font-semibold">Default intensity</p>
          <div role="radiogroup" aria-label="Default intensity" className="grid grid-cols-3 rounded-full bg-surface-3 p-1">
            {INTENSITIES.map((i) => (
              <button
                key={i.value}
                type="button"
                role="radio"
                aria-checked={intensity === i.value}
                onClick={() => setIntensity(i.value)}
                className={cn("h-10 rounded-full text-sm font-bold transition", intensity === i.value ? "bg-surface text-brand shadow-sm" : "text-muted")}
              >
                {i.label}
              </button>
            ))}
          </div>
          <Button variant="soft" block className="mt-4" onClick={openSheet}>
            <Headphones /> {mood ? `Now: ${getMood(mood).name}. Change mood` : "Choose a mood"}
          </Button>
        </section>
      </div>
    </Page>
  );
}
