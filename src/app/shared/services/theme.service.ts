import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { FfTheme } from '@frankframework/ui-angular';

/**
 * Thema (licht/donker) en dichtheid. De library-store `FfTheme` zet `data-theme` en `data-density` op
 * <html> en bewaart de keuze in localStorage (`ff-theme`, `ff-density`); het inline script in
 * index.html doet hetzelfde vóór de eerste paint. Monaco heeft een eigen, globaal thema: dat volgt
 * `data-theme` via een MutationObserver.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly ffTheme = inject(FfTheme);
  /** Het thema dat nu op de pagina staat. */
  readonly theme = signal<'light' | 'dark'>(ThemeService.current());

  constructor() {
    const observer = new MutationObserver(() => {
      this.theme.set(ThemeService.current());
      ThemeService.applyMonacoTheme();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  readonly density = (): 'compact' | 'comfortable' => this.ffTheme.density();

  toggleTheme(): void {
    this.ffTheme.setPreference(this.theme() === 'dark' ? 'light' : 'dark');
  }

  toggleDensity(): void {
    this.ffTheme.setDensity(this.ffTheme.density() === 'compact' ? 'comfortable' : 'compact');
  }

  /** Monaco-thema bij het huidige paginathema; voor `theme` bij het aanmaken van een editor. */
  static monacoTheme(): string {
    return ThemeService.current() === 'dark' ? 'vs-dark' : 'vs';
  }

  static applyMonacoTheme(): void {
    const m = (globalThis as unknown as { monaco?: { editor?: { setTheme(t: string): void } } }).monaco;
    m?.editor?.setTheme(ThemeService.monacoTheme());
  }

  private static current(): 'light' | 'dark' {
    return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
  }
}
