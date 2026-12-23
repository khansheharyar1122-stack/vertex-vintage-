/** A round number at or above the tallest bar, so the top gridline reads cleanly. */
export function niceMax(pence: number): number {
  const step = 10 ** Math.floor(Math.log10(Math.max(pence, 1000)));
  return [1, 2, 5, 10].map((n) => n * step).find((n) => n >= pence)!;
}
