/**
 * All money is stored and calculated in integer paise to avoid floating-point
 * drift. Convert to rupees only for display.
 */
export type Paise = number;

export const rupees = (r: number): Paise => Math.round(r * 100);

export function formatINR(p: Paise, opts: { decimals?: boolean } = {}): string {
  const showDecimals = opts.decimals ?? p % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(p / 100);
}
