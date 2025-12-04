import { Injectable, Inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

export interface AccessibilitySettings {
  fontSize: 'normal' | 'large' | 'extra-large';
  theme: 'light' | 'dark' | 'high-contrast';
  highContrast: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AccessibilityService {
  private readonly API_URL = 'http://localhost:5000/api'; // Flask API
  private readonly DEFAULT_SETTINGS: AccessibilitySettings = {
    fontSize: 'normal',
    theme: 'light',
    highContrast: false
  };

  private settingsSubject = new BehaviorSubject<AccessibilitySettings>(this.DEFAULT_SETTINGS);
  public settings$: Observable<AccessibilitySettings> = this.settingsSubject.asObservable();

  constructor(@Inject(HttpClient) private http: HttpClient) {
    this.loadSettings();
  }

  private loadSettings(): void {
    const username = this.getCurrentUsername();
    if (!username) {
      this.settingsSubject.next(this.DEFAULT_SETTINGS);
      this.applySettings(this.DEFAULT_SETTINGS);
      return;
    }

    // Cargar desde la base de datos
    this.http.get<any>(`${this.API_URL}/accessibility?username=${username}`).pipe(
      map(response => {
        if (response.exito && response.settings) {
          const settings: AccessibilitySettings = {
            fontSize: response.settings.fontSize || this.DEFAULT_SETTINGS.fontSize,
            theme: response.settings.theme || this.DEFAULT_SETTINGS.theme,
            highContrast: response.settings.highContrast || false
          };
          this.settingsSubject.next(settings);
          this.applySettings(settings);
          return settings;
        }
        this.settingsSubject.next(this.DEFAULT_SETTINGS);
        this.applySettings(this.DEFAULT_SETTINGS);
        return this.DEFAULT_SETTINGS;
      }),
      catchError(() => {
        this.settingsSubject.next(this.DEFAULT_SETTINGS);
        this.applySettings(this.DEFAULT_SETTINGS);
        return of(this.DEFAULT_SETTINGS);
      })
    ).subscribe();
  }

  getSettings(): AccessibilitySettings {
    return this.settingsSubject.value;
  }

  updateSettings(updates: Partial<AccessibilitySettings>): void {
    const currentSettings = this.settingsSubject.value;
    const newSettings: AccessibilitySettings = {
      ...currentSettings,
      ...updates
    };

    const username = this.getCurrentUsername();
        if (username) {
      // Guardar en la base de datos
      this.http.post<any>(`${this.API_URL}/accessibility`, {
        username: username,
        fontSize: newSettings.fontSize,
        theme: newSettings.theme,
        highContrast: newSettings.highContrast
      }).pipe(
        map(response => {
          if (response.exito) {
            this.settingsSubject.next(newSettings);
            this.applySettings(newSettings);
          }
        }),
        catchError(() => {
          // Si falla, aplicar los cambios localmente de todos modos
          this.settingsSubject.next(newSettings);
          this.applySettings(newSettings);
          return of(null);
        })
      ).subscribe();
    } else {
      // Si no hay usuario, aplicar solo localmente
      this.settingsSubject.next(newSettings);
      this.applySettings(newSettings);
    }
  }

  resetSettings(): void {
    const username = this.getCurrentUsername();
    if (username) {
      // Resetear a valores por defecto
      this.http.post<any>(`${this.API_URL}/accessibility`, {
        username: username,
        fontSize: this.DEFAULT_SETTINGS.fontSize,
        theme: this.DEFAULT_SETTINGS.theme,
        highContrast: this.DEFAULT_SETTINGS.highContrast
      }).pipe(
        map(response => {
          if (response.exito) {
            this.settingsSubject.next(this.DEFAULT_SETTINGS);
            this.applySettings(this.DEFAULT_SETTINGS);
          }
        }),
        catchError(() => {
          this.settingsSubject.next(this.DEFAULT_SETTINGS);
          this.applySettings(this.DEFAULT_SETTINGS);
          return of(null);
        })
      ).subscribe();
    } else {
      this.settingsSubject.next(this.DEFAULT_SETTINGS);
      this.applySettings(this.DEFAULT_SETTINGS);
    }
  }

  private applySettings(settings: AccessibilitySettings): void {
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
  }

  private getCurrentUsername(): string | null {
    const authData = sessionStorage.getItem('handtalk_auth');
    if (authData) {
      try {
        const data = JSON.parse(authData);
        return data.username || null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

