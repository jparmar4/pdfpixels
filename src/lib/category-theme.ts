export type CategoryTheme = {
  chip: string;
  iconWrap: string;
  tile: string;
  glow: string;
};

const THEMES: Record<string, CategoryTheme> = {
  'most-used': {
    chip: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    iconWrap: 'bg-blue-500/12 text-blue-600 dark:text-blue-300',
    tile: 'from-blue-500 to-indigo-600',
    glow: 'rgba(37, 99, 235, 0.18)',
  },
  'pdf-organize': {
    chip: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    iconWrap: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300',
    tile: 'from-indigo-500 to-violet-600',
    glow: 'rgba(79, 70, 229, 0.18)',
  },
  'pdf-optimize': {
    chip: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    iconWrap: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
    tile: 'from-emerald-500 to-teal-600',
    glow: 'rgba(16, 185, 129, 0.18)',
  },
  'pdf-convert': {
    chip: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
    iconWrap: 'bg-violet-500/12 text-violet-600 dark:text-violet-300',
    tile: 'from-violet-500 to-fuchsia-600',
    glow: 'rgba(139, 92, 246, 0.18)',
  },
  'pdf-finance': {
    chip: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
    iconWrap: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    tile: 'from-amber-500 to-orange-600',
    glow: 'rgba(245, 158, 11, 0.2)',
  },
  'pdf-edit': {
    chip: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    iconWrap: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
    tile: 'from-rose-500 to-pink-600',
    glow: 'rgba(244, 63, 94, 0.18)',
  },
  'pdf-security': {
    chip: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
    iconWrap: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
    tile: 'from-slate-600 to-slate-800',
    glow: 'rgba(71, 85, 105, 0.18)',
  },
  'basic-editing': {
    chip: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    iconWrap: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
    tile: 'from-cyan-500 to-sky-600',
    glow: 'rgba(6, 182, 212, 0.18)',
  },
  effects: {
    chip: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
    iconWrap: 'bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-300',
    tile: 'from-fuchsia-500 to-purple-600',
    glow: 'rgba(217, 70, 239, 0.18)',
  },
  'dpi-quality': {
    chip: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
    iconWrap: 'bg-teal-500/12 text-teal-700 dark:text-teal-300',
    tile: 'from-teal-500 to-emerald-600',
    glow: 'rgba(20, 184, 166, 0.18)',
  },
  convert: {
    chip: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
    iconWrap: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
    tile: 'from-sky-500 to-blue-600',
    glow: 'rgba(14, 165, 233, 0.18)',
  },
  signature: {
    chip: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
    iconWrap: 'bg-orange-500/12 text-orange-700 dark:text-orange-300',
    tile: 'from-orange-500 to-amber-600',
    glow: 'rgba(249, 115, 22, 0.18)',
  },
  metadata: {
    chip: 'bg-stone-500/10 text-stone-700 dark:text-stone-300',
    iconWrap: 'bg-stone-500/12 text-stone-700 dark:text-stone-300',
    tile: 'from-stone-500 to-zinc-700',
    glow: 'rgba(120, 113, 108, 0.18)',
  },
};

export function getCategoryTheme(categoryId: string): CategoryTheme {
  return THEMES[categoryId] ?? THEMES['most-used'];
}
