export const THEME_IDS = ['midnight', 'ocean', 'emerald', 'ember', 'ultraviolet'] as const

export type Theme = (typeof THEME_IDS)[number]

export interface ThemeDefinition {
  id: Theme
  label: string
  description: string
  swatches: readonly [string, string, string, string, string]
}

const THEME_META: Record<Theme, Omit<ThemeDefinition, 'id'>> = {
  midnight: {
    label: 'Midnight',
    description: 'Graphite surfaces with neon cyan & purple',
    swatches: ['#0d0d0f', '#343541', '#00d4ff', '#06b6d4', '#a855f7'],
  },
  ocean: {
    label: 'Deep Ocean',
    description: 'Deep navy surfaces with sky blue & indigo',
    swatches: ['#040f19', '#102a3f', '#38bdf8', '#22d3ee', '#818cf8'],
  },
  emerald: {
    label: 'Terminal Emerald',
    description: 'Obsidian green with emerald & teal',
    swatches: ['#04130c', '#0e2f1e', '#34d399', '#2dd4bf', '#4ade80'],
  },
  ember: {
    label: 'Ember',
    description: 'Warm charcoal with amber & coral',
    swatches: ['#120b09', '#2d1d18', '#f59e0b', '#fb923c', '#fb7185'],
  },
  ultraviolet: {
    label: 'Ultraviolet',
    description: 'Deep violet-black with violet & magenta',
    swatches: ['#0c0816', '#22173d', '#a78bfa', '#c084fc', '#f472b6'],
  },
}

export const THEMES: readonly ThemeDefinition[] = THEME_IDS.map((id) => ({
  id,
  ...THEME_META[id],
}))

export const DEFAULT_THEME: Theme = 'ember'

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value)
}

export function resolveTheme(value: unknown): Theme {
  return isTheme(value) ? value : DEFAULT_THEME
}
