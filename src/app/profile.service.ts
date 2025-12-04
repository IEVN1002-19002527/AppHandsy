import { Injectable, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';

export interface ActivityHistory {
  date: string;
  module: string;
  lessons: number;
  timeMinutes: number;
}

export interface UserProfile {
  username: string;
  email: string;
  fullName: string;
  educationalLevel: string;
  learningPreferences: string[];
  profilePhoto: string | null;
  notifications: {
    email: boolean;
    push: boolean;
    lessons: boolean;
    achievements: boolean;
  };
  language: string;
  statistics: {
    lessonsCompleted: number;
    totalTimeMinutes: number;
    achievements: string[];
    lastActivity: string;
    moduleProgress: {
      letras: number;
      numeros: number;
      dias: number;
      meses: number;
      palabras: number;
      traductor: number;
    };
    activityHistory: ActivityHistory[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  // API Flask en lugar de PHP
  private readonly API_URL = 'http://localhost:5000/api'; // Flask API

  constructor(@Inject(HttpClient) private http: HttpClient) {}

  // Método síncrono - retorna null ya que solo usamos base de datos (asíncrono)
  getProfile(username: string): UserProfile | null {
    // No usar localStorage, solo base de datos
    // Este método síncrono retorna null, usar getProfileAsync para obtener datos reales
    return null;
  }

  getProfileAsync(username: string): Observable<UserProfile | null> {
    return this.http.get<any>(`${this.API_URL}/profile?action=getProfile&username=${username}`).pipe(
      map(response => {
        if (response.exito && response.profile) {
          return response.profile as UserProfile;
        }
        return null;
      }),
      catchError(() => {
        // Solo base de datos, no usar localStorage
        return of(null);
      })
    );
  }

  getAllProfiles(): UserProfile[] {
    // No usar localStorage, solo base de datos
    // Este método síncrono retorna array vacío, usar getAllProfilesAsync para obtener datos reales
    return [];
  }

  getAllProfilesAsync(): Observable<UserProfile[]> {
    return this.http.get<any>(`${this.API_URL}/profile?action=getAllProfiles`).pipe(
      map(response => response.exito ? response.profiles : []),
      catchError(() => {
        // Solo base de datos, no usar localStorage
        return of([]);
      })
    );
  }

  saveProfile(profile: UserProfile): void {
    // Solo guardar en base de datos, no usar localStorage
    this.saveProfileAsync(profile).subscribe();
  }

  saveProfileAsync(profile: UserProfile): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/profile`, {
      action: 'saveProfile',
      profile: profile
    }).pipe(
      map(response => response.exito || false),
      catchError(() => {
        // Solo base de datos, retornar false si falla
        return of(false);
      })
    );
  }

  initializeProfile(username: string, email: string): UserProfile {
    // Crear perfil inicial y guardarlo en base de datos
    const newProfile: UserProfile = {
      username: username,
      email: email,
      fullName: username,
      educationalLevel: 'basico',
      learningPreferences: [],
      profilePhoto: null,
      notifications: {
        email: true,
        push: true,
        lessons: true,
        achievements: true
      },
      language: 'es',
      statistics: {
        lessonsCompleted: 0,
        totalTimeMinutes: 0,
        achievements: [],
        lastActivity: new Date().toISOString(),
        moduleProgress: {
          letras: 0,
          numeros: 0,
          dias: 0,
          meses: 0,
          palabras: 0,
          traductor: 0
        },
        activityHistory: []
      }
    };

    // Guardar solo en base de datos
    this.saveProfileAsync(newProfile).subscribe();
    return newProfile;
  }

  updateProfilePhoto(username: string, photoDataUrl: string): void {
    // Obtener perfil desde base de datos y actualizar
    this.getProfileAsync(username).subscribe(profile => {
      if (profile) {
        profile.profilePhoto = photoDataUrl;
        this.saveProfileAsync(profile).subscribe();
      }
    });
  }

  addAchievement(username: string, achievement: string): void {
    // Obtener perfil desde base de datos y actualizar
    this.getProfileAsync(username).subscribe(profile => {
      if (profile && !profile.statistics.achievements.includes(achievement)) {
        profile.statistics.achievements.push(achievement);
        this.saveProfileAsync(profile).subscribe();
      }
    });
  }

  incrementLessonsCompleted(username: string): void {
    // Obtener perfil desde base de datos y actualizar
    this.getProfileAsync(username).subscribe(profile => {
      if (profile) {
        profile.statistics.lessonsCompleted += 1;
        profile.statistics.lastActivity = new Date().toISOString();
        this.saveProfileAsync(profile).subscribe();
      }
    });
  }

  addTimeMinutes(username: string, minutes: number): void {
    // Obtener perfil desde base de datos y actualizar
    this.getProfileAsync(username).subscribe(profile => {
      if (profile) {
        profile.statistics.totalTimeMinutes += minutes;
        this.saveProfileAsync(profile).subscribe();
      }
    });
  }

  updateModuleProgress(username: string, moduleName: string, timeMinutes: number = 2): void {
    // Solo actualizar en base de datos
    this.updateModuleProgressAsync(username, moduleName, timeMinutes).subscribe({
      next: (success) => {
        if (success) {
          // El servidor ya actualiza todo en la base de datos
          // No necesitamos actualizar localStorage
        }
      },
      error: () => {
        // Si falla el servidor, no hacer nada (solo base de datos)
        console.error('Error al actualizar progreso del módulo en la base de datos');
      }
    });
  }

  updateModuleProgressAsync(username: string, moduleName: string, timeMinutes: number = 2): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/profile`, {
      action: 'updateModuleProgress',
      username: username,
      moduleName: moduleName,
      timeMinutes: timeMinutes
    }).pipe(
      map(response => response.exito || false),
      catchError(() => of(false))
    );
  }

  getModuleProgress(username: string, moduleName: string): number {
    // Método síncrono - retorna 0 ya que solo usamos base de datos
    // Usar getProfileAsync para obtener datos reales
    return 0;
  }

  checkAndAwardModuleAchievement(profile: UserProfile, moduleKey: string): void {
    if (!profile.statistics.moduleProgress || !profile.statistics.achievements) {
      return;
    }

    const moduleLimits: { [key: string]: number } = {
      letras: 14, numeros: 6, dias: 4, meses: 4, palabras: 4, traductor: 999
    };

    const achievementMap: { [key: string]: string } = {
      letras: 'master_letters', numeros: 'master_numbers', dias: 'master_days',
      meses: 'master_months', palabras: 'master_words', traductor: 'master_translator'
    };

    const limit = moduleLimits[moduleKey] || 5;
    const achievementId = achievementMap[moduleKey];

    if (achievementId && profile.statistics.moduleProgress[moduleKey as keyof typeof profile.statistics.moduleProgress] >= limit) {
      if (!profile.statistics.achievements.includes(achievementId)) {
        profile.statistics.achievements.push(achievementId);
        // Guardar solo en base de datos
        this.saveProfileAsync(profile).subscribe();
      }
    }
  }

  checkAllModuleAchievements(username: string): void {
    // Obtener perfil desde base de datos
    this.getProfileAsync(username).subscribe(profile => {
      if (!profile || !profile.statistics.moduleProgress) {
        return;
      }

      const moduleKeys = ['letras', 'numeros', 'dias', 'meses', 'palabras', 'traductor'];
      let updated = false;

      moduleKeys.forEach(moduleKey => {
        const previousLength = profile.statistics.achievements.length;
        this.checkAndAwardModuleAchievement(profile, moduleKey);
        if (profile.statistics.achievements.length > previousLength) {
          updated = true;
        }
      });

      if (profile.statistics.lessonsCompleted >= 1 && !profile.statistics.achievements.includes('first_lesson')) {
        profile.statistics.achievements.push('first_lesson');
        updated = true;
      }

      if (updated) {
        // Guardar solo en base de datos
        this.saveProfileAsync(profile).subscribe();
      }
    });
  }
}
