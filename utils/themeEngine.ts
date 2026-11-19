import type { UiSettings } from '../types/index.ts';

export interface ThemeEngineConfig {
  syncWindowTheme?: (bgColor: string, textColor?: string, isDark?: boolean) => void | Promise<void>;
  exportFilePrefix?: string;
  storagePrefix?: string;
}

let themeEngineConfig: ThemeEngineConfig = {};

export function configureThemeEngine(config: ThemeEngineConfig): void {
  themeEngineConfig = { ...themeEngineConfig, ...config };
}


export type ThemePresetId =
  | 'visiglot'
  | 'chatgpt'
  | 'oled'
  | 'paper'
  | 'midnight'
  | 'nord'
  | 'absolutely'
  | 'ayu'
  | 'catppuccin'
  | 'dracula'
  | 'everforest'
  | 'github'
  | 'gruvbox'
  | 'linear'
  | 'lobster'
  | 'material'
  | 'matrix'
  | 'monokai'
  | 'night_owl'
  | 'notion'
  | 'one_dark'
  | 'oscurange'
  | 'raycast'
  | 'rose_pine'
  | 'sentry'
  | 'solarized'
  | 'temple'
  | 'tokyo_night'
  | 'vercel'
  | 'vscode_plus'
  | 'xcode';

export interface ThemeColorPalette {
  accent: string;
  accentHover?: string;
  bg: string;
  topbarBg: string;
  settingsSidebarBg: string;
  panel: string;
  panelHover: string;
  controlBg: string;
  cardBg: string;
  border: string;
  borderStrong: string;
  fg: string;
  fgDim: string;
  fgHeading: string;
}

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  category?: 'standard' | 'codex';
  theme: 'dark' | 'light';
  accent: string;
  accentHover: string;
  bg: string;
  topbarBg: string;
  settingsSidebarBg: string;
  panel: string;
  panelHover: string;
  controlBg: string;
  cardBg: string;
  border: string;
  borderStrong: string;
  fg: string;
  fgDim: string;
  fgHeading: string;
  fontFamily?: string;
  light?: ThemeColorPalette;
}

