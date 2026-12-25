export function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const shortDate = (when: string | Date) =>
  new Date(when).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
export const longDate = (when: string | Date) =>
  new Date(when).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
