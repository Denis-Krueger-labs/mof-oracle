/** Returns true when the third knock lands within the window of the first. */
export function createKnock(windowMs = 3000, knocks = 3) {
  let times: number[] = [];
  return (now: number) => {
    times = [...times.filter(t => now - t <= windowMs), now];
    if (times.length < knocks) return false;
    times = [];
    return true;
  };
}
/** Where the renderer paints the crescent, in sky pixels. */
export const moonAt = (skyWidth: number) => ({x: skyWidth - 58, y: 62, size: 60});