export function getPresetPalette(preset: ThemePreset, mode: 'dark' | 'light'): ThemeColorPalette {
  if (mode === 'light' && preset.light) {
    return preset.light;
  }
  return {
    accent: preset.accent,
    accentHover: preset.accentHover,
    bg: preset.bg,
    topbarBg: preset.topbarBg,
    settingsSidebarBg: preset.settingsSidebarBg,
    panel: preset.panel,
    panelHover: preset.panelHover,
    controlBg: preset.controlBg,
    cardBg: preset.cardBg,
    border: preset.border,
    borderStrong: preset.borderStrong,
    fg: preset.fg,
    fgDim: preset.fgDim,
    fgHeading: preset.fgHeading,
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'visiglot',
    name: 'Visiglot (Ciepły koral)',
    category: 'standard',
    theme: 'dark',
    accent: '#d97757',
    accentHover: '#e28a6d',
    bg: '#191918',
    topbarBg: '#2c2c2a',
    settingsSidebarBg: '#222220',
    panel: '#30302e',
    panelHover: '#383836',
    controlBg: '#3a3935',
    cardBg: '#2c2c2a',
    border: '#3f3e3a',
    borderStrong: '#52504a',
    fg: '#e8e6dd',
    fgDim: '#a3a094',
    fgHeading: '#faf9f5',
    light: {
      bg: '#faf9f5',
      topbarBg: '#f7f5ee',
      settingsSidebarBg: '#f3f1e8',
      panel: '#ffffff',
      panelHover: '#f8f6f0',
      controlBg: '#eeebe2',
      cardBg: '#ffffff',
      border: '#dedad0',
      borderStrong: '#c7c2b4',
      fg: '#3d3d3a',
      fgDim: '#75726a',
      fgHeading: '#1f1e1b',
      accent: '#c96442',
      accentHover: '#d87553',
    },
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT (Dark Charcoal)',
    category: 'standard',
    theme: 'dark',
    accent: '#3b82f6',
    accentHover: '#60a5fa',
    bg: '#212121',
    topbarBg: '#2d2d2d',
    settingsSidebarBg: '#272727',
    panel: '#323232',
    panelHover: '#3b3b3b',
    controlBg: '#2f2f2f',
    cardBg: '#292929',
    border: '#3c3c3c',
    borderStrong: '#4f4f4f',
    fg: '#ececec',
    fgDim: '#b4b4b4',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f9f9f9",
        "settingsSidebarBg": "#f3f3f3",
        "panel": "#ffffff",
        "panelHover": "#f0f0f0",
        "controlBg": "#f4f4f4",
        "cardBg": "#ffffff",
        "border": "#e5e5e5",
        "borderStrong": "#cccccc",
        "fg": "#0d0d0d",
        "fgDim": "#676767",
        "fgHeading": "#000000",
        "accent": "#10a37f",
        "accentHover": "#0e8e6e"
    },
  },
  {
    id: 'oled',
    name: 'OLED Pure Black',
    category: 'standard',
    theme: 'dark',
    accent: '#3b82f6',
    accentHover: '#60a5fa',
    bg: '#000000',
    topbarBg: '#161616',
    settingsSidebarBg: '#0d0d0d',
    panel: '#1a1a1a',
    panelHover: '#242424',
    controlBg: '#181818',
    cardBg: '#141414',
    border: '#282828',
    borderStrong: '#3c3c3c',
    fg: '#e5e5e5',
    fgDim: '#888888',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f5f5f5",
        "settingsSidebarBg": "#ebebeb",
        "panel": "#ffffff",
        "panelHover": "#f0f0f0",
        "controlBg": "#f0f0f0",
        "cardBg": "#ffffff",
        "border": "#d4d4d4",
        "borderStrong": "#a3a3a3",
        "fg": "#0a0a0a",
        "fgDim": "#525252",
        "fgHeading": "#000000",
        "accent": "#2563eb",
        "accentHover": "#1d4ed8"
    },
  },
  {
    id: 'midnight',
    name: 'Nocny Granat',
    category: 'standard',
    theme: 'dark',
    accent: '#60a5fa',
    accentHover: '#93c5fd',
    bg: '#0b1120',
    topbarBg: '#182238',
    settingsSidebarBg: '#121a2c',
    panel: '#1f2d48',
    panelHover: '#28395a',
    controlBg: '#1a263d',
    cardBg: '#141e33',
    border: '#243452',
    borderStrong: '#394e75',
    fg: '#e2e8f0',
    fgDim: '#94a3b8',
    fgHeading: '#f8fafc',
  light: {
        "bg": "#f8fafc",
        "topbarBg": "#f1f5f9",
        "settingsSidebarBg": "#e2e8f0",
        "panel": "#ffffff",
        "panelHover": "#f1f5f9",
        "controlBg": "#edf2f7",
        "cardBg": "#ffffff",
        "border": "#cbd5e1",
        "borderStrong": "#94a3b8",
        "fg": "#0f172a",
        "fgDim": "#64748b",
        "fgHeading": "#020817",
        "accent": "#2563eb",
        "accentHover": "#1d4ed8"
    },
  },
  {
    id: 'nord',
    name: 'Nord Arktyczny',
    category: 'standard',
    theme: 'dark',
    accent: '#88c0d0',
    accentHover: '#81a1c1',
    bg: '#242933',
    topbarBg: '#313847',
    settingsSidebarBg: '#2a313e',
    panel: '#3b4252',
    panelHover: '#434c5e',
    controlBg: '#363d4c',
    cardBg: '#2e3544',
    border: '#3c4556',
    borderStrong: '#4c566a',
    fg: '#e5e9f0',
    fgDim: '#d8dee9',
    fgHeading: '#eceff4',
  light: {
        "bg": "#eceff4",
        "topbarBg": "#e5e9f0",
        "settingsSidebarBg": "#d8dee9",
        "panel": "#ffffff",
        "panelHover": "#e5e9f0",
        "controlBg": "#e5e9f0",
        "cardBg": "#ffffff",
        "border": "#d8dee9",
        "borderStrong": "#4c566a",
        "fg": "#2e3440",
        "fgDim": "#4c566a",
        "fgHeading": "#2e3440",
        "accent": "#5e81ac",
        "accentHover": "#81a1c1"
    },
  },
  // ========================================================================
  // CODEX PROGRAMMING THEMES (ChatGPT Style)
  // ========================================================================
  {
    id: 'absolutely',
    name: 'Absolutely',
    category: 'codex',
    theme: 'dark',
    accent: '#cc7d5e',
    accentHover: '#d49176',
    bg: '#181614',
    topbarBg: '#2a2927',
    settingsSidebarBg: '#211f1d',
    panel: '#2d2b29',
    panelHover: '#363433',
    controlBg: '#262422',
    cardBg: '#242220',
    border: '#363433',
    borderStrong: '#4b4948',
    fg: '#eee5dc',
    fgDim: '#9e9488',
    fgHeading: '#faf5ef',
  light: {
        "bg": "#f9f9f7",
        "topbarBg": "#f2f2ef",
        "settingsSidebarBg": "#e9e9e5",
        "panel": "#ffffff",
        "panelHover": "#f4f4f2",
        "controlBg": "#f2f2ef",
        "cardBg": "#ffffff",
        "border": "#deded8",
        "borderStrong": "#b5b5ad",
        "fg": "#2d2d2b",
        "fgDim": "#6e6e6a",
        "fgHeading": "#181614",
        "accent": "#cc7d5e",
        "accentHover": "#b86c4f"
    },
  },
  {
    id: 'ayu',
    name: 'Ayu',
    category: 'codex',
    theme: 'dark',
    accent: '#e6b450',
    accentHover: '#eabf6a',
    bg: '#0f1419',
    topbarBg: '#22272b',
    settingsSidebarBg: '#191d22',
    panel: '#25292e',
    panelHover: '#2e3337',
    controlBg: '#1d2227',
    cardBg: '#1b2025',
    border: '#2e3337',
    borderStrong: '#44484c',
    fg: '#cbccc6',
    fgDim: '#707a8c',
    fgHeading: '#e6e6e6',
  light: {
        "bg": "#fafafa",
        "topbarBg": "#f3f3f3",
        "settingsSidebarBg": "#eaeaea",
        "panel": "#ffffff",
        "panelHover": "#f0f0f0",
        "controlBg": "#f2f2f2",
        "cardBg": "#ffffff",
        "border": "#e0e0e0",
        "borderStrong": "#b8b8b8",
        "fg": "#5c6166",
        "fgDim": "#8a9199",
        "fgHeading": "#1a1f24",
        "accent": "#ff9900",
        "accentHover": "#e68a00"
    },
  },
  {
    id: 'catppuccin',
    name: 'Catppuccin',
    category: 'codex',
    theme: 'dark',
    accent: '#cba6f7',
    accentHover: '#d3b3f8',
    bg: '#1e1e2e',
    topbarBg: '#30303f',
    settingsSidebarBg: '#272736',
    panel: '#323241',
    panelHover: '#3b3b49',
    controlBg: '#2c2c3b',
    cardBg: '#292938',
    border: '#3b3b49',
    borderStrong: '#50505c',
    fg: '#cad3f5',
    fgDim: '#939ab7',
    fgHeading: '#ffffff',
  light: {
        "bg": "#eff1f5",
        "topbarBg": "#e6e9ef",
        "settingsSidebarBg": "#dce0e8",
        "panel": "#ffffff",
        "panelHover": "#e6e9ef",
        "controlBg": "#e6e9ef",
        "cardBg": "#ffffff",
        "border": "#ccd0da",
        "borderStrong": "#9ca0b0",
        "fg": "#4c4f69",
        "fgDim": "#6c6f85",
        "fgHeading": "#4c4f69",
        "accent": "#8839ef",
        "accentHover": "#7225db"
    },
  },
  {
    id: 'dracula',
    name: 'Dracula',
    category: 'codex',
    theme: 'dark',
    accent: '#bd93f9',
    accentHover: '#c7a3fa',
    bg: '#21222c',
    topbarBg: '#33343d',
    settingsSidebarBg: '#2a2b34',
    panel: '#35363f',
    panelHover: '#3e3f47',
    controlBg: '#2e2f39',
    cardBg: '#2c2d37',
    border: '#3e3f47',
    borderStrong: '#52535a',
    fg: '#f8f8f2',
    fgDim: '#6272a4',
    fgHeading: '#ffffff',
  light: {
        "bg": "#f8f8f2",
        "topbarBg": "#f0f0ea",
        "settingsSidebarBg": "#e5e5dc",
        "panel": "#ffffff",
        "panelHover": "#efefe9",
        "controlBg": "#ecece5",
        "cardBg": "#ffffff",
        "border": "#dcdccf",
        "borderStrong": "#6272a4",
        "fg": "#282a36",
        "fgDim": "#6272a4",
        "fgHeading": "#282a36",
        "accent": "#9567e0",
        "accentHover": "#7e4ecb"
    },
  },
  {
    id: 'everforest',
    name: 'Everforest',
    category: 'codex',
    theme: 'dark',
    accent: '#a7c080',
    accentHover: '#b4c993',
    bg: '#272e33',
    topbarBg: '#383f43',
    settingsSidebarBg: '#30363b',
    panel: '#3a4145',
    panelHover: '#43494e',
    controlBg: '#343b3f',
    cardBg: '#32383d',
    border: '#43494e',
    borderStrong: '#575c60',
    fg: '#d3c6aa',
    fgDim: '#859289',
    fgHeading: '#e4d7b7',
  light: {
        "bg": "#fdf6e3",
        "topbarBg": "#f4ecd4",
        "settingsSidebarBg": "#e9e0c5",
        "panel": "#ffffff",
        "panelHover": "#f8f0dc",
        "controlBg": "#f2e8cf",
        "cardBg": "#ffffff",
        "border": "#e0d6ba",
        "borderStrong": "#93b259",
        "fg": "#5c6a72",
        "fgDim": "#829188",
        "fgHeading": "#343f44",
        "accent": "#8da101",
        "accentHover": "#7a8c01"
    },
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'codex',
    theme: 'dark',
    accent: '#58a6ff',
    accentHover: '#71b3ff',
    bg: '#0d1117',
    topbarBg: '#20242a',
    settingsSidebarBg: '#171b20',
    panel: '#23262c',
    panelHover: '#2c3035',
    controlBg: '#1c1f25',
    cardBg: '#191d23',
    border: '#2c3035',
    borderStrong: '#42454a',
    fg: '#c9d1d9',
    fgDim: '#8b949e',
    fgHeading: '#f0f6fc',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f6f8fa",
        "settingsSidebarBg": "#eaeef2",
        "panel": "#ffffff",
        "panelHover": "#f3f4f6",
        "controlBg": "#f6f8fa",
        "cardBg": "#ffffff",
        "border": "#d0d7de",
        "borderStrong": "#8c959f",
        "fg": "#1f2328",
        "fgDim": "#656d76",
        "fgHeading": "#1f2328",
        "accent": "#0969da",
        "accentHover": "#0550ae"
    },
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    category: 'codex',
    theme: 'dark',
    accent: '#fe8019',
    accentHover: '#fe933c',
    bg: '#1d2021',
    topbarBg: '#2f3233',
    settingsSidebarBg: '#26292a',
    panel: '#313435',
    panelHover: '#3a3d3e',
    controlBg: '#2b2d2e',
    cardBg: '#282b2c',
    border: '#3a3d3e',
    borderStrong: '#4f5152',
    fg: '#ebdbb2',
    fgDim: '#a89984',
    fgHeading: '#fbf1c7',
  light: {
        "bg": "#fbf1c7",
        "topbarBg": "#f2e5bc",
        "settingsSidebarBg": "#ebdbb2",
        "panel": "#ffffff",
        "panelHover": "#f4e8c1",
        "controlBg": "#ebdcb2",
        "cardBg": "#ffffff",
        "border": "#d5c4a1",
        "borderStrong": "#bdae93",
        "fg": "#3c3836",
        "fgDim": "#7c6f64",
        "fgHeading": "#282828",
        "accent": "#af3a03",
        "accentHover": "#963202"
    },
  },
  {
    id: 'linear',
    name: 'Linear',
    category: 'codex',
    theme: 'dark',
    accent: '#5e6ad2',
    accentHover: '#7680d9',
    bg: '#121214',
    topbarBg: '#252527',
    settingsSidebarBg: '#1b1b1d',
    panel: '#272729',
    panelHover: '#313133',
    controlBg: '#202022',
    cardBg: '#1e1e20',
    border: '#313133',
    borderStrong: '#464648',
    fg: '#e1e1e4',
    fgDim: '#8a8a93',
    fgHeading: '#f7f7f8',
  light: {
        "bg": "#f7f8fa",
        "topbarBg": "#f0f2f5",
        "settingsSidebarBg": "#e5e8ed",
        "panel": "#ffffff",
        "panelHover": "#eef0f4",
        "controlBg": "#eceff3",
        "cardBg": "#ffffff",
        "border": "#d8dce2",
        "borderStrong": "#adb4be",
        "fg": "#2a3140",
        "fgDim": "#6b7280",
        "fgHeading": "#181b22",
        "accent": "#5e6ad2",
        "accentHover": "#4b56be"
    },
  },
  {
    id: 'lobster',
    name: 'Lobster',
    category: 'codex',
    theme: 'dark',
    accent: '#ff5c5c',
    accentHover: '#ff7474',
    bg: '#181113',
    topbarBg: '#2a2426',
    settingsSidebarBg: '#211b1c',
    panel: '#2d2628',
    panelHover: '#363032',
    controlBg: '#261f21',
    cardBg: '#241d1f',
    border: '#363032',
    borderStrong: '#4b4547',
    fg: '#f2dfe2',
    fgDim: '#a1858a',
    fgHeading: '#fff0f2',
  light: {
        "bg": "#fff5f7",
        "topbarBg": "#fbe9ed",
        "settingsSidebarBg": "#f5dbe1",
        "panel": "#ffffff",
        "panelHover": "#faeaee",
        "controlBg": "#f7e3e8",
        "cardBg": "#ffffff",
        "border": "#eec7d0",
        "borderStrong": "#d89ba7",
        "fg": "#2f3542",
        "fgDim": "#8a6e75",
        "fgHeading": "#201518",
        "accent": "#ff4757",
        "accentHover": "#e03747"
    },
  },
  {
    id: 'material',
    name: 'Material',
    category: 'codex',
    theme: 'dark',
    accent: '#00e5ff',
    accentHover: '#26e9ff',
    bg: '#212121',
    topbarBg: '#333333',
    settingsSidebarBg: '#2a2a2a',
    panel: '#353535',
    panelHover: '#3e3e3e',
    controlBg: '#2e2e2e',
    cardBg: '#2c2c2c',
    border: '#3e3e3e',
    borderStrong: '#525252',
    fg: '#eeffff',
    fgDim: '#80cbc4',
    fgHeading: '#ffffff',
  light: {
        "bg": "#fafafa",
        "topbarBg": "#f2f2f2",
        "settingsSidebarBg": "#e6e6e6",
        "panel": "#ffffff",
        "panelHover": "#f0f0f0",
        "controlBg": "#eeeeee",
        "cardBg": "#ffffff",
        "border": "#e0e0e0",
        "borderStrong": "#bdbdbd",
        "fg": "#263238",
        "fgDim": "#78909c",
        "fgHeading": "#212121",
        "accent": "#0091ea",
        "accentHover": "#007ac1"
    },
  },
  {
    id: 'matrix',
    name: 'Matrix',
    category: 'codex',
    theme: 'dark',
    accent: '#1eff5a',
    accentHover: '#40ff73',
    bg: '#040805',
    topbarBg: '#202321',
    settingsSidebarBg: '#131714',
    panel: '#222623',
    panelHover: '#2f3230',
    controlBg: '#1b1e1c',
    cardBg: '#181c19',
    border: '#313432',
    borderStrong: '#4a4d4b',
    fg: '#b8ffca',
    fgDim: '#4e9a65',
    fgHeading: '#e6ffed',
  light: {
        "bg": "#f0fff4",
        "topbarBg": "#e2f7e7",
        "settingsSidebarBg": "#d0ebd6",
        "panel": "#ffffff",
        "panelHover": "#e6faeb",
        "controlBg": "#dcf5e3",
        "cardBg": "#ffffff",
        "border": "#b8e6c2",
        "borderStrong": "#76ca87",
        "fg": "#1b5e20",
        "fgDim": "#388e3c",
        "fgHeading": "#0d3811",
        "accent": "#00a846",
        "accentHover": "#008a38"
    },
  },
  {
    id: 'monokai',
    name: 'Monokai',
    category: 'codex',
    theme: 'dark',
    accent: '#f92672',
    accentHover: '#fa4787',
    bg: '#272822',
    topbarBg: '#383934',
    settingsSidebarBg: '#30312b',
    panel: '#3a3b36',
    panelHover: '#43443f',
    controlBg: '#34352f',
    cardBg: '#32332d',
    border: '#43443f',
    borderStrong: '#575753',
    fg: '#f8f8f2',
    fgDim: '#75715e',
    fgHeading: '#ffffff',
  light: {
        "bg": "#faf8f5",
        "topbarBg": "#f2eee7",
        "settingsSidebarBg": "#e6dfd5",
        "panel": "#ffffff",
        "panelHover": "#f0ebe2",
        "controlBg": "#ece6dc",
        "cardBg": "#ffffff",
        "border": "#dcd5c9",
        "borderStrong": "#a89f91",
        "fg": "#272822",
        "fgDim": "#75715e",
        "fgHeading": "#1e1f1c",
        "accent": "#f92672",
        "accentHover": "#d81b5d"
    },
  },
  {
    id: 'night_owl',
    name: 'Night Owl',
    category: 'codex',
    theme: 'dark',
    accent: '#82aaff',
    accentHover: '#95b7ff',
    bg: '#011627',
    topbarBg: '#152938',
    settingsSidebarBg: '#0b1f30',
    panel: '#182b3a',
    panelHover: '#223443',
    controlBg: '#102434',
    cardBg: '#0e2232',
    border: '#223443',
    borderStrong: '#394957',
    fg: '#d6deeb',
    fgDim: '#5f7e97',
    fgHeading: '#ffffff',
  light: {
        "bg": "#f0f4f8",
        "topbarBg": "#e4ebf2",
        "settingsSidebarBg": "#d3dfea",
        "panel": "#ffffff",
        "panelHover": "#e8eff6",
        "controlBg": "#dfebf4",
        "cardBg": "#ffffff",
        "border": "#c5d5e4",
        "borderStrong": "#90a8c2",
        "fg": "#403f53",
        "fgDim": "#7a819b",
        "fgHeading": "#111b27",
        "accent": "#7e57c2",
        "accentHover": "#6a45ad"
    },
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'codex',
    theme: 'dark',
    accent: '#3183d8',
    accentHover: '#5096de',
    bg: '#191919',
    topbarBg: '#2b2b2b',
    settingsSidebarBg: '#222222',
    panel: '#2e2e2e',
    panelHover: '#373737',
    controlBg: '#272727',
    cardBg: '#252525',
    border: '#373737',
    borderStrong: '#4c4c4c',
    fg: '#d9d9d8',
    fgDim: '#979795',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f7f6f3",
        "settingsSidebarBg": "#eceae4",
        "panel": "#ffffff",
        "panelHover": "#f4f3f0",
        "controlBg": "#f7f6f3",
        "cardBg": "#ffffff",
        "border": "#e4e2dd",
        "borderStrong": "#c4c2bc",
        "fg": "#37352f",
        "fgDim": "#787774",
        "fgHeading": "#191919",
        "accent": "#2e75c2",
        "accentHover": "#235da0"
    },
  },
  {
    id: 'one_dark',
    name: 'One Dark',
    category: 'codex',
    theme: 'dark',
    accent: '#61afef',
    accentHover: '#79bbf1',
    bg: '#21252b',
    topbarBg: '#33363c',
    settingsSidebarBg: '#2a2e33',
    panel: '#35393e',
    panelHover: '#3e4147',
    controlBg: '#2e3238',
    cardBg: '#2c3036',
    border: '#3e4147',
    borderStrong: '#52555a',
    fg: '#abb2bf',
    fgDim: '#5c6370',
    fgHeading: '#e6e9ef',
  light: {
        "bg": "#fafafa",
        "topbarBg": "#f0f0f0",
        "settingsSidebarBg": "#eaeaea",
        "panel": "#ffffff",
        "panelHover": "#f2f2f2",
        "controlBg": "#eaeaea",
        "cardBg": "#ffffff",
        "border": "#dcdcdc",
        "borderStrong": "#abb2bf",
        "fg": "#383a42",
        "fgDim": "#696c77",
        "fgHeading": "#282c34",
        "accent": "#526fff",
        "accentHover": "#3b58eb"
    },
  },
  {
    id: 'oscurange',
    name: 'Oscurange',
    category: 'codex',
    theme: 'dark',
    accent: '#f9b98c',
    accentHover: '#fac49d',
    bg: '#0b0b0f',
    topbarBg: '#1f1f22',
    settingsSidebarBg: '#151519',
    panel: '#212125',
    panelHover: '#2b2b2e',
    controlBg: '#1a1a1d',
    cardBg: '#17171b',
    border: '#2b2b2e',
    borderStrong: '#414144',
    fg: '#e6e6e6',
    fgDim: '#82828e',
    fgHeading: '#ffffff',
  light: {
        "bg": "#fcf8f5",
        "topbarBg": "#f5eee7",
        "settingsSidebarBg": "#ebdcd0",
        "panel": "#ffffff",
        "panelHover": "#f8f2ec",
        "controlBg": "#f1e6dc",
        "cardBg": "#ffffff",
        "border": "#e2d3c5",
        "borderStrong": "#c6ad98",
        "fg": "#2c2826",
        "fgDim": "#796c64",
        "fgHeading": "#181412",
        "accent": "#e07a38",
        "accentHover": "#c56627"
    },
  },
  {
    id: 'raycast',
    name: 'Raycast',
    category: 'codex',
    theme: 'dark',
    accent: '#ff6363',
    accentHover: '#ff7a7a',
    bg: '#141414',
    topbarBg: '#272727',
    settingsSidebarBg: '#1d1d1d',
    panel: '#292929',
    panelHover: '#333333',
    controlBg: '#222222',
    cardBg: '#202020',
    border: '#333333',
    borderStrong: '#484848',
    fg: '#ffffff',
    fgDim: '#8e8e93',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f9f9f9",
        "settingsSidebarBg": "#f0f0f0",
        "panel": "#ffffff",
        "panelHover": "#f4f4f4",
        "controlBg": "#f5f5f5",
        "cardBg": "#ffffff",
        "border": "#e5e5e5",
        "borderStrong": "#cccccc",
        "fg": "#000000",
        "fgDim": "#666666",
        "fgHeading": "#000000",
        "accent": "#ff6363",
        "accentHover": "#e84e4e"
    },
  },
  {
    id: 'rose_pine',
    name: 'Rose Pine',
    category: 'codex',
    theme: 'dark',
    accent: '#c4a7e7',
    accentHover: '#cdb4eb',
    bg: '#191724',
    topbarBg: '#2b2a36',
    settingsSidebarBg: '#22202d',
    panel: '#2e2c38',
    panelHover: '#373540',
    controlBg: '#272531',
    cardBg: '#25232f',
    border: '#373540',
    borderStrong: '#4c4a54',
    fg: '#e0def4',
    fgDim: '#908caa',
    fgHeading: '#fbfafc',
  light: {
        "bg": "#faf4ed",
        "topbarBg": "#f2e9de",
        "settingsSidebarBg": "#e6dacb",
        "panel": "#ffffff",
        "panelHover": "#f4ebe0",
        "controlBg": "#f0e5d6",
        "cardBg": "#ffffff",
        "border": "#ded2c1",
        "borderStrong": "#c4b5a0",
        "fg": "#575279",
        "fgDim": "#797593",
        "fgHeading": "#286983",
        "accent": "#d7827e",
        "accentHover": "#c06e6a"
    },
  },
  {
    id: 'sentry',
    name: 'Sentry',
    category: 'codex',
    theme: 'dark',
    accent: '#7b61ff',
    accentHover: '#8f79ff',
    bg: '#181424',
    topbarBg: '#2a2736',
    settingsSidebarBg: '#211d2d',
    panel: '#2d2938',
    panelHover: '#363340',
    controlBg: '#262231',
    cardBg: '#24202f',
    border: '#363340',
    borderStrong: '#4b4854',
    fg: '#e6dff9',
    fgDim: '#8a7fa0',
    fgHeading: '#ffffff',
  light: {
        "bg": "#f7f5fa",
        "topbarBg": "#ede8f5",
        "settingsSidebarBg": "#ded5eb",
        "panel": "#ffffff",
        "panelHover": "#f2eef8",
        "controlBg": "#ece6f5",
        "cardBg": "#ffffff",
        "border": "#d0c4e4",
        "borderStrong": "#ab9ac7",
        "fg": "#26222d",
        "fgDim": "#6a607a",
        "fgHeading": "#181424",
        "accent": "#7b61ff",
        "accentHover": "#6548f5"
    },
  },
  {
    id: 'solarized',
    name: 'Solarized',
    category: 'codex',
    theme: 'dark',
    accent: '#dc322f',
    accentHover: '#e1514e',
    bg: '#002b36',
    topbarBg: '#143c46',
    settingsSidebarBg: '#0a333e',
    panel: '#173e48',
    panelHover: '#214750',
    controlBg: '#0f3842',
    cardBg: '#0d3640',
    border: '#214750',
    borderStrong: '#385a62',
    fg: '#839496',
    fgDim: '#586e75',
    fgHeading: '#93a1a1',
  light: {
        "bg": "#fdf6e3",
        "topbarBg": "#f5ecce",
        "settingsSidebarBg": "#eee8d5",
        "panel": "#ffffff",
        "panelHover": "#f7efd5",
        "controlBg": "#eee8d5",
        "cardBg": "#ffffff",
        "border": "#dcd6c1",
        "borderStrong": "#b58900",
        "fg": "#657b83",
        "fgDim": "#839496",
        "fgHeading": "#073642",
        "accent": "#cb4b16",
        "accentHover": "#b03d0f"
    },
  },
  {
    id: 'temple',
    name: 'Temple',
    category: 'codex',
    theme: 'dark',
    accent: '#c6ff00',
    accentHover: '#cfff26',
    bg: '#09150d',
    topbarBg: '#1d2820',
    settingsSidebarBg: '#131e17',
    panel: '#1f2a23',
    panelHover: '#29332c',
    controlBg: '#18231c',
    cardBg: '#152119',
    border: '#29332c',
    borderStrong: '#3f4842',
    fg: '#c7e6da',
    fgDim: '#5d8272',
    fgHeading: '#e6fff5',
  light: {
        "bg": "#f4f8f4",
        "topbarBg": "#e7f0e7",
        "settingsSidebarBg": "#d6e4d6",
        "panel": "#ffffff",
        "panelHover": "#ecf4ec",
        "controlBg": "#e0ece0",
        "cardBg": "#ffffff",
        "border": "#c2d6c2",
        "borderStrong": "#8fb48f",
        "fg": "#1d2d0f",
        "fgDim": "#576f45",
        "fgHeading": "#0e1a06",
        "accent": "#65a30d",
        "accentHover": "#4d7c0f"
    },
  },
  {
    id: 'tokyo_night',
    name: 'Tokyo Night',
    category: 'codex',
    theme: 'dark',
    accent: '#7aa2f7',
    accentHover: '#8eb0f8',
    bg: '#1a1b26',
    topbarBg: '#2c2d37',
    settingsSidebarBg: '#23242f',
    panel: '#2f303a',
    panelHover: '#383942',
    controlBg: '#282933',
    cardBg: '#252631',
    border: '#383942',
    borderStrong: '#4c4d56',
    fg: '#a9b1d6',
    fgDim: '#565f89',
    fgHeading: '#c0caf5',
  light: {
        "bg": "#e1e2e7",
        "topbarBg": "#d5d6db",
        "settingsSidebarBg": "#c4c5cb",
        "panel": "#ffffff",
        "panelHover": "#dadae0",
        "controlBg": "#d5d6db",
        "cardBg": "#ffffff",
        "border": "#b8b9c1",
        "borderStrong": "#848698",
        "fg": "#3760bf",
        "fgDim": "#6172b0",
        "fgHeading": "#2e498c",
        "accent": "#387068",
        "accentHover": "#2a554f"
    },
  },
  {
    id: 'vercel',
    name: 'Vercel',
    category: 'codex',
    theme: 'dark',
    accent: '#0070f3',
    accentHover: '#2685f5',
    bg: '#000000',
    topbarBg: '#1c1c1c',
    settingsSidebarBg: '#0f0f0f',
    panel: '#1f1f1f',
    panelHover: '#2b2b2b',
    controlBg: '#171717',
    cardBg: '#141414',
    border: '#2e2e2e',
    borderStrong: '#474747',
    fg: '#ededed',
    fgDim: '#888888',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#fafafa",
        "settingsSidebarBg": "#f2f2f2",
        "panel": "#ffffff",
        "panelHover": "#f5f5f5",
        "controlBg": "#f5f5f5",
        "cardBg": "#ffffff",
        "border": "#eaeaea",
        "borderStrong": "#cccccc",
        "fg": "#171717",
        "fgDim": "#666666",
        "fgHeading": "#000000",
        "accent": "#0070f3",
        "accentHover": "#0058c6"
    },
  },
  {
    id: 'vscode_plus',
    name: 'VS Code Plus',
    category: 'codex',
    theme: 'dark',
    accent: '#007acc',
    accentHover: '#268ed4',
    bg: '#1e1e1e',
    topbarBg: '#303030',
    settingsSidebarBg: '#272727',
    panel: '#323232',
    panelHover: '#3b3b3b',
    controlBg: '#2c2c2c',
    cardBg: '#292929',
    border: '#3b3b3b',
    borderStrong: '#505050',
    fg: '#d4d4d4',
    fgDim: '#858585',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f8f8f8",
        "settingsSidebarBg": "#efefef",
        "panel": "#ffffff",
        "panelHover": "#f3f3f3",
        "controlBg": "#f2f2f2",
        "cardBg": "#ffffff",
        "border": "#e5e5e5",
        "borderStrong": "#cccccc",
        "fg": "#000000",
        "fgDim": "#6e6e6e",
        "fgHeading": "#000000",
        "accent": "#007acc",
        "accentHover": "#0062a3"
    },
  },
  {
    id: 'xcode',
    name: 'Xcode',
    category: 'codex',
    theme: 'dark',
    accent: '#41a1f0',
    accentHover: '#5eaff2',
    bg: '#1f1f24',
    topbarBg: '#313136',
    settingsSidebarBg: '#28282d',
    panel: '#333338',
    panelHover: '#3c3c40',
    controlBg: '#2c2c31',
    cardBg: '#2a2a2f',
    border: '#3c3c40',
    borderStrong: '#505054',
    fg: '#e6e6eb',
    fgDim: '#8e8e93',
    fgHeading: '#ffffff',
  light: {
        "bg": "#ffffff",
        "topbarBg": "#f7f7f9",
        "settingsSidebarBg": "#ededf0",
        "panel": "#ffffff",
        "panelHover": "#f2f2f5",
        "controlBg": "#f0f0f4",
        "cardBg": "#ffffff",
        "border": "#e1e1e6",
        "borderStrong": "#c2c2cc",
        "fg": "#000000d9",
        "fgDim": "#6c6c75",
        "fgHeading": "#000000",
        "accent": "#41a1f0",
        "accentHover": "#258de0"
    },
  },
];

