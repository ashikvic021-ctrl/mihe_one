const pad = (n: number) => String(n).padStart(2, "0");
function stamp(value: string | number | Date) {
  const d = new Date(value);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
export type IcsItem = { start: string | Date; end?: string | Date; title?: string; location?: string; description?: string };

export function buildIcs(items: IcsItem[] = [], calendarName = "My MIHE") {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//My MIHE//Student portal//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${calendarName}`];
  items.forEach((item, index) => {
    if (!item.start) return;
    const end = item.end || new Date(new Date(item.start).getTime() + 3600000);
    const clean = (s?: string) => (s || "").replace(/\n/g, " ");
    lines.push("BEGIN:VEVENT", `UID:mihe-${index}-${stamp(item.start)}@mihe.invalid`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(item.start)}`,
      `DTEND:${stamp(end)}`, `SUMMARY:${clean(item.title) || "My MIHE item"}`, `LOCATION:${clean(item.location)}`, `DESCRIPTION:${clean(item.description)}`, "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
