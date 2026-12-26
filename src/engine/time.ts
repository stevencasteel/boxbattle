/** How long one tick is, in seconds. The game thinks sixty times a second, whatever the screen does. */
export const DT = 1 / 60;

/** Minutes and seconds, as somebody would say them: 3:42, and 1:03:42 if it comes to that. */
export function clock(seconds: number): string {
  const s = Math.floor(seconds);
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60];
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`;
}
