import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';
import { ProfileService, UserProfile } from '../../profile.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css'
})
export class PerfilComponent implements OnInit, AfterViewInit {
  currentUser: string | null = null;
  isAdmin: boolean = false;
  profile: UserProfile | null = null;
  
  errorMessage: string = '';
  successMessage: string = '';

  // Formulario de datos personales
  formFullName: string = '';
  formEmail: string = '';
  formEducationalLevel: string = 'basico';
  formLearningPreferences: string[] = [];

  // Foto de perfil
  profilePhotoPreview: string | null = null;
  photoFile: File | null = null;

  // Configuraciones
  notifications = {
    email: true,
    push: true,
    lessons: true,
    achievements: true
  };
  language: string = 'es';

  // Opciones disponibles
  educationalLevels = [
    { value: 'basico', label: 'Básico' },
    { value: 'intermedio', label: 'Intermedio' },
    { value: 'avanzado', label: 'Avanzado' },
    { value: 'experto', label: 'Experto' }
  ];

  learningPreferenceOptions = [
    { value: 'visual', label: 'Visual', icon: '👁️' },
    { value: 'auditivo', label: 'Auditivo', icon: '👂' },
    { value: 'cinestesico', label: 'Cinestésico', icon: '🤲' },
    { value: 'lectura', label: 'Lectura/Escritura', icon: '📖' },
    { value: 'practico', label: 'Práctico', icon: '🔧' }
  ];

  languages = [
    { value: 'es', label: 'Español', flag: '🇪🇸' },
    { value: 'en', label: 'English', flag: '🇺🇸' },
    { value: 'pt', label: 'Português', flag: '🇵🇹' }
  ];

  achievements = [
    { id: 'first_lesson', name: 'Primera Lección', icon: '🎯', description: 'Completa tu primera lección' },
    { id: 'week_streak', name: 'Racha Semanal', icon: '🔥', description: 'Practica 7 días seguidos' },
    { id: 'master_letters', name: 'Maestro de Letras', icon: '📚', description: 'Completa todas las letras' },
    { id: 'speed_demon', name: 'Demonio de Velocidad', icon: '⚡', description: 'Completa 10 lecciones en un día' },
    { id: 'perfectionist', name: 'Perfeccionista', icon: '⭐', description: 'Obtén 100% en 5 lecciones' }
  ];

  @ViewChild('photoInput', { static: false }) photoInput!: ElementRef<HTMLInputElement>;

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

    if (this.currentUser) {
      // Obtener datos del usuario desde AuthService
      this.authService.getUserByUsername(this.currentUser).subscribe({
        next: (user: any) => {
          // Inicializar o cargar perfil
          this.profile = this.profileService.getProfile(this.currentUser!);
          
          if (!this.profile) {
            // Crear perfil inicial
            this.profile = this.profileService.initializeProfile(
              this.currentUser!,
              user?.email || ''
            );
          }

          this.loadProfileData();
        },
        error: () => {
          // Si falla, usar solo el username
          this.profile = this.profileService.getProfile(this.currentUser!);
          
          if (!this.profile) {
            this.profile = this.profileService.initializeProfile(
              this.currentUser!,
              ''
            );
          }

          this.loadProfileData();
        }
      });
    }
  }

  ngAfterViewInit(): void {
    if (this.photoInput?.nativeElement) {
      this.photoInput.nativeElement.addEventListener('change', (event) => this.onPhotoSelected(event));
    }
    
    // Agregar event listeners a los checkboxes de preferencias
    setTimeout(() => {
      const checkboxes = document.querySelectorAll('input[type="checkbox"][data-preference]');
      checkboxes.forEach((checkbox) => {
        checkbox.addEventListener('change', (event) => {
          const target = event.target as HTMLInputElement;
          const preference = target.getAttribute('data-preference');
          if (preference) {
            this.togglePreference(preference);
          }
        });
      });
    }, 0);
  }

  loadProfileData(): void {
    if (!this.profile) return;

    this.formFullName = this.profile.fullName;
    this.formEmail = this.profile.email;
    this.formEducationalLevel = this.profile.educationalLevel;
    this.formLearningPreferences = [...this.profile.learningPreferences];
    this.notifications = { ...this.profile.notifications };
    this.language = this.profile.language;
    this.profilePhotoPreview = this.profile.profilePhoto;
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      
      // Validar tipo
      if (!file.type.startsWith('image/')) {
        this.errorMessage = 'Solo se permiten archivos de imagen';
        setTimeout(() => this.errorMessage = '', 3000);
        return;
      }

      // Validar tamaño (máximo 2MB)
      if (file.size > 2 * 1024 * 1024) {
        this.errorMessage = 'La imagen es demasiado grande. Máximo 2MB';
        setTimeout(() => this.errorMessage = '', 3000);
        return;
      }

      this.photoFile = file;
      
      // Leer como base64
      const reader = new FileReader();
      reader.onload = (e) => {
        this.profilePhotoPreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  savePersonalData(): void {
    if (!this.profile || !this.currentUser) return;

    this.errorMessage = '';
    this.successMessage = '';

    // Validaciones
    if (!this.formFullName.trim()) {
      this.errorMessage = 'El nombre completo es obligatorio';
      return;
    }

    if (!this.formEmail.trim()) {
      this.errorMessage = 'El correo electrónico es obligatorio';
      return;
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.formEmail)) {
      this.errorMessage = 'Por favor, ingresa un email válido';
      return;
    }

    // Actualizar perfil
    this.profile.fullName = this.formFullName;
    this.profile.email = this.formEmail;
    this.profile.educationalLevel = this.formEducationalLevel;
    this.profile.learningPreferences = [...this.formLearningPreferences];

    this.profileService.saveProfile(this.profile);
    this.successMessage = 'Datos personales actualizados exitosamente';
    setTimeout(() => this.successMessage = '', 3000);
  }

  saveProfilePhoto(): void {
    if (!this.profile || !this.currentUser || !this.profilePhotoPreview) return;

    this.profileService.updateProfilePhoto(this.currentUser, this.profilePhotoPreview);
    this.profile.profilePhoto = this.profilePhotoPreview;
    this.successMessage = 'Foto de perfil actualizada exitosamente';
    setTimeout(() => this.successMessage = '', 3000);
  }

  togglePreference(preference: string): void {
    const index = this.formLearningPreferences.indexOf(preference);
    if (index > -1) {
      this.formLearningPreferences.splice(index, 1);
    } else {
      this.formLearningPreferences.push(preference);
    }
  }

  isPreferenceSelected(preference: string): boolean {
    return this.formLearningPreferences.includes(preference);
  }

  saveSettings(): void {
    if (!this.profile || !this.currentUser) return;

    this.profile.notifications = { ...this.notifications };
    this.profile.language = this.language;

    this.profileService.saveProfile(this.profile);
    this.successMessage = 'Configuraciones guardadas exitosamente';
    setTimeout(() => this.successMessage = '', 3000);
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

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  getImagePath(filename: string): string {
    // Usar ruta desde la carpeta assets/img que Angular puede servir
    return `/assets/img/${filename}`;
  }
}

