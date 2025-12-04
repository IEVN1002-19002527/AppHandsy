import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';
import { ProfileService, UserProfile, ActivityHistory } from '../../profile.service';

interface ModuleStats {
  name: string;
  icon: string;
  usage: number;
  percentage: number;
}

interface TimeStats {
  period: string;
  users: number;
  totalTime: number;
}

interface ProgressStats {
  level: number;
  users: number;
  percentage: number;
}

@Component({
  selector: 'app-estadisticas',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './estadisticas.html',
  styleUrl: './estadisticas.css'
})
export class EstadisticasComponent implements OnInit {
  currentUser: string | null = null;
  isAdmin: boolean = false;
  
  selectedPeriod: 'day' | 'week' | 'month' = 'week';
  
  // Datos simulados (en producción vendrían de un backend)
  activeUsers: TimeStats[] = [];
  moduleUsage: ModuleStats[] = [];
  averageProgress: ProgressStats[] = [];
  interactionTimes: { period: string; averageTime: number }[] = [];
  learningTrends: { date: string; lessons: number; users: number }[] = [];

  constructor(
    @Inject(AuthService) private authService: AuthService,
    @Inject(ProfileService) private profileService: ProfileService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      return;
    }

    this.currentUser = this.authService.getUsername();
    this.isAdmin = this.authService.isAdmin();
    this.loadStatistics();
  }

  loadStatistics(): void {
    this.loadActiveUsers();
    this.loadModuleUsage();
    this.loadAverageProgress();
    this.loadInteractionTimes();
    this.loadLearningTrends();
  }

  loadActiveUsers(): void {
    this.profileService.getAllProfilesAsync().subscribe({
      next: (allProfiles: UserProfile[]) => {
        const periods = this.getPeriods();
        
        // Agrupar actividades por período
        const periodDataMap: { [period: string]: { users: Set<string>; totalTime: number } } = {};
        periods.forEach(period => {
          periodDataMap[period] = { users: new Set(), totalTime: 0 };
        });
        
        if (this.selectedPeriod === 'day') {
          // Agrupar por día de la semana real
          allProfiles.forEach((profile: UserProfile) => {
            if (profile.statistics && profile.statistics.activityHistory) {
              profile.statistics.activityHistory.forEach((activity: ActivityHistory) => {
                const activityDate = new Date(activity.date);
                const dayOfWeek = this.getDayOfWeek(activityDate);
                const dayName = this.getDayName(dayOfWeek);
                
                if (periodDataMap[dayName]) {
                  periodDataMap[dayName].users.add(profile.username);
                  periodDataMap[dayName].totalTime += activity.timeMinutes || 0;
                }
              });
            }
          });
        } else {
          // Para semanas y meses, usar la lógica anterior
          const now = new Date();
          allProfiles.forEach((profile: UserProfile) => {
            if (profile.statistics && profile.statistics.activityHistory) {
              profile.statistics.activityHistory.forEach((activity: ActivityHistory) => {
                const activityDate = new Date(activity.date);
                const daysDiff = Math.floor((now.getTime() - activityDate.getTime()) / (1000 * 60 * 60 * 24));
                
                let periodIndex = -1;
                if (this.selectedPeriod === 'week') {
                  // Últimas 4 semanas
                  if (daysDiff >= 0 && daysDiff < 28) {
                    periodIndex = Math.floor(daysDiff / 7);
                  }
                } else {
                  // Últimos 6 meses
                  if (daysDiff >= 0 && daysDiff < 180) {
                    periodIndex = Math.floor(daysDiff / 30);
                  }
                }
                
                if (periodIndex >= 0 && periodIndex < periods.length) {
                  const period = periods[periodIndex];
                  periodDataMap[period].users.add(profile.username);
                  periodDataMap[period].totalTime += activity.timeMinutes || 0;
                }
              });
            }
          });
        }
        
        this.activeUsers = periods.map(period => ({
          period: period,
          users: periodDataMap[period].users.size,
          totalTime: periodDataMap[period].totalTime
        }));
      },
      error: () => {
        // Fallback a localStorage
        const allProfiles = this.profileService.getAllProfiles();
        const periods = this.getPeriods();
        const periodDataMap: { [period: string]: { users: Set<string>; totalTime: number } } = {};
        periods.forEach(period => {
          periodDataMap[period] = { users: new Set(), totalTime: 0 };
        });
        
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.activityHistory) {
            profile.statistics.activityHistory.forEach((activity: any) => {
              const activityDate = new Date(activity.date);
              const dayOfWeek = this.getDayOfWeek(activityDate);
              const dayName = this.getDayName(dayOfWeek);
              
              if (periodDataMap[dayName]) {
                periodDataMap[dayName].users.add(profile.username);
                periodDataMap[dayName].totalTime += activity.timeMinutes || 0;
              }
            });
          }
        });
        
        this.activeUsers = periods.map(period => ({
          period: period,
          users: periodDataMap[period].users.size,
          totalTime: periodDataMap[period].totalTime
        }));
      }
    });
  }

  loadModuleUsage(): void {
    this.profileService.getAllProfilesAsync().subscribe({
      next: (allProfiles: UserProfile[]) => {
        const modules = [
          { name: 'Letras', icon: '🔤', key: 'letras' },
          { name: 'Números', icon: '🔢', key: 'numeros' },
          { name: 'Días', icon: '📅', key: 'dias' },
          { name: 'Meses', icon: '🗓️', key: 'meses' },
          { name: 'Palabras', icon: '💬', key: 'palabras' },
          { name: 'Traductor', icon: '🌐', key: 'traductor' }
        ];

        // Calcular uso real de cada módulo
        const moduleUsageMap: { [key: string]: number } = {};
        
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.moduleProgress) {
            modules.forEach(module => {
              const progress = profile.statistics.moduleProgress[module.key as keyof typeof profile.statistics.moduleProgress] || 0;
              moduleUsageMap[module.key] = (moduleUsageMap[module.key] || 0) + progress;
            });
          }
        });

        const totalUsage = Object.values(moduleUsageMap).reduce((sum, usage) => sum + usage, 0);
        
        this.moduleUsage = modules.map(module => {
          const usage = moduleUsageMap[module.key] || 0;
          return {
            name: module.name,
            icon: module.icon,
            usage: usage,
            percentage: totalUsage > 0 ? Math.round((usage / totalUsage) * 100) : 0
          };
        }).sort((a, b) => b.usage - a.usage);
      },
      error: () => {
        // Fallback a localStorage
        const allProfiles = this.profileService.getAllProfiles();
        const modules = [
          { name: 'Letras', icon: '🔤', key: 'letras' },
          { name: 'Números', icon: '🔢', key: 'numeros' },
          { name: 'Días', icon: '📅', key: 'dias' },
          { name: 'Meses', icon: '🗓️', key: 'meses' },
          { name: 'Palabras', icon: '💬', key: 'palabras' },
          { name: 'Traductor', icon: '🌐', key: 'traductor' }
        ];

        const moduleUsageMap: { [key: string]: number } = {};
        
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.moduleProgress) {
            modules.forEach(module => {
              const progress = profile.statistics.moduleProgress[module.key as keyof typeof profile.statistics.moduleProgress] || 0;
              moduleUsageMap[module.key] = (moduleUsageMap[module.key] || 0) + progress;
            });
          }
        });

        const totalUsage = Object.values(moduleUsageMap).reduce((sum, usage) => sum + usage, 0);
        
        this.moduleUsage = modules.map(module => {
          const usage = moduleUsageMap[module.key] || 0;
          return {
            name: module.name,
            icon: module.icon,
            usage: usage,
            percentage: totalUsage > 0 ? Math.round((usage / totalUsage) * 100) : 0
          };
        }).sort((a, b) => b.usage - a.usage);
      }
    });
  }

  loadAverageProgress(): void {
    this.profileService.getAllProfilesAsync().subscribe({
      next: (allProfiles: UserProfile[]) => {
        const levelMap: { [level: number]: number } = {};
        
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.lessonsCompleted !== undefined) {
            // Calcular nivel basado en lecciones completadas (5 lecciones por nivel)
            const level = Math.floor(profile.statistics.lessonsCompleted / 5) + 1;
            levelMap[level] = (levelMap[level] || 0) + 1;
          }
        });

        const totalUsers = Object.values(levelMap).reduce((sum, count) => sum + count, 0);
        
        // Crear array de niveles del 1 al 6
        this.averageProgress = [];
        for (let level = 1; level <= 6; level++) {
          const users = levelMap[level] || 0;
          this.averageProgress.push({
            level: level,
            users: users,
            percentage: totalUsers > 0 ? Math.round((users / totalUsers) * 100) : 0
          });
        }
      },
      error: () => {
        // Fallback a localStorage
        const allProfiles = this.profileService.getAllProfiles();
        const levelMap: { [level: number]: number } = {};
        
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.lessonsCompleted !== undefined) {
            const level = Math.floor(profile.statistics.lessonsCompleted / 5) + 1;
            levelMap[level] = (levelMap[level] || 0) + 1;
          }
        });

        const totalUsers = Object.values(levelMap).reduce((sum, count) => sum + count, 0);
        
        this.averageProgress = [];
        for (let level = 1; level <= 6; level++) {
          const users = levelMap[level] || 0;
          this.averageProgress.push({
            level: level,
            users: users,
            percentage: totalUsers > 0 ? Math.round((users / totalUsers) * 100) : 0
          });
        }
      }
    });
  }

  loadInteractionTimes(): void {
    this.profileService.getAllProfilesAsync().subscribe({
      next: (allProfiles: UserProfile[]) => {
        const periods = this.getPeriods();
        
        // Agrupar tiempos por período
        const periodTimeMap: { [period: string]: { totalTime: number; count: number } } = {};
        periods.forEach(period => {
          periodTimeMap[period] = { totalTime: 0, count: 0 };
        });
        
        if (this.selectedPeriod === 'day') {
          // Agrupar por día de la semana real
          allProfiles.forEach((profile: UserProfile) => {
            if (profile.statistics && profile.statistics.activityHistory) {
              profile.statistics.activityHistory.forEach((activity: ActivityHistory) => {
                const activityDate = new Date(activity.date);
                const dayOfWeek = this.getDayOfWeek(activityDate);
                const dayName = this.getDayName(dayOfWeek);
                
                if (periodTimeMap[dayName]) {
                  periodTimeMap[dayName].totalTime += activity.timeMinutes || 0;
                  periodTimeMap[dayName].count += 1;
                }
              });
            }
          });
        } else {
          // Para semanas y meses, calcular promedio general
          let totalTime = 0;
          let userCount = 0;
          
          allProfiles.forEach((profile: UserProfile) => {
            if (profile.statistics && profile.statistics.totalTimeMinutes) {
              totalTime += profile.statistics.totalTimeMinutes;
              userCount++;
            }
          });
          
          const averageTime = userCount > 0 ? Math.round(totalTime / userCount) : 0;
          
          periods.forEach(period => {
            periodTimeMap[period] = { totalTime: averageTime, count: 1 };
          });
        }
        
        this.interactionTimes = periods.map(period => {
          const data = periodTimeMap[period];
          const averageTime = data.count > 0 ? Math.round(data.totalTime / data.count) : 0;
          
          return {
            period: period,
            averageTime: averageTime
          };
        });
      },
      error: () => {
        // Fallback a localStorage
        const allProfiles = this.profileService.getAllProfiles();
        const periods = this.getPeriods();
        const periodTimeMap: { [period: string]: { totalTime: number; count: number } } = {};
        periods.forEach(period => {
          periodTimeMap[period] = { totalTime: 0, count: 0 };
        });
        
        if (this.selectedPeriod === 'day') {
          allProfiles.forEach((profile: UserProfile) => {
            if (profile.statistics && profile.statistics.activityHistory) {
              profile.statistics.activityHistory.forEach((activity: any) => {
                const activityDate = new Date(activity.date);
                const dayOfWeek = this.getDayOfWeek(activityDate);
                const dayName = this.getDayName(dayOfWeek);
                
                if (periodTimeMap[dayName]) {
                  periodTimeMap[dayName].totalTime += activity.timeMinutes || 0;
                  periodTimeMap[dayName].count += 1;
                }
              });
            }
          });
        }
        
        this.interactionTimes = periods.map(period => {
          const data = periodTimeMap[period];
          const averageTime = data.count > 0 ? Math.round(data.totalTime / data.count) : 0;
          
          return {
            period: period,
            averageTime: averageTime
          };
        });
      }
    });
  }

  loadLearningTrends(): void {
    this.profileService.getAllProfilesAsync().subscribe({
      next: (allProfiles: UserProfile[]) => {
        const trendsMap: { [date: string]: { lessons: number; users: Set<string> } } = {};
        
        // Recopilar datos del historial de actividades de todos los usuarios
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.activityHistory) {
            profile.statistics.activityHistory.forEach((activity: ActivityHistory) => {
              // Normalizar la fecha (asegurarse de que esté en formato YYYY-MM-DD)
              let activityDate = activity.date;
              if (activityDate.includes('T')) {
                activityDate = activityDate.split('T')[0];
              }
              
              if (!trendsMap[activityDate]) {
                trendsMap[activityDate] = { lessons: 0, users: new Set() };
              }
              trendsMap[activityDate].lessons += activity.lessons || 0;
              trendsMap[activityDate].users.add(profile.username);
            });
          }
          
          // También considerar lecciones completadas totales si no hay historial detallado
          // pero solo para usuarios que tienen actividad reciente
          if (profile.statistics && profile.statistics.lastActivity) {
            const lastActivityDate = new Date(profile.statistics.lastActivity);
            const today = new Date();
            const daysDiff = Math.floor((today.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));
            
            // Si el usuario tiene actividad en los últimos 7 días pero no hay historial detallado
            // usar la fecha de última actividad
            if (daysDiff <= 6 && (!profile.statistics.activityHistory || profile.statistics.activityHistory.length === 0)) {
              const lastActivityDateString = lastActivityDate.toISOString().split('T')[0];
              if (!trendsMap[lastActivityDateString]) {
                trendsMap[lastActivityDateString] = { lessons: 0, users: new Set() };
              }
              // Agregar una estimación basada en lecciones completadas
              if (profile.statistics.lessonsCompleted > 0) {
                trendsMap[lastActivityDateString].lessons += Math.min(profile.statistics.lessonsCompleted, 10);
                trendsMap[lastActivityDateString].users.add(profile.username);
              }
            }
          }
        });

        // Generar datos para los últimos 7 días
        const trends = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Normalizar a medianoche
        
        for (let i = 6; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          const dateString = date.toISOString().split('T')[0];
          const dayData = trendsMap[dateString];
          
          trends.push({
            date: dateString,
            lessons: dayData ? dayData.lessons : 0,
            users: dayData ? dayData.users.size : 0
          });
        }
        
        // Ordenar por fecha (más antigua primero)
        this.learningTrends = trends.sort((a, b) => {
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        });
      },
      error: () => {
        // Fallback a localStorage
        const allProfiles = this.profileService.getAllProfiles();
        const trendsMap: { [date: string]: { lessons: number; users: Set<string> } } = {};
        
        allProfiles.forEach((profile: UserProfile) => {
          if (profile.statistics && profile.statistics.activityHistory) {
            profile.statistics.activityHistory.forEach((activity: any) => {
              let activityDate = activity.date;
              if (activityDate.includes('T')) {
                activityDate = activityDate.split('T')[0];
              }
              
              if (!trendsMap[activityDate]) {
                trendsMap[activityDate] = { lessons: 0, users: new Set() };
              }
              trendsMap[activityDate].lessons += activity.lessons || 0;
              trendsMap[activityDate].users.add(profile.username);
            });
          }
        });

        const trends = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        for (let i = 6; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          const dateString = date.toISOString().split('T')[0];
          const dayData = trendsMap[dateString];
          
          trends.push({
            date: dateString,
            lessons: dayData ? dayData.lessons : 0,
            users: dayData ? dayData.users.size : 0
          });
        }
        
        this.learningTrends = trends.sort((a, b) => {
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        });
      }
    });
  }

  getPeriods(): string[] {
    if (this.selectedPeriod === 'day') {
      // Retornar días de la semana en orden (Lunes a Domingo)
      return ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    } else if (this.selectedPeriod === 'week') {
      return ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4'];
    } else {
      return ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'];
    }
  }

  getDayOfWeek(date: Date): number {
    // Retorna 0 (Domingo) a 6 (Sábado), ajustamos para que Lunes sea 0
    const day = date.getDay();
    return day === 0 ? 6 : day - 1; // Lunes = 0, Martes = 1, ..., Domingo = 6
  }

  getDayName(dayIndex: number): string {
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    return days[dayIndex];
  }

  onPeriodChange(): void {
    this.loadActiveUsers();
    this.loadInteractionTimes();
  }

  getMaxUsage(): number {
    const max = Math.max(...this.moduleUsage.map(m => m.usage), 0);
    return max > 0 ? max : 100; // Mínimo 100 para visualización
  }

  getMaxUsers(): number {
    const max = Math.max(...this.activeUsers.map(u => u.users), 0);
    return max > 0 ? max : 1; // Mínimo 1 para evitar división por cero
  }

  getMaxLessons(): number {
    const max = Math.max(...this.learningTrends.map(t => t.lessons), 0);
    return max > 0 ? max : 1; // Mínimo 1 para evitar división por cero
  }

  getMaxTrendUsers(): number {
    const max = Math.max(...this.learningTrends.map(t => t.users), 0);
    return max > 0 ? max : 1; // Mínimo 1 para evitar división por cero
  }

  downloadReport(): void {
    const report = {
      fecha: new Date().toISOString(),
      periodo: this.selectedPeriod,
      usuariosActivos: this.activeUsers,
      usoModulos: this.moduleUsage,
      progresoPromedio: this.averageProgress,
      tiemposInteraccion: this.interactionTimes,
      tendenciasAprendizaje: this.learningTrends
    };

    const reportJson = JSON.stringify(report, null, 2);
    const blob = new Blob([reportJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estadisticas_globales_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  downloadCSVReport(): void {
    let csv = 'Módulo,Usos,Porcentaje\n';
    this.moduleUsage.forEach(module => {
      csv += `${module.name},${module.usage},${module.percentage}%\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estadisticas_modulos_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  getTotalUsers(): number {
    return this.activeUsers.reduce((sum, u) => sum + u.users, 0);
  }

  getAverageTime(): number {
    if (this.activeUsers.length === 0) return 0;
    return Math.round(this.activeUsers.reduce((sum, u) => sum + u.totalTime, 0) / this.activeUsers.length);
  }

  getTotalModuleUsage(): number {
    return this.moduleUsage.reduce((sum, m) => sum + m.usage, 0);
  }

  getAverageInteractionTime(): number {
    if (this.interactionTimes.length === 0) return 0;
    return Math.round(this.interactionTimes.reduce((sum, t) => sum + t.averageTime, 0) / this.interactionTimes.length);
  }

  getAverageLevel(): number {
    if (this.averageProgress.length === 0) return 0;
    const totalLevelUsers = this.averageProgress.reduce((sum, p) => sum + p.level * p.users, 0);
    const totalUsers = this.averageProgress.reduce((sum, p) => sum + p.users, 0);
    if (totalUsers === 0) return 0;
    return Math.round(totalLevelUsers / totalUsers);
  }

  Math = Math;
}

