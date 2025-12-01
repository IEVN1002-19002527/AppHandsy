import { Injectable } from '@angular/core';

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
  private readonly PROFILES_KEY = 'handtalk_profiles';

  getProfile(username: string): UserProfile | null {
    const profiles = this.getAllProfiles();
    const profile = profiles.find(p => p.username === username);
    if (profile) {
      // Asegurar que el perfil tenga moduleProgress inicializado
      if (!profile.statistics.moduleProgress) {
        profile.statistics.moduleProgress = {
          letras: 0,
          numeros: 0,
          dias: 0,
          meses: 0,
          palabras: 0,
          traductor: 0
        };
      }
      // Asegurar que el perfil tenga activityHistory inicializado
      if (!profile.statistics.activityHistory) {
        profile.statistics.activityHistory = [];
      }
      this.saveProfile(profile);
      return profile;
    }
    return null;
  }

  getAllProfiles(): UserProfile[] {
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

  saveProfile(profile: UserProfile): void {
    const profiles = this.getAllProfiles();
    const index = profiles.findIndex(p => p.username === profile.username);
    
    if (index !== -1) {
      profiles[index] = profile;
    } else {
      profiles.push(profile);
    }
    
    localStorage.setItem(this.PROFILES_KEY, JSON.stringify(profiles));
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
    const profile = this.getProfile(username);
    if (profile && profile.statistics.moduleProgress) {
      const moduleKey = moduleName.toLowerCase() as keyof typeof profile.statistics.moduleProgress;
      if (moduleKey in profile.statistics.moduleProgress) {
        // Límites por módulo: letras=14, numeros=6, dias=4, meses=4, palabras=4, traductor=ilimitado
        const moduleLimits: { [key: string]: number } = {
          letras: 14,
          numeros: 6,
          dias: 4,
          meses: 4,
          palabras: 4,
          traductor: 999 // Ilimitado para traductor
        };
        
        const moduleNames: { [key: string]: string } = {
          letras: 'Letras',
          numeros: 'Números',
          dias: 'Días',
          meses: 'Meses',
          palabras: 'Palabras',
          traductor: 'Traductor'
        };
        
        const limit = moduleLimits[moduleKey as string] || 5;
        const moduleDisplayName = moduleNames[moduleKey as string] || moduleName;
        
        // Incrementar progreso según el límite del módulo
        if (profile.statistics.moduleProgress[moduleKey] < limit) {
          const previousProgress = profile.statistics.moduleProgress[moduleKey];
          profile.statistics.moduleProgress[moduleKey] += 1;
          const newProgress = profile.statistics.moduleProgress[moduleKey];
          
          // Incrementar lecciones completadas totales
          profile.statistics.lessonsCompleted += 1;
          
          // Agregar tiempo
          profile.statistics.totalTimeMinutes += timeMinutes;
          
          // Actualizar última actividad
          profile.statistics.lastActivity = new Date().toISOString();
          
          // Agregar al historial de actividades
          if (!profile.statistics.activityHistory) {
            profile.statistics.activityHistory = [];
          }
          const today = new Date().toISOString().split('T')[0];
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
          
          // Verificar si se completó el módulo y otorgar logro
          if (newProgress >= limit) {
            const achievementMap: { [key: string]: string } = {
              letras: 'master_letters',
              numeros: 'master_numbers',
              dias: 'master_days',
              meses: 'master_months',
              palabras: 'master_words',
              traductor: 'master_translator'
            };
            
            const achievementId = achievementMap[moduleKey as string];
            if (achievementId && !profile.statistics.achievements.includes(achievementId)) {
              profile.statistics.achievements.push(achievementId);
            }
          }
          
          // Otorgar logro de primera lección si es la primera
          if (profile.statistics.lessonsCompleted === 1 && !profile.statistics.achievements.includes('first_lesson')) {
            profile.statistics.achievements.push('first_lesson');
          }
          
          this.saveProfile(profile);
        } else {
          // Si el módulo ya está completo, verificar si tiene el logro
          this.checkAndAwardModuleAchievement(profile, moduleKey as string);
        }
      }
    }
  }

  checkAndAwardModuleAchievement(profile: UserProfile, moduleKey: string): void {
    if (!profile.statistics.moduleProgress || !profile.statistics.achievements) {
      return;
    }

    const moduleLimits: { [key: string]: number } = {
      letras: 14,
      numeros: 6,
      dias: 4,
      meses: 4,
      palabras: 4,
      traductor: 999
    };

    const achievementMap: { [key: string]: string } = {
      letras: 'master_letters',
      numeros: 'master_numbers',
      dias: 'master_days',
      meses: 'master_months',
      palabras: 'master_words',
      traductor: 'master_translator'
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

    // Verificar logro de primera lección
    if (profile.statistics.lessonsCompleted >= 1 && !profile.statistics.achievements.includes('first_lesson')) {
      profile.statistics.achievements.push('first_lesson');
      updated = true;
    }

    if (updated) {
      this.saveProfile(profile);
    }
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
}

