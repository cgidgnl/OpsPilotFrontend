import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const storageKey = 'opspilot-color-theme';

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = '';
    TestBed.configureTestingModule({});
  });

  it('starts in light mode when no explicit preference is saved', () => {
    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe('light');
    expect(theme.isDark()).toBe(false);
    expect(theme.switchLabel()).toBe('Switch to dark mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('toggles theme, updates the document, and persists the selection', () => {
    const theme = TestBed.inject(ThemeService);

    theme.toggle();

    expect(theme.theme()).toBe('dark');
    expect(theme.isDark()).toBe(true);
    expect(theme.switchLabel()).toBe('Switch to light mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(window.localStorage.getItem(storageKey)).toBe('dark');
  });

  it('uses a saved valid preference on initialization', () => {
    window.localStorage.setItem(storageKey, 'dark');

    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('ignores an invalid saved preference', () => {
    window.localStorage.setItem(storageKey, 'blue');

    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe('light');
  });
});
