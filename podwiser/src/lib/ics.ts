// Add to Calendar without a Google login (default #11): an .ics file any calendar can open,
// plus a Google Calendar template link.

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function range(dateIso: string, time = "09:00", minutes = 30) {
  const start = new Date(`${dateIso}T${time}:00`);
  const end = new Date(start.getTime() + minutes * 60000);
  return { start, end };
}

export function downloadIcs({ title, details, date, time }: { title: string; details: string; date: string; time?: string }) {
  const { start, end } = range(date, time);
  const esc = (s: string) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Podwiser//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@podwiser`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.replace(/[^\w]+/g, "-").toLowerCase()}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function googleCalendarUrl({ title, details, date, time }: { title: string; details: string; date: string; time?: string }) {
  const { start, end } = range(date, time);
  const p = new URLSearchParams({ action: "TEMPLATE", text: title, details, dates: `${stamp(start)}/${stamp(end)}` });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Plain-text export used instead of "Add to Google Keep" (default #10). */
export async function shareOrCopyText(title: string, text: string) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
      return "shared";
    }
    await navigator.clipboard.writeText(`${title}\n\n${text}`);
    return "copied";
  } catch {
    return "cancelled";
  }
}
