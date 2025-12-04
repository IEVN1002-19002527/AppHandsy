import { Component, OnInit, OnDestroy, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { AuthService } from '../../auth.service';
import { ProfileService, UserProfile } from '../../profile.service';
import { filter, Subscription } from 'rxjs';

@Component({
  selector: 'app-progreso',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './progreso.html',
  styleUrl: './progreso.css'
})
export class ProgresoComponent implements OnInit, OnDestroy {
  currentUser: string | null = null;
  isAdmin: boolean = false;
  profile: UserProfile | null = null;
  private routerSubscription?: Subscription;

  achievements = [
    { id: 'first_lesson', name: 'Primera Lección', icon: '🎯', description: 'Completa tu primera lección' },
    { id: 'week_streak', name: 'Racha Semanal', icon: '🔥', description: 'Practica 7 días seguidos' },
    { id: 'master_letters', name: 'Maestro de Letras', icon: '📚', description: 'Completa todas las letras' },
    { id: 'master_numbers', name: 'Maestro de Números', icon: '🔢', description: 'Completa todos los números' },
    { id: 'master_days', name: 'Maestro de Días', icon: '📅', description: 'Completa todos los días' },
    { id: 'master_months', name: 'Maestro de Meses', icon: '🗓️', description: 'Completa todos los meses' },
    { id: 'master_words', name: 'Maestro de Palabras', icon: '💬', description: 'Completa todas las palabras' },
    { id: 'master_translator', name: 'Maestro Traductor', icon: '🌐', description: 'Domina el traductor' },
    { id: 'speed_demon', name: 'Demonio de Velocidad', icon: '⚡', description: 'Completa 10 lecciones en un día' },
    { id: 'perfectionist', name: 'Perfeccionista', icon: '⭐', description: 'Obtén 100% en 5 lecciones' }
  ];

  constructor(
    @Inject(AuthService) private authService: AuthService,
    @Inject(ProfileService) private profileService: ProfileService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadProfile();

    // Recargar el perfil cuando se navega a esta ruta
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        if (event.url === '/progreso') {
          this.loadProfile();
        }
      });
  }

  ngOnDestroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  loadProfile(): void {
    this.isAdmin = this.authService.isAdmin();
    this.currentUser = this.authService.getUsername();

    if (this.currentUser) {
      this.authService.getUserByUsername(this.currentUser).subscribe({
        next: (user: any) => {
          // Recargar el perfil desde el servicio para obtener los datos actualizados
          this.profileService.getProfileAsync(this.currentUser!).subscribe({
            next: (profile: UserProfile | null) => {
              if (profile) {
                this.profile = profile;
                // Verificar y otorgar logros retroactivamente
                this.profileService.checkAllModuleAchievements(this.currentUser!);
                // Recargar el perfil después de verificar logros
                this.profileService.getProfileAsync(this.currentUser!).subscribe({
                  next: (updatedProfile: UserProfile | null) => {
                    if (updatedProfile) {
                      this.profile = updatedProfile;
                    }
                  }
                });
              } else {
                this.profile = this.profileService.initializeProfile(
                  this.currentUser!,
                  user?.email || ''
                );
              }
            },
            error: () => {
              // Fallback a localStorage
              this.profile = this.profileService.getProfile(this.currentUser!);
              if (!this.profile) {
                this.profile = this.profileService.initializeProfile(
                  this.currentUser!,
                  user?.email || ''
                );
              }
            }
          });
        },
        error: () => {
          // Fallback completo
          this.profile = this.profileService.getProfile(this.currentUser!);
          if (!this.profile) {
            this.profile = this.profileService.initializeProfile(
              this.currentUser!,
              ''
            );
          }
        }
      });
    }
  }

  getProgressPercentage(): number {
    if (!this.profile || !this.profile.statistics) return 0;
    // Total de lecciones posibles: letras(14) + numeros(6) + dias(4) + meses(4) + palabras(4) + traductor(5) = 37
    const totalLessons = 14 + 6 + 4 + 4 + 4 + 5;
    const completed = this.profile.statistics.lessonsCompleted;
    return Math.min(Math.round((completed / totalLessons) * 100), 100);
  }

  getLevel(): number {
    if (!this.profile || !this.profile.statistics) return 1;
    const lessons = this.profile.statistics.lessonsCompleted;
    return Math.floor(lessons / 5) + 1;
  }

  getLevelProgress(): number {
    if (!this.profile || !this.profile.statistics) return 0;
    const lessons = this.profile.statistics.lessonsCompleted;
    return (lessons % 5) * 20;
  }

  getModuleProgress(): any[] {
    const modules = [
      { name: 'Letras', icon: '🔤', key: 'letras', completed: 0, total: 14 },
      { name: 'Números', icon: '🔢', key: 'numeros', completed: 0, total: 6 },
      { name: 'Días', icon: '📅', key: 'dias', completed: 0, total: 4 },
      { name: 'Meses', icon: '🗓️', key: 'meses', completed: 0, total: 4 },
      { name: 'Palabras', icon: '💬', key: 'palabras', completed: 0, total: 4 },
      { name: 'Traductor', icon: '🌐', key: 'traductor', completed: 0, total: 5 }
    ];
    
    if (this.profile && this.profile.statistics && this.profile.statistics.moduleProgress) {
      modules.forEach((module) => {
        const progress = this.profile!.statistics.moduleProgress[module.key as keyof typeof this.profile.statistics.moduleProgress];
        module.completed = progress || 0;
      });
    }
    
    return modules;
  }

  getActivityHistory(): any[] {
    if (!this.profile || !this.profile.statistics || !this.profile.statistics.activityHistory) {
      return [];
    }
    
    // Obtener las últimas 7 actividades del historial
    const history = this.profile.statistics.activityHistory;
    const sortedHistory = [...history].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA; // Más recientes primero
    });
    
    return sortedHistory.slice(0, 7).map(activity => ({
      date: activity.date,
      module: activity.module,
      lessons: activity.lessons,
      time: activity.timeMinutes
    }));
  }

  getRecommendedModules(): string[] {
    if (!this.profile || !this.profile.statistics) return [];
    
    const modules = this.getModuleProgress();
    const recommended = modules
      .filter(m => m.completed < 3)
      .sort((a, b) => a.completed - b.completed)
      .slice(0, 3)
      .map(m => m.name);
    
    return recommended.length > 0 ? recommended : ['Letras', 'Números', 'Días'];
  }

  getAreasForImprovement(): string[] {
    if (!this.profile || !this.profile.statistics) return [];
    
    const modules = this.getModuleProgress();
    const areas = modules
      .filter(m => m.completed < 2)
      .map(m => m.name);
    
    return areas.length > 0 ? areas : ['Practica más para identificar áreas de mejora'];
  }

  getStreakDays(): number {
    if (!this.profile || !this.profile.statistics) return 0;
    return Math.min(Math.floor(this.profile.statistics.lessonsCompleted / 2), 30);
  }

  getTotalTimeFormatted(): string {
    if (!this.profile || !this.profile.statistics) return '0 horas';
    const hours = Math.floor(this.profile.statistics.totalTimeMinutes / 60);
    const minutes = this.profile.statistics.totalTimeMinutes % 60;
    if (hours > 0) {
      return `${hours} hora${hours > 1 ? 's' : ''} ${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    }
    return `${minutes} minuto${minutes !== 1 ? 's' : ''}`;
  }

  getAchievementIcon(achievementId: string): string {
    const achievement = this.achievements.find(a => a.id === achievementId);
    return achievement ? achievement.icon : '🏆';
  }

  getAchievementName(achievementId: string): string {
    const achievement = this.achievements.find(a => a.id === achievementId);
    return achievement ? achievement.name : achievementId;
  }

  formatActivityDate(dateString: string): string {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Hoy';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Ayer';
    } else {
      return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }

  Math = Math;
}

