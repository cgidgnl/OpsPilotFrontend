import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type ColorTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'opspilot-color-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly browser = isPlatformBrowser(this.platformId);
  private readonly mediaQuery =
    this.browser && typeof this.document.defaultView?.matchMedia === 'function'
      ? this.document.defaultView.matchMedia('(prefers-color-scheme: dark)')
      : undefined;
  private readonly themeState = signal<ColorTheme>(this.getInitialTheme());
  private hasExplicitPreference = false;

  readonly theme = this.themeState.asReadonly();
  readonly isDark = computed(() => this.theme() === 'dark');
  readonly switchLabel = computed(() => `Switch to ${this.isDark() ? 'light' : 'dark'} mode`);

  constructor() {
    if (!this.browser) {
      return;
    }

    this.hasExplicitPreference = this.readStoredTheme() !== null;
    this.applyTheme(this.theme());
    this.mediaQuery?.addEventListener('change', this.onSystemThemeChange);
  }

  toggle(): void {
    this.hasExplicitPreference = true;
    const nextTheme = this.isDark() ? 'light' : 'dark';
    this.themeState.set(nextTheme);
    this.applyTheme(nextTheme);

    try {
      this.document.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Keep the in-memory preference when browser storage is unavailable.
    }
  }

  private readonly onSystemThemeChange = (event: MediaQueryListEvent): void => {
    if (this.hasExplicitPreference) {
      return;
    }

    const nextTheme = event.matches ? 'dark' : 'light';
    this.themeState.set(nextTheme);
    this.applyTheme(nextTheme);
  };

  private getInitialTheme(): ColorTheme {
    const storedTheme = this.readStoredTheme();
    if (storedTheme) {
      return storedTheme;
    }

    return this.mediaQuery?.matches ? 'dark' : 'light';
  }

  private readStoredTheme(): ColorTheme | null {
    if (!this.browser) {
      return null;
    }

    try {
      const storedTheme = this.document.defaultView?.localStorage.getItem(THEME_STORAGE_KEY);
      return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : null;
    } catch {
      return null;
    }
  }

  private applyTheme(theme: ColorTheme): void {
    const root = this.document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
  }
}
