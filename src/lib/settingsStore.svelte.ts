// App settings, separate from the game and saved names. Stored as
// { theme, numberPad, keepAwake, reorder } under STORAGE_KEY. The inline script in index.html reads the
// same keys to apply the theme before the app loads (no light flash), so keep the two in sync
// if the format changes.

export const STORAGE_KEY = 'molkky-settings-v3';
// Older formats, carried over once and then removed:
// v2 was { theme, numberPad, keepAwake } (v3 added reorder), v1 was { darkMode }.
export const V2_STORAGE_KEY = 'molkky-settings-v2';
export const OLD_STORAGE_KEY = 'molkky-settings-v1';

// theme: 'system' follows the phone's light/dark setting.
// numberPad: enter points on a 1-12 pad instead of tapping pins.
// keepAwake: keep the screen on while a game is in progress.
// reorder: how Setup reorders players and teams, a drag handle or up/down arrow buttons.
export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export const REORDERS = ['drag', 'arrows'] as const;
export type Reorder = (typeof REORDERS)[number];
export type Settings = { theme: Theme; numberPad: boolean; keepAwake: boolean; reorder: Reorder };

const DEFAULTS: Settings = { theme: 'system', numberPad: false, keepAwake: true, reorder: 'drag' };

// Page and browser-bar colours (match --bg in app.css for each theme)
const THEME_COLOR = { light: '#f4f1e8', dark: '#171a14' };

export const settings = $state<Settings>({ ...DEFAULTS });

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((k) => own.includes(k));
}

// Strict: exactly { theme, numberPad: boolean, keepAwake: boolean, reorder }, nothing else.
export function isValidSettings(value: unknown): value is Settings {
  return (
    isPlainObject(value) &&
    hasExactKeys(value, ['theme', 'numberPad', 'keepAwake', 'reorder']) &&
    THEMES.includes(value.theme as Theme) &&
    typeof value.numberPad === 'boolean' &&
    typeof value.keepAwake === 'boolean' &&
    REORDERS.includes(value.reorder as Reorder)
  );
}

// The v2 format: exactly { theme, numberPad: boolean, keepAwake: boolean }.
function isValidV2Settings(value: unknown): value is Omit<Settings, 'reorder'> {
  return (
    isPlainObject(value) &&
    hasExactKeys(value, ['theme', 'numberPad', 'keepAwake']) &&
    THEMES.includes(value.theme as Theme) &&
    typeof value.numberPad === 'boolean' &&
    typeof value.keepAwake === 'boolean'
  );
}

// The v1 format: exactly { darkMode: boolean }.
function isValidOldSettings(value: unknown): value is { darkMode: boolean } {
  return (
    isPlainObject(value) && hasExactKeys(value, ['darkMode']) && typeof value.darkMode === 'boolean'
  );
}

// null where matchMedia is missing (old browsers, jsdom): 'system' then means light.
const systemDark =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

function applyTheme() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && !!systemDark?.matches);
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLOR[dark ? 'dark' : 'light']);
}

// Follow the phone switching light/dark while the app is open (only matters for 'system').
systemDark?.addEventListener('change', applyTheme);

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode, full); the setting lasts only this visit
  }
}

// Reads the stored settings. A missing or bad value gives the defaults and never throws.
export function loadSettings() {
  Object.assign(settings, DEFAULTS);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored: unknown = JSON.parse(raw);
      if (isValidSettings(stored)) Object.assign(settings, stored);
    } else {
      migrateOld();
    }
  } catch {
    // Corrupt value: ignore it, the next save overwrites it
  }
  applyTheme();
}

// No v3 save yet: carry over v2 (if valid, reorder gets the default) or else v1, save as v3,
// drop the old keys. v1 had no "follow the phone" option, so dark stays dark and light (also
// the old default) becomes 'system'.
function migrateOld() {
  const v2 = localStorage.getItem(V2_STORAGE_KEY);
  const v1 = localStorage.getItem(OLD_STORAGE_KEY);
  if (v2 === null && v1 === null) return;
  try {
    const old: unknown = JSON.parse(v2 ?? 'null');
    if (isValidV2Settings(old)) Object.assign(settings, old);
  } catch {
    // Corrupt v2 value: try v1, else defaults
  }
  if (v2 === null) {
    try {
      const old: unknown = JSON.parse(v1 ?? 'null');
      if (isValidOldSettings(old) && old.darkMode) settings.theme = 'dark';
    } catch {
      // Corrupt v1 value: defaults
    }
  }
  save();
  localStorage.removeItem(V2_STORAGE_KEY);
  localStorage.removeItem(OLD_STORAGE_KEY);
}

export function setTheme(theme: Theme) {
  settings.theme = theme;
  applyTheme();
  save();
}

export function setNumberPad(on: boolean) {
  settings.numberPad = on;
  save();
}

export function setKeepAwake(on: boolean) {
  settings.keepAwake = on;
  save();
}

export function setReorder(reorder: Reorder) {
  settings.reorder = reorder;
  save();
}

loadSettings();
