import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-ayuda',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './ayuda.html',
  styleUrl: './ayuda.css'
})
export class AyudaComponent implements OnInit {
  formData = {
    nombre: '',
    email: '',
    tipoSolicitud: 'consulta',
    asunto: '',
    mensaje: '',
    urgencia: 'normal'
  };

  isLoading: boolean = false;
  successMessage: string = '';
  errorMessage: string = '';
  isAuthenticated: boolean = false;

  tiposSolicitud = [
    { value: 'consulta', label: 'Consulta General', icon: '💬' },
    { value: 'tecnica', label: 'Soporte Técnico', icon: '🔧' },
    { value: 'accesibilidad', label: 'Ayuda de Accesibilidad', icon: '♿' },
    { value: 'personalizada', label: 'Ayuda Personalizada', icon: '👤' },
    { value: 'reporte', label: 'Reportar Problema', icon: '🐛' },
    { value: 'sugerencia', label: 'Sugerencia', icon: '💡' }
  ];

  nivelesUrgencia = [
    { value: 'baja', label: 'Baja', color: '#51cf66' },
    { value: 'normal', label: 'Normal', color: '#ffd700' },
    { value: 'alta', label: 'Alta', color: '#ff9800' },
    { value: 'urgente', label: 'Urgente', color: '#ff6b6b' }
  ];

  constructor(
    private http: HttpClient,
    @Inject(AuthService) private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Verificar si está autenticado
    this.isAuthenticated = this.authService.isAuthenticated();
    
    // Cargar datos del usuario si está autenticado
    if (this.isAuthenticated) {
      const username = this.authService.getUsername();
      if (username) {
        this.formData.nombre = username;
      }
    }
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    // Validaciones
    if (!this.formData.nombre.trim() || !this.formData.email.trim() || !this.formData.mensaje.trim()) {
      this.errorMessage = 'Por favor, completa todos los campos obligatorios';
      return;
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.formData.email)) {
      this.errorMessage = 'Por favor, ingresa un email válido';
      return;
    }

    this.isLoading = true;

    // Simular envío (en producción, esto sería una llamada al backend)
    setTimeout(() => {
      // Guardar solicitud en localStorage (simulación)
      const solicitudes = this.getSolicitudes();
      const nuevaSolicitud = {
        id: Date.now(),
        ...this.formData,
        fecha: new Date().toISOString(),
        estado: 'pendiente'
      };
      solicitudes.push(nuevaSolicitud);
      localStorage.setItem('handtalk_solicitudes', JSON.stringify(solicitudes));

      this.isLoading = false;
      this.successMessage = '¡Solicitud enviada exitosamente! Nos pondremos en contacto contigo pronto.';
      
      // Limpiar formulario
      this.formData = {
        nombre: this.formData.nombre, // Mantener el nombre si está autenticado
        email: '',
        tipoSolicitud: 'consulta',
        asunto: '',
        mensaje: '',
        urgencia: 'normal'
      };

      setTimeout(() => {
        this.successMessage = '';
      }, 5000);
    }, 1000);
  }

  private getSolicitudes(): any[] {
    const solicitudes = localStorage.getItem('handtalk_solicitudes');
    if (solicitudes) {
      try {
        return JSON.parse(solicitudes);
      } catch {
        return [];
      }
    }
    return [];
  }

  getTipoSolicitudLabel(value: string): string {
    const tipo = this.tiposSolicitud.find(t => t.value === value);
    return tipo ? tipo.label : value;
  }

  getUrgenciaLabel(value: string): string {
    const urgencia = this.nivelesUrgencia.find(u => u.value === value);
    return urgencia ? urgencia.label : value;
  }

  getImagePath(filename: string): string {
    // Usar ruta desde la carpeta assets/img que Angular puede servir
    return `/assets/img/${filename}`;
  }
}

