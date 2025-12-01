import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface AccessibilitySettings {
  fontSize: 'normal' | 'large' | 'extra-large';
  theme: 'light' | 'dark' | 'high-contrast';
  highContrast: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AccessibilityService {
  private readonly STORAGE_KEY = 'handtalk_accessibility';
  private settingsSubject = new BehaviorSubject<AccessibilitySettings>(this.getDefaultSettings());
  public settings$ = this.settingsSubject.asObservable();

  constructor() {
    this.loadSettings();
    this.applySettings();
  }

  private getDefaultSettings(): AccessibilitySettings {
    return {
      fontSize: 'normal',
      theme: 'light',
      highContrast: false
    };
  }

  private loadSettings(): void {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved) {
      try {
        const settings = JSON.parse(saved);
        this.settingsSubject.next({ ...this.getDefaultSettings(), ...settings });
      } catch {
        this.settingsSubject.next(this.getDefaultSettings());
      }
    }
  }

  getSettings(): AccessibilitySettings {
    return this.settingsSubject.value;
  }

  updateSettings(settings: Partial<AccessibilitySettings>): void {
    const currentSettings = this.settingsSubject.value;
    const newSettings = { ...currentSettings, ...settings };
    this.settingsSubject.next(newSettings);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(newSettings));
    this.applySettings();
  }

  resetSettings(): void {
    const defaultSettings = this.getDefaultSettings();
    this.settingsSubject.next(defaultSettings);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(defaultSettings));
    this.applySettings();
  }

  private applySettings(): void {
    const settings = this.settingsSubject.value;
    const root = document.documentElement;

    // Aplicar tamaño de fuente
    root.classList.remove('font-normal', 'font-large', 'font-extra-large');
    root.classList.add(`font-${settings.fontSize}`);

    // Aplicar tema
    root.classList.remove('theme-light', 'theme-dark', 'theme-high-contrast');
    root.classList.add(`theme-${settings.theme}`);

    // Aplicar alto contraste
    if (settings.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    // Aplicar estilos CSS variables
    this.applyCSSVariables(settings);
  }

  private applyCSSVariables(settings: AccessibilitySettings): void {
    const root = document.documentElement;

    // Tamaños de fuente
    const fontSizeMap = {
      'normal': '16px',
      'large': '20px',
      'extra-large': '24px'
    };

    // Temas
    if (settings.theme === 'dark') {
      root.style.setProperty('--bg-primary', '#1a1a1a');
      root.style.setProperty('--bg-secondary', '#2d2d2d');
      root.style.setProperty('--text-primary', '#ffffff');
      root.style.setProperty('--text-secondary', '#e0e0e0');
      root.style.setProperty('--border-color', '#444444');
    } else if (settings.theme === 'high-contrast') {
      root.style.setProperty('--bg-primary', '#000000');
      root.style.setProperty('--bg-secondary', '#ffffff');
      root.style.setProperty('--text-primary', '#ffffff');
      root.style.setProperty('--text-secondary', '#000000');
      root.style.setProperty('--border-color', '#ffffff');
    } else {
      root.style.setProperty('--bg-primary', '#ffffff');
      root.style.setProperty('--bg-secondary', '#f8f9fa');
      root.style.setProperty('--text-primary', '#2c3e50');
      root.style.setProperty('--text-secondary', '#495057');
      root.style.setProperty('--border-color', '#dee2e6');
    }

    root.style.setProperty('--base-font-size', fontSizeMap[settings.fontSize]);
  }
}

