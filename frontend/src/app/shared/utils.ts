/** Local-time date helpers (never toISOString: it shifts dates by the UTC offset). */
export const iso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parseIso = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const todayIso = (): string => iso(new Date());

export const nightsBetween = (a: string, b: string): number =>
  Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86_400_000);

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const PALETTES: [string, string][] = [
  ['#1f3d33', '#4f8a70'], ['#8a3b22', '#e2a15a'], ['#25405c', '#7aa6c2'],
  ['#5b2a45', '#d98fa3'], ['#3a4a2a', '#b5c46a'], ['#4a3320', '#c9a46c']
];
export const coverGradient = (id: number): string => {
  const [a, b] = PALETTES[id % PALETTES.length];
  return `linear-gradient(140deg, ${a}, ${b})`;
};