export const ACCENT_PRESETS = [
  { label: 'Koralowy (Visiglot)', labelKey: 'themePicker.presets.accentCoral', value: '#d97757' },
  { label: 'Błękitny (ChatGPT)', labelKey: 'themePicker.presets.accentBlue', value: '#3b82f6' },
  { label: 'Szmaragdowy', labelKey: 'themePicker.presets.accentEmerald', value: '#10b981' },
  { label: 'Fioletowy', labelKey: 'themePicker.presets.accentViolet', value: '#8b5cf6' },
  { label: 'Bursztynowy', labelKey: 'themePicker.presets.accentAmber', value: '#f59e0b' },
  { label: 'Karminowy', labelKey: 'themePicker.presets.accentCrimson', value: '#ef4444' },
  { label: 'Różowy', labelKey: 'themePicker.presets.accentPink', value: '#ec4899' },
  { label: 'Cyjan', labelKey: 'themePicker.presets.accentCyan', value: '#06b6d4' },
];

export const BG_PRESETS = [
  { label: 'Ciepły węgiel (Visiglot)', labelKey: 'themePicker.presets.bgWarmCharcoal', value: '#191918' },
  { label: 'Ciemny grafit', labelKey: 'themePicker.presets.bgDarkGraphite', value: '#181818' },
  { label: 'Węgiel (ChatGPT)', labelKey: 'themePicker.presets.bgCharcoal', value: '#212121' },
  { label: 'Czysty węgiel', labelKey: 'themePicker.presets.bgPureCharcoal', value: '#111111' },
  { label: 'OLED Czerń', labelKey: 'themePicker.presets.bgOledBlack', value: '#000000' },
  { label: 'Nocny granat', labelKey: 'themePicker.presets.bgMidnightNavy', value: '#0b1120' },
  { label: 'Nord', labelKey: 'themePicker.presets.bgNord', value: '#242933' },
  { label: 'Papier jasny', labelKey: 'themePicker.presets.bgLightPaper', value: '#faf9f5' },
  { label: 'Czysta biel', labelKey: 'themePicker.presets.bgPureWhite', value: '#ffffff' },
];

