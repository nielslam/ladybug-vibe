import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'lb-advanced';

/**
 * Eenvoudig of Geavanceerd. Eenvoudig (standaard) toont alleen wat je nodig hebt om een run te onderzoeken,
 * te vergelijken en als test te bewaren; Geavanceerd toont alle oorspronkelijke Ladybug-bediening
 * (views, stub-strategieën, metadata, upload, Larva, in-progress, enz.). Onthouden per browser.
 */
@Injectable({ providedIn: 'root' })
export class LayoutModeService {
  readonly advanced = signal<boolean>(LayoutModeService.read());

  toggle(): void {
    this.set(!this.advanced());
  }

  set(value: boolean): void {
    this.advanced.set(value);
    try {
      localStorage.setItem(STORAGE_KEY, value ? 'true' : 'false');
    } catch {
      // geen opslag beschikbaar: alleen voor deze sessie
    }
  }

  private static read(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
