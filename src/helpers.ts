export function fmtInputVal(v: unknown, k: string): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '';
  const factor = k === 'N' ? 100 : 1000;
  return String(Math.round(v * factor) / factor);
}

export function parseDecimalInput(raw: string): number | null {
  const txt = raw.trim().replace(',', '.');
  if (txt === '') return null;
  const parsed = Number(txt);
  return Number.isFinite(parsed) ? parsed : null;
}

export function fmtSolverVal(v: number): string {
  return String(parseFloat(Number(v).toPrecision(5)));
}