export const FG_PRESETS = [
  { label: 'Kość słoniowa (Visiglot)', labelKey: 'themePicker.presets.fgIvory', value: '#faf9f5' },
  { label: 'Czysta biel', labelKey: 'themePicker.presets.fgPureWhite', value: '#ffffff' },
  { label: 'Chłodna biel', labelKey: 'themePicker.presets.fgCoolWhite', value: '#e2e8f0' },
  { label: 'Ciemny grafit', labelKey: 'themePicker.presets.fgDarkGraphite', value: '#1f1e1b' },
];

export const UI_FONTS = [
  { label: 'System', value: 'system' },
  { label: 'Inter', value: 'inter' },
  { label: 'Segoe UI', value: 'segoe' },
  { label: 'Roboto', value: 'roboto' },
  { label: 'Roboto Condensed', value: 'roboto_condensed' },
  { label: 'Poppins', value: 'poppins' },
  { label: 'Fira Sans', value: 'fira_sans' },
];

export const FONT_STYLES = [
  { label: 'Lekki', labelKey: 'themePicker.presets.fontLight', value: 'light', weight: 300 },
  { label: 'Normalny', labelKey: 'themePicker.presets.fontNormal', value: 'normal', weight: 400 },
  { label: 'Średni', labelKey: 'themePicker.presets.fontMedium', value: 'medium', weight: 500 },
  { label: 'Półgruby', labelKey: 'themePicker.presets.fontSemibold', value: 'semibold', weight: 600 },
  { label: 'Pogrubiony', labelKey: 'themePicker.presets.fontBold', value: 'bold', weight: 700 },
];

