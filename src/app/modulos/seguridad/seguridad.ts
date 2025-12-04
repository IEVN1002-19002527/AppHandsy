import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-seguridad',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './seguridad.html',
  styleUrl: './seguridad.css'
})
export class SeguridadComponent implements OnInit, AfterViewInit {
  isAdmin: boolean = false;
  currentUser: string | null = null;
  successMessage: string = '';
  errorMessage: string = '';

  // Backup/Restore
  backupFileName: string = '';

  @ViewChild('backupFileInput', { static: false }) backupFileInput!: ElementRef<HTMLInputElement>;

  constructor(
    @Inject(AuthService) private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.authService.isAdmin();
    this.currentUser = this.authService.getUsername();
  }

  ngAfterViewInit(): void {
    if (this.backupFileInput?.nativeElement) {
      this.backupFileInput.nativeElement.addEventListener('change', (event) => {
        this.onFileSelected(event);
      });
    }
  }

  createBackup(): void {
    try {
      const backup = {
        users: localStorage.getItem('handtalk_users'),
        solicitudes: localStorage.getItem('handtalk_solicitudes'),
        accessibility: localStorage.getItem('handtalk_accessibility'),
        timestamp: new Date().toISOString(),
        version: '1.0'
      };

      const backupJson = JSON.stringify(backup, null, 2);
      const blob = new Blob([backupJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `handtalk_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      this.successMessage = 'Copia de seguridad creada exitosamente';
      setTimeout(() => this.successMessage = '', 3000);
    } catch (error) {
      this.errorMessage = 'Error al crear la copia de seguridad';
      setTimeout(() => this.errorMessage = '', 3000);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.backupFileName = file.name;
      
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const backup = JSON.parse(e.target?.result as string);
          this.restoreBackup(backup);
        } catch (error) {
          this.errorMessage = 'El archivo de respaldo no es válido';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      };
      reader.readAsText(file);
    }
  }

  restoreBackup(backup: any): void {
    if (!confirm('¿Estás seguro de que deseas restaurar esta copia de seguridad? Esto sobrescribirá todos los datos actuales.')) {
      return;
    }

    try {
      if (backup.users) {
        localStorage.setItem('handtalk_users', backup.users);
      }
      if (backup.solicitudes) {
        localStorage.setItem('handtalk_solicitudes', backup.solicitudes);
      }
      if (backup.accessibility) {
        localStorage.setItem('handtalk_accessibility', backup.accessibility);
      }

      this.successMessage = 'Copia de seguridad restaurada exitosamente. Por favor, recarga la página.';
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      this.errorMessage = 'Error al restaurar la copia de seguridad';
      setTimeout(() => this.errorMessage = '', 3000);
    }
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }

  getCurrentDate(): string {
    return new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}

