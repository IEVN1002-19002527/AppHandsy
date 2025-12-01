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
  // En desarrollo, usar proxy de Angular para evitar CORS
  // Si el proxy no funciona, usar URL absoluta temporalmente
  // En producción, usar la URL completa del servidor
  // private readonly API_URL = '/backend/api'; // Proxy (comentado temporalmente)
  private readonly API_URL = 'http://localhost/backend/api'; // URL absoluta (temporal)
  private readonly PROFILES_KEY = 'handtalk_profiles';
  private useLocalStorage: boolean = false; // Cambiar a true para usar localStorage como fallback

  constructor(@Inject(HttpClient) private http: HttpClient) {}

  // Método helper para obtener perfil desde localStorage (fallback)
  private getProfileFromLocalStorage(username: string): UserProfile | null {
    const profilesData = localStorage.getItem(this.PROFILES_KEY);
    if (profilesData) {
      try {
        const profiles = JSON.parse(profilesData);
        const profile = profiles.find((p: UserProfile) => p.username === username);
        if (profile) {
          if (!profile.statistics.moduleProgress) {
            profile.statistics.moduleProgress = {
              letras: 0, numeros: 0, dias: 0, meses: 0, palabras: 0, traductor: 0
            };
          }
          if (!profile.statistics.activityHistory) {
            profile.statistics.activityHistory = [];
          }
          return profile;
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  getProfile(username: string): UserProfile | null {
    if (this.useLocalStorage) {
      return this.getProfileFromLocalStorage(username);
    }
    
    // Para compatibilidad síncrona, intentar obtener desde localStorage primero
    const localProfile = this.getProfileFromLocalStorage(username);
    if (localProfile) {
      return localProfile;
    }
    
    return null;
  }

  getProfileAsync(username: string): Observable<UserProfile | null> {
    return this.http.get<any>(`${this.API_URL}/profile.php?action=getProfile&username=${username}`).pipe(
      map(response => {
        if (response.success && response.profile) {
          return response.profile as UserProfile;
        }
        return null;
      }),
      catchError(() => {
        const localProfile = this.getProfileFromLocalStorage(username);
        return of(localProfile);
      })
    );
  }

  getAllProfiles(): UserProfile[] {
    if (this.useLocalStorage) {
      const profilesData = localStorage.getItem(this.PROFILES_KEY);
      if (profilesData) {
        try {
          return JSON.parse(profilesData);
        } catch {
          return [];
        }
      }
      return [];
    }
    
    // Para compatibilidad síncrona, retornar desde localStorage
    const profilesData = localStorage.getItem(this.PROFILES_KEY);
    if (profilesData) {
      try {
        return JSON.parse(profilesData);
      } catch {
        return [];
      }
    }
    return [];
  }

  getAllProfilesAsync(): Observable<UserProfile[]> {
    return this.http.get<any>(`${this.API_URL}/profile.php?action=getAllProfiles`).pipe(
      map(response => response.success ? response.profiles : []),
      catchError(() => {
        const profilesData = localStorage.getItem(this.PROFILES_KEY);
        if (profilesData) {
          try {
            return of(JSON.parse(profilesData));
          } catch {
            return of([]);
          }
        }
        return of([]);
      })
    );
  }

  saveProfile(profile: UserProfile): void {
    if (this.useLocalStorage) {
      const profiles = this.getAllProfiles();
      const index = profiles.findIndex(p => p.username === profile.username);
      if (index !== -1) {
        profiles[index] = profile;
      } else {
        profiles.push(profile);
      }
      localStorage.setItem(this.PROFILES_KEY, JSON.stringify(profiles));
      return;
    }

    // Guardar en localStorage como backup
    const profiles = this.getAllProfiles();
    const index = profiles.findIndex(p => p.username === profile.username);
    if (index !== -1) {
      profiles[index] = profile;
    } else {
      profiles.push(profile);
    }
    localStorage.setItem(this.PROFILES_KEY, JSON.stringify(profiles));

    // Intentar guardar en servidor (asíncrono, no bloquea)
    this.saveProfileAsync(profile).subscribe();
  }

  saveProfileAsync(profile: UserProfile): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/profile.php`, {
      action: 'saveProfile',
      profile: profile
    }).pipe(
      map(response => response.success),
      catchError(() => {
        // Si falla, ya está guardado en localStorage
        return of(true);
      })
    );
  }

  initializeProfile(username: string, email: string): UserProfile {
    const existing = this.getProfile(username);
    if (existing) {
      return existing;
    }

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

    this.saveProfile(newProfile);
    return newProfile;
  }

  updateProfilePhoto(username: string, photoDataUrl: string): void {
    const profile = this.getProfile(username);
    if (profile) {
      profile.profilePhoto = photoDataUrl;
      this.saveProfile(profile);
    }
  }

  addAchievement(username: string, achievement: string): void {
    const profile = this.getProfile(username);
    if (profile) {
      if (!profile.statistics.achievements.includes(achievement)) {
        profile.statistics.achievements.push(achievement);
        this.saveProfile(profile);
      }
    }
  }

  incrementLessonsCompleted(username: string): void {
    const profile = this.getProfile(username);
    if (profile) {
      profile.statistics.lessonsCompleted += 1;
      profile.statistics.lastActivity = new Date().toISOString();
      this.saveProfile(profile);
    }
  }

  addTimeMinutes(username: string, minutes: number): void {
    const profile = this.getProfile(username);
    if (profile) {
      profile.statistics.totalTimeMinutes += minutes;
      this.saveProfile(profile);
    }
  }

  updateModuleProgress(username: string, moduleName: string, timeMinutes: number = 2): void {
    // Primero actualizar en servidor
    this.updateModuleProgressAsync(username, moduleName, timeMinutes).subscribe({
      next: (success) => {
        if (success) {
          // Si el servidor responde, actualizar también localStorage
          const profile = this.getProfile(username);
          if (profile && profile.statistics.moduleProgress) {
            const moduleKey = moduleName.toLowerCase() as keyof typeof profile.statistics.moduleProgress;
            if (moduleKey in profile.statistics.moduleProgress) {
              const moduleLimits: { [key: string]: number } = {
                letras: 14, numeros: 6, dias: 4, meses: 4, palabras: 4, traductor: 999
              };
              const limit = moduleLimits[moduleKey as string] || 5;
              
              if (profile.statistics.moduleProgress[moduleKey] < limit) {
                profile.statistics.moduleProgress[moduleKey] += 1;
                profile.statistics.lessonsCompleted += 1;
                profile.statistics.totalTimeMinutes += timeMinutes;
                profile.statistics.lastActivity = new Date().toISOString();
                
                // Actualizar historial
                if (!profile.statistics.activityHistory) {
                  profile.statistics.activityHistory = [];
                }
                const today = new Date().toISOString().split('T')[0];
                const moduleNames: { [key: string]: string } = {
                  letras: 'Letras', numeros: 'Números', dias: 'Días',
                  meses: 'Meses', palabras: 'Palabras', traductor: 'Traductor'
                };
                const moduleDisplayName = moduleNames[moduleKey as string] || moduleName;
                const todayActivity = profile.statistics.activityHistory.find(a => a.date === today && a.module === moduleDisplayName);
                
                if (todayActivity) {
                  todayActivity.lessons += 1;
                  todayActivity.timeMinutes += timeMinutes;
                } else {
                  profile.statistics.activityHistory.push({
                    date: today,
                    module: moduleDisplayName,
                    lessons: 1,
                    timeMinutes: timeMinutes
                  });
                }
                
                // Verificar logros
                const newProgress = profile.statistics.moduleProgress[moduleKey];
                if (newProgress >= limit) {
                  const achievementMap: { [key: string]: string } = {
                    letras: 'master_letters', numeros: 'master_numbers', dias: 'master_days',
                    meses: 'master_months', palabras: 'master_words', traductor: 'master_translator'
                  };
                  const achievementId = achievementMap[moduleKey as string];
                  if (achievementId && !profile.statistics.achievements.includes(achievementId)) {
                    profile.statistics.achievements.push(achievementId);
                  }
                }
                
                if (profile.statistics.lessonsCompleted === 1 && !profile.statistics.achievements.includes('first_lesson')) {
                  profile.statistics.achievements.push('first_lesson');
                }
                
                this.saveProfile(profile);
              }
            }
          }
        }
      },
      error: () => {
        // Si falla el servidor, usar solo localStorage
        const profile = this.getProfile(username);
        if (profile && profile.statistics.moduleProgress) {
          const moduleKey = moduleName.toLowerCase() as keyof typeof profile.statistics.moduleProgress;
          if (moduleKey in profile.statistics.moduleProgress) {
            const moduleLimits: { [key: string]: number } = {
              letras: 14, numeros: 6, dias: 4, meses: 4, palabras: 4, traductor: 999
            };
            const limit = moduleLimits[moduleKey as string] || 5;
            
            if (profile.statistics.moduleProgress[moduleKey] < limit) {
              profile.statistics.moduleProgress[moduleKey] += 1;
              profile.statistics.lessonsCompleted += 1;
              profile.statistics.totalTimeMinutes += timeMinutes;
              profile.statistics.lastActivity = new Date().toISOString();
              this.saveProfile(profile);
            }
          }
        }
      }
    });
  }

  updateModuleProgressAsync(username: string, moduleName: string, timeMinutes: number = 2): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/profile.php`, {
      action: 'updateModuleProgress',
      username: username,
      moduleName: moduleName,
      timeMinutes: timeMinutes
    }).pipe(
      map(response => response.success),
      catchError(() => of(false))
    );
  }

  getModuleProgress(username: string, moduleName: string): number {
    const profile = this.getProfile(username);
    if (profile && profile.statistics.moduleProgress) {
      const moduleKey = moduleName.toLowerCase() as keyof typeof profile.statistics.moduleProgress;
      if (moduleKey in profile.statistics.moduleProgress) {
        return profile.statistics.moduleProgress[moduleKey];
      }
    }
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
        this.saveProfile(profile);
      }
    }
  }

  checkAllModuleAchievements(username: string): void {
    const profile = this.getProfile(username);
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
      this.saveProfile(profile);
    }
  }
}