export const CONTENT_FONTS = [
  { label: 'Taka sama jak czcionka interfejsu', labelKey: 'appearanceSection.sameAsUiFont', value: 'same_as_ui' },
  { label: 'System', value: 'system' },
  { label: 'Inter', value: 'inter' },
  { label: 'Roboto', value: 'roboto' },
  { label: 'Georgia', value: 'georgia' },
  { label: 'Merriweather', value: 'merriweather' },
];

export const CODE_FONTS = [
  { label: 'System', value: 'system' },
  { label: 'Cascadia Code', value: 'cascadia' },
  { label: 'Consolas', value: 'consolas' },
  { label: 'Fira Code', value: 'fira_code' },
  { label: 'JetBrains Mono', value: 'jetbrains_mono' },
];

export const FONT_FAMILY_MAP: Record<string, string> = {
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  inter: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  segoe: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
  roboto: "'Roboto', -apple-system, sans-serif",
  roboto_condensed: "'Roboto Condensed', -apple-system, sans-serif",
  poppins: "'Poppins', sans-serif",
  fira_sans: "'Fira Sans', sans-serif",
};

export const CONTENT_FONT_MAP: Record<string, string> = {
  same_as_ui: 'inherit',
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  inter: "'Inter', sans-serif",
  roboto: "'Roboto', sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
  merriweather: "'Merriweather', Georgia, serif",
};

