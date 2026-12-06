export interface UiSettings {
  theme: 'dark' | 'light' | 'system';
  scaling: string;
  global_hotkey?: string;
  selection_hotkey?: string;
  replace_hotkey?: string;
  dictation_hotkey?: string;
  sound_cues_enabled?: boolean;
  theme_preset?: string;
  light_theme_preset?: string;
  dark_theme_preset?: string;
  light_accent_color?: string;
  dark_accent_color?: string;
  light_bg_color?: string;
  dark_bg_color?: string;
  light_fg_color?: string;
  dark_fg_color?: string;
  light_font_family?: string;
  dark_font_family?: string;
  accent_color?: string;
  bg_color?: string;
  fg_color?: string;
  font_family?: string;
  ui_font_size?: number;
  code_font_size?: number;
  reduce_motion?: 'system' | 'enabled' | 'disabled';
  separate_light_dark?: boolean;
  ui_font_style?: string;
  content_font?: string;
  content_font_style?: string;
  code_font?: string;
  code_font_style?: string;
  translucent_sidebar?: boolean;
  contrast?: number;
  sidebar_show_language?: boolean;
  sidebar_show_theme_toggle?: boolean;
  sidebar_show_logs?: boolean;
}

export interface SystemFontStyle {
  name: string;
  weight: number;
  style: string;
}

export interface SystemFontFamily {
  name: string;
  styles: SystemFontStyle[];
}

export interface SystemDiagnostics {
  app_version: string;
  os: string;
  arch: string;
  log_dir: string;
  log_file?: string;
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  message: string;
  type: ToastType;
  details?: unknown;
}
