import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(
    @Inject(AuthService) private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Si ya está autenticado, redirigir a los módulos
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/modulos/letra']);
    }
  }

  onSubmit(): void {
    this.errorMessage = '';
    
    if (!this.username.trim() || !this.password.trim()) {
      this.errorMessage = 'Por favor, completa todos los campos';
      return;
    }

    this.isLoading = true;

    this.authService.login(this.username, this.password).subscribe({
      next: (success: boolean) => {
        if (success) {
          this.router.navigate(['/modulos/letra']);
        } else {
          this.errorMessage = 'Usuario o contraseña incorrectos';
          this.isLoading = false;
        }
      },
      error: () => {
        this.errorMessage = 'Error de conexión. Verifica que el servidor esté ejecutándose.';
        this.isLoading = false;
      }
    });
  }
  
  getVideoPath(filename: string): string {
    // Usar ruta desde la carpeta assets que Angular puede servir
    return `/assets/img/${filename}`;
  }
}