export const CODE_FONT_MAP: Record<string, string> = {
  system: "ui-monospace, 'Cascadia Code', 'Consolas', monospace",
  cascadia: "'Cascadia Code', Consolas, monospace",
  consolas: "'Consolas', 'Courier New', monospace",
  fira_code: "'Fira Code', Consolas, monospace",
  jetbrains_mono: "'JetBrains Mono', Consolas, monospace",
};

export const FONT_WEIGHT_MAP: Record<string, number> = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
};

/**
 * Resolves font weight and font style (normal, italic, oblique) from a style descriptor.
 * Supports DirectWrite style names ("Regular", "Italic", "Bold", "Bold Italic", "Narrow Bold", "Light", "Semibold", "Black", etc.),
 * as well as legacy/preset values ("normal", "bold", "light", etc.).
 */
export function parseFontStyleAndWeight(styleName: string = 'normal'): {
  weight: number;
  style: 'normal' | 'italic' | 'oblique';
} {
  const s = (styleName || 'normal').trim().toLowerCase();

  // Style detection
  let fontStyle: 'normal' | 'italic' | 'oblique' = 'normal';
  if (s.includes('italic') || s.includes('kursywa')) {
    fontStyle = 'italic';
  } else if (s.includes('oblique')) {
    fontStyle = 'oblique';
  }

  // Weight detection (check longer/compound tokens first)
  let weight = 400;
  if (s.includes('black') || s.includes('heavy')) {
    weight = 900;
  } else if (s.includes('extrabold') || s.includes('extra bold') || s.includes('ultra bold')) {
    weight = 800;
  } else if (
    s.includes('semibold') ||
    s.includes('semi-bold') ||
    s.includes('semi bold') ||
    s.includes('demi') ||
    s.includes('półgrub') ||
    s.includes('półpogrub')
  ) {
    weight = 600;
  } else if (s.includes('bold') || s.includes('pogrubion') || s.includes('negreta')) {
    weight = 700;
  } else if (s.includes('medium') || s.includes('średni')) {
    weight = 500;
  } else if (s.includes('extralight') || s.includes('ultra light') || s.includes('thin')) {
    weight = 200;
  } else if (s.includes('semilight') || s.includes('semi-light')) {
    weight = 350;
  } else if (s.includes('light') || s.includes('cienki') || s.includes('lekki')) {
    weight = 300;
  } else {
    weight = 400;
  }

  return { weight, style: fontStyle };
}

/**
 * Applies all appearance settings directly to the DOM and CSS variables,
 * preserving distinct visual layers and contrasts across sidebar, cards, and page background.
 */
export function applyThemeToDom(ui: Partial<UiSettings> = {}) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const body = document.body;

  // Determine preset (defaults to Visiglot; 'paper' maps to Visiglot's light variant)
  let rawPresetId = (ui.theme_preset as ThemePresetId) || 'visiglot';
  let presetId: ThemePresetId = (rawPresetId as string) === 'paper' ? 'visiglot' : rawPresetId;

  // 1. Theme mode (dark, light, or system)
  let effectiveTheme: 'dark' | 'light' = 'dark';
  if (ui.theme === 'light') {
    effectiveTheme = 'light';
  } else if (ui.theme === 'dark') {
    effectiveTheme = 'dark';
  } else if (ui.theme === 'system') {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    effectiveTheme = prefersDark ? 'dark' : 'light';
  }

  // Handle separate light & dark presets and colors if enabled
  let effectiveAccent = ui.accent_color;
  let effectiveBg = ui.bg_color;
  let effectiveFg = ui.fg_color;
  let effectiveFontFamily = ui.font_family;

  if (ui.separate_light_dark) {
    if (effectiveTheme === 'light') {
      if (ui.light_theme_preset) {
        presetId = ui.light_theme_preset as ThemePresetId;
      }
      if (ui.light_accent_color) effectiveAccent = ui.light_accent_color;
      if (ui.light_bg_color) effectiveBg = ui.light_bg_color;
      if (ui.light_fg_color) effectiveFg = ui.light_fg_color;
      if (ui.light_font_family) effectiveFontFamily = ui.light_font_family;
    } else {
      if (ui.dark_theme_preset) {
        presetId = ui.dark_theme_preset as ThemePresetId;
      }
      if (ui.dark_accent_color) effectiveAccent = ui.dark_accent_color;
      if (ui.dark_bg_color) effectiveBg = ui.dark_bg_color;
      if (ui.dark_fg_color) effectiveFg = ui.dark_fg_color;
      if (ui.dark_font_family) effectiveFontFamily = ui.dark_font_family;
    }
  }

  const preset = THEME_PRESETS.find((p) => p.id === presetId) || THEME_PRESETS[0];
  const palette = getPresetPalette(preset, effectiveTheme);

  const setBoth = (prop: string, val: string) => {
    root.style.setProperty(prop, val);
    if (body) {
      body.style.setProperty(prop, val);
    }
    if (typeof document.querySelector === 'function') {
      const appContainer = document.querySelector<HTMLElement>('.app-container');
      if (appContainer) {
        appContainer.style.setProperty(prop, val);
      }
    }
  };

  root.setAttribute('data-theme', effectiveTheme);
  body.setAttribute('data-theme', effectiveTheme);

  // 2. Accent color
  const isPresetAccent =
    !effectiveAccent ||
    effectiveAccent.toLowerCase() === preset.accent.toLowerCase() ||
    Boolean(preset.light && effectiveAccent.toLowerCase() === preset.light.accent.toLowerCase()) ||
    effectiveAccent.toLowerCase() === palette.accent.toLowerCase();

  const accent = isPresetAccent ? palette.accent : (effectiveAccent || palette.accent);
  const accentHover = isPresetAccent
    ? (palette.accentHover || palette.accent)
    : (palette.accentHover || accent);
  setBoth('--accent', accent);
  setBoth('--accent-hover', accentHover);

  // Contrast calculation (20 - 100, default: 60)
  const contrast = ui.contrast ?? 60;
  setBoth('--contrast-level', `${contrast}`);
  const contrastRatio = contrast / 60;
  setBoth('--contrast-ratio', `${contrastRatio.toFixed(2)}`);

  // Normalized delta: -1.0 (at contrast=20) to 0 (at contrast=60) to +1.0 (at contrast=100)
  const contrastDelta = Math.max(-1, Math.min(1, (contrast - 60) / 40));

  // Contrast adjustment helper for borders, dim text, and layer depth
  const isPresetBg =
    !effectiveBg ||
    effectiveBg.toLowerCase() === preset.bg.toLowerCase() ||
    Boolean(preset.light && effectiveBg.toLowerCase() === preset.light.bg.toLowerCase()) ||
    effectiveBg.toLowerCase() === palette.bg.toLowerCase();

  const bg = isPresetBg ? palette.bg : (effectiveBg || palette.bg);
  const adjustContrast = (baseColor: string, targetType: 'border' | 'dim' | 'card' | 'panel') => {
    if (contrastDelta === 0) return baseColor;

    if (contrastDelta > 0) {
      const factor = contrastDelta;
      if (effectiveTheme === 'dark') {
        if (targetType === 'border') {
          const mixPercent = Math.round(factor * 40);
          return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, white)`;
        }
        if (targetType === 'dim') {
          const mixPercent = Math.round(factor * 45);
          return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, white)`;
        }
        if (targetType === 'card' || targetType === 'panel') {
          const mixPercent = Math.round(factor * 16);
          return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, white)`;
        }
      } else {
        if (targetType === 'border') {
          const mixPercent = Math.round(factor * 40);
          return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, black)`;
        }
        if (targetType === 'dim') {
          const mixPercent = Math.round(factor * 45);
          return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, black)`;
        }
        if (targetType === 'card' || targetType === 'panel') {
          const mixPercent = Math.round(factor * 10);
          return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, black)`;
        }
      }
    } else {
      const soften = Math.abs(contrastDelta);
      if (targetType === 'border') {
        const mixPercent = Math.round(soften * 50);
        return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, ${bg})`;
      }
      if (targetType === 'dim') {
        const mixPercent = Math.round(soften * 35);
        return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, ${bg})`;
      }
      if (targetType === 'card' || targetType === 'panel') {
        const mixPercent = Math.round(soften * 30);
        return `color-mix(in srgb, ${baseColor} ${100 - mixPercent}%, ${bg})`;
      }
    }
    return baseColor;
  };

  // 3. Foreground / Text colors
  const isPresetFg =
    !effectiveFg ||
    effectiveFg.toLowerCase() === preset.fgHeading.toLowerCase() ||
    Boolean(preset.light && effectiveFg.toLowerCase() === preset.light.fgHeading.toLowerCase()) ||
    effectiveFg.toLowerCase() === palette.fgHeading.toLowerCase();

  const fg = isPresetFg ? palette.fgHeading : (effectiveFg || palette.fgHeading);
  setBoth('--fg-heading', fg);
  setBoth('--fg', palette.fg);
  setBoth('--fg-dim', adjustContrast(palette.fgDim, 'dim'));

  // 4. Background & Layer Depth (Sidebars, Cards, Panels)
  setBoth('--bg', bg);

  const isDark = effectiveTheme === 'dark';

  // Hierarchy rules:
  // - Dark mode: Layered dark depth (topbarBg > settingsSidebarBg > bg).
  // - Light mode: Never darken sidebars into heavy/muddy tones.
  //   Sidebars are luminous, clean, and airy (softened with white),
  //   separated by crisp 1px borders, while cards are crisp elevated #ffffff.
  const baseTopbarBg = isPresetBg
    ? (isDark ? palette.topbarBg : `color-mix(in srgb, ${palette.topbarBg} 35%, white)`)
    : (isDark ? `color-mix(in srgb, ${bg} 80%, white)` : `color-mix(in srgb, ${bg} 75%, white)`);

  const baseSettingsSidebarBg = isPresetBg
    ? (isDark ? palette.settingsSidebarBg : `color-mix(in srgb, ${palette.settingsSidebarBg} 28%, white)`)
    : (isDark ? `color-mix(in srgb, ${bg} 90%, white)` : `color-mix(in srgb, ${bg} 85%, white)`);

  const baseCardBg = isPresetBg
    ? palette.cardBg
    : (isDark ? `color-mix(in srgb, ${bg} 84%, white)` : '#ffffff');

  const baseControlBg = isPresetBg
    ? (isDark ? palette.controlBg : `color-mix(in srgb, ${palette.controlBg || bg} 40%, white)`)
    : (isDark ? `color-mix(in srgb, ${bg} 74%, white)` : `color-mix(in srgb, ${bg} 92%, black)`);

  const basePanel = isPresetBg
    ? palette.panel
    : (isDark ? `color-mix(in srgb, ${bg} 78%, white)` : '#ffffff');

  const basePanelHover = isPresetBg
    ? (isDark ? palette.panelHover : `color-mix(in srgb, ${palette.panelHover || bg} 50%, white)`)
    : (isDark ? `color-mix(in srgb, ${bg} 70%, white)` : `color-mix(in srgb, ${bg} 95%, black)`);

  const baseBorder = isPresetBg
    ? palette.border
    : (isDark ? `color-mix(in srgb, ${bg} 68%, white)` : `color-mix(in srgb, ${bg} 85%, black)`);

  const baseBorderStrong = isPresetBg
    ? palette.borderStrong
    : (isDark ? `color-mix(in srgb, ${bg} 58%, white)` : `color-mix(in srgb, ${bg} 75%, black)`);

  const resolvedTopbarBg = adjustContrast(baseTopbarBg, 'card');
  setBoth('--topbar-bg', resolvedTopbarBg);
  setBoth('--settings-sidebar-bg', adjustContrast(baseSettingsSidebarBg, 'card'));
  setBoth('--bg-card', adjustContrast(baseCardBg, 'card'));
  setBoth('--control-bg', adjustContrast(baseControlBg, 'panel'));
  setBoth('--panel', adjustContrast(basePanel, 'panel'));
  setBoth('--panel-hover', adjustContrast(basePanelHover, 'panel'));
  setBoth('--border', adjustContrast(baseBorder, 'border'));
  setBoth('--border-strong', adjustContrast(baseBorderStrong, 'border'));
  setBoth('--active-bg', adjustContrast(baseControlBg, 'panel'));
  setBoth('--chip-bg', adjustContrast(baseControlBg, 'panel'));
  setBoth('--surface', adjustContrast(basePanel, 'panel'));
  setBoth('--surface-hover', adjustContrast(basePanelHover, 'panel'));
  setBoth('--bg-input', adjustContrast(baseControlBg, 'panel'));
  setBoth('--menu-bg', adjustContrast(baseCardBg, 'card'));
  setBoth('--menu-fg', fg);

  // 5. UI Font & Sizes
  const uiFontSize = ui.ui_font_size ?? 14;
  const codeFontSize = ui.code_font_size ?? 12;

  setBoth('--ui-font-size', `${uiFontSize}px`);
  setBoth('--ui-font-scale', `${uiFontSize / 14}`);
  setBoth('--code-font-size', `${codeFontSize}px`);
  if (root && root.style && typeof root.style.setProperty === 'function') {
    root.style.setProperty('font-size', `${(uiFontSize / 14) * 16}px`);
  }

  // UI Font family and style
  const uiFontKey = effectiveFontFamily || 'system';
  const uiFontFamily =
    FONT_FAMILY_MAP[uiFontKey] ||
    (uiFontKey !== 'system' ? `"${uiFontKey}", sans-serif` : FONT_FAMILY_MAP.system);
  setBoth('--ui-font-family', uiFontFamily);

  const uiStyleParsed = parseFontStyleAndWeight(ui.ui_font_style || 'normal');
  setBoth('--ui-font-weight', `${uiStyleParsed.weight}`);
  setBoth('--ui-font-style', uiStyleParsed.style);

  // Content font family and style
  const contentFontKey = ui.content_font || 'same_as_ui';
  const contentFontFamily =
    CONTENT_FONT_MAP[contentFontKey] ||
    (contentFontKey !== 'same_as_ui' ? `"${contentFontKey}", sans-serif` : 'inherit');
  setBoth('--content-font-family', contentFontFamily);

  if (contentFontKey === 'same_as_ui' && (!ui.content_font_style || ui.content_font_style === 'normal')) {
    setBoth('--content-font-weight', 'inherit');
    setBoth('--content-font-style', 'inherit');
  } else {
    const contentStyleParsed = parseFontStyleAndWeight(ui.content_font_style || 'normal');
    setBoth('--content-font-weight', `${contentStyleParsed.weight}`);
    setBoth('--content-font-style', contentStyleParsed.style);
  }

  // Code font family and style
  const codeFontKey = ui.code_font || 'system';
  const codeFontFamily =
    CODE_FONT_MAP[codeFontKey] ||
    (codeFontKey !== 'system' ? `"${codeFontKey}", monospace` : CODE_FONT_MAP.system);
  setBoth('--code-font-family', codeFontFamily);

  const codeStyleParsed = parseFontStyleAndWeight(ui.code_font_style || 'normal');
  setBoth('--code-font-weight', `${codeStyleParsed.weight}`);
  setBoth('--code-font-style', codeStyleParsed.style);

  // 6. Motion (Reduce motion: system | enabled | disabled)
  const motion = ui.reduce_motion || 'system';
  let shouldReduceMotion = false;
  if (motion === 'enabled') {
    shouldReduceMotion = true;
  } else if (motion === 'system') {
    shouldReduceMotion = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
  if (shouldReduceMotion) {
    root.setAttribute('data-reduce-motion', 'true');
  } else {
    root.removeAttribute('data-reduce-motion');
  }

  // 7. Translucent sidebar (only active when explicitly enabled)
  if (ui.translucent_sidebar === true) {
    root.setAttribute('data-translucent-sidebar', 'true');
  } else {
    root.removeAttribute('data-translucent-sidebar');
  }

  // Clean up legacy experimental attributes
  root.removeAttribute('data-pointer-cursors');
  body.removeAttribute('data-pointer-cursors');
  root.removeAttribute('data-diff-markers');

  // Sync to localStorage
  const storagePrefix = themeEngineConfig.storagePrefix ?? 'ocr_';
  try {
    localStorage.setItem(`${storagePrefix}theme`, effectiveTheme);
    localStorage.setItem(`${storagePrefix}theme_preset`, presetId);
    if (accent) localStorage.setItem(`${storagePrefix}accent`, accent);
    if (bg) localStorage.setItem(`${storagePrefix}bg`, bg);
    if (fg) localStorage.setItem(`${storagePrefix}fg`, fg);
    if (ui.font_family) localStorage.setItem(`${storagePrefix}font_family`, ui.font_family);
    localStorage.setItem(`${storagePrefix}ui_font_size`, `${uiFontSize}`);
    localStorage.setItem(`${storagePrefix}code_font_size`, `${codeFontSize}`);
    localStorage.setItem(`${storagePrefix}reduce_motion`, motion);
    localStorage.setItem(
      `${storagePrefix}translucent_sidebar`,
      ui.translucent_sidebar === true ? 'true' : 'false'
    );
    localStorage.setItem(`${storagePrefix}contrast`, `${contrast}`);
    localStorage.removeItem(`${storagePrefix}use_pointer_cursors`);
    localStorage.removeItem(`${storagePrefix}diff_markers`);
  } catch {}

  // 11. Synchronize native window titlebar (minimize, maximize, close buttons bar) with sidebar background
  const finalSidebarBg = resolveCssColor(resolvedTopbarBg);
  const finalFg = resolveCssColor(palette.fgHeading || palette.fg || (effectiveTheme === 'dark' ? '#faf9f5' : '#1f1e1b'));
  syncWindowThemeColor(finalSidebarBg, finalFg, effectiveTheme === 'dark');
}

/**
 * Resolves any valid CSS color string (including color-mix, CSS variables, etc.) into an RGB/Hex string.
 */
export function resolveCssColor(colorStr: string): string {
  if (typeof document === 'undefined') return colorStr;
  try {
    // 1. Try Canvas 2D context to canonicalize any color (color-mix, css variables, lab, oklab, hsl) to #rrggbb hex!
    if (typeof document.createElement === 'function') {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = colorStr;
        const fill = ctx.fillStyle;
        if (fill && fill.startsWith('#')) {
          return fill;
        }
      }
    }

    // 2. Fallback to DOM element computed style
    const container = document.body || document.documentElement;
    if (!container) return colorStr;
    const div = document.createElement('div');
    div.style.color = colorStr;
    container.appendChild(div);
    const computed = window.getComputedStyle(div).color;
    container.removeChild(div);
    return computed || colorStr;
  } catch {
    return colorStr;
  }
}


export function syncWindowThemeColor(bgColor: string, textColor?: string, isDark?: boolean) {
  if (typeof window === "undefined") return;
  if (themeEngineConfig.syncWindowTheme) {
    try {
      Promise.resolve(themeEngineConfig.syncWindowTheme(bgColor, textColor, isDark)).catch(() => {});
      return;
    } catch {
      // Ignore sync callback errors
    }
  }
  try {
    const globalInvoke = (window as unknown as {
      __TAURI__?: { core?: { invoke: (cmd: string, args?: unknown) => Promise<unknown> } };
    }).__TAURI__?.core?.invoke;
    if (typeof globalInvoke === "function") {
      globalInvoke("set_window_theme_color", {
        bgColor,
        textColor: textColor || null,
        isDark: isDark ?? null,
      }).catch(() => {});
    }
  } catch {}
}

export function exportThemeConfig(
  ui: Partial<UiSettings>,
  targetMode?: 'light' | 'dark',
  filenamePrefix: string = themeEngineConfig.exportFilePrefix || 'app'
) {
  let themeName = ui.theme_preset || 'visiglot';
  let exportData: Record<string, unknown>;

  if (targetMode === 'light') {
    themeName = ui.light_theme_preset || ui.theme_preset || 'visiglot';
    const preset = THEME_PRESETS.find((p) => p.id === themeName) || THEME_PRESETS[0];
    const pal = getPresetPalette(preset, 'light');
    exportData = {
      mode: 'light',
      theme_preset: themeName,
      accent_color: ui.light_accent_color || pal.accent,
      bg_color: ui.light_bg_color || pal.bg,
      fg_color: ui.light_fg_color || pal.fgHeading,
      font_family: ui.light_font_family || ui.font_family || 'system',
      ui_font_size: ui.ui_font_size ?? 14,
      code_font_size: ui.code_font_size ?? 12,
      reduce_motion: ui.reduce_motion || 'system',
    };
  } else if (targetMode === 'dark') {
    themeName = ui.dark_theme_preset || ui.theme_preset || 'visiglot';
    const preset = THEME_PRESETS.find((p) => p.id === themeName) || THEME_PRESETS[0];
    const pal = getPresetPalette(preset, 'dark');
    exportData = {
      mode: 'dark',
      theme_preset: themeName,
      accent_color: ui.dark_accent_color || pal.accent,
      bg_color: ui.dark_bg_color || pal.bg,
      fg_color: ui.dark_fg_color || pal.fgHeading,
      font_family: ui.dark_font_family || ui.font_family || 'system',
      ui_font_size: ui.ui_font_size ?? 14,
      code_font_size: ui.code_font_size ?? 12,
      reduce_motion: ui.reduce_motion || 'system',
    };
  } else {
    exportData = {
      theme: ui.theme || 'dark',
      theme_preset: ui.theme_preset || 'visiglot',
      light_theme_preset: ui.light_theme_preset,
      dark_theme_preset: ui.dark_theme_preset,
      accent_color: ui.accent_color || '#d97757',
      bg_color: ui.bg_color || '#191918',
      fg_color: ui.fg_color || '#faf9f5',
      light_accent_color: ui.light_accent_color,
      dark_accent_color: ui.dark_accent_color,
      light_bg_color: ui.light_bg_color,
      dark_bg_color: ui.dark_bg_color,
      light_fg_color: ui.light_fg_color,
      dark_fg_color: ui.dark_fg_color,
      font_family: ui.font_family || 'system',
      light_font_family: ui.light_font_family,
      dark_font_family: ui.dark_font_family,
      ui_font_size: ui.ui_font_size ?? 14,
      code_font_size: ui.code_font_size ?? 12,
      reduce_motion: ui.reduce_motion || 'system',
      separate_light_dark: ui.separate_light_dark ?? false,
      ui_font_style: ui.ui_font_style || 'normal',
      content_font: ui.content_font || 'same_as_ui',
      content_font_style: ui.content_font_style || 'normal',
      code_font: ui.code_font || 'system',
      code_font_style: ui.code_font_style || 'normal',
      translucent_sidebar: ui.translucent_sidebar === true,
      contrast: ui.contrast ?? 60,
      sidebar_show_language: ui.sidebar_show_language !== false,
      sidebar_show_theme_toggle: ui.sidebar_show_theme_toggle !== false,
      sidebar_show_logs: ui.sidebar_show_logs !== false,
    };
  }

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const suffix = targetMode ? '-' + targetMode : '';
  a.download = filenamePrefix + "-theme-" + themeName + suffix + ".json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Default advanced appearance settings matching ChatGPT defaults
 */
export const DEFAULT_ADVANCED_UI_SETTINGS: Record<string, unknown> = {
  ui_font_size: 14,
  code_font_size: 12,
  reduce_motion: 'system',
  separate_light_dark: false,
  ui_font_style: 'normal',
  content_font: 'same_as_ui',
  content_font_style: 'normal',
  code_font: 'system',
  code_font_style: 'normal',
  translucent_sidebar: false,
  contrast: 60,
  sidebar_show_language: true,
  sidebar_show_theme_toggle: true,
  sidebar_show_logs: true,
};

/**
 * Checks whether any advanced UI setting is customized away from defaults
 */
export function isAdvancedUiCustomized(ui?: Partial<UiSettings>): boolean {
  if (!ui) return false;
  return (
    (ui.ui_font_size != null && ui.ui_font_size !== 14) ||
    (ui.code_font_size != null && ui.code_font_size !== 12) ||
    (ui.reduce_motion != null && ui.reduce_motion !== 'system') ||
    ui.separate_light_dark === true ||
    (ui.ui_font_style != null && ui.ui_font_style !== 'normal') ||
    (ui.content_font != null && ui.content_font !== 'same_as_ui') ||
    (ui.content_font_style != null && ui.content_font_style !== 'normal') ||
    (ui.code_font != null && ui.code_font !== 'system') ||
    (ui.code_font_style != null && ui.code_font_style !== 'normal') ||
    ui.translucent_sidebar === true ||
    (ui.contrast != null && ui.contrast !== 60) ||
    ui.sidebar_show_language === false ||
    ui.sidebar_show_theme_toggle === false ||
    ui.sidebar_show_logs === false
  );
}
