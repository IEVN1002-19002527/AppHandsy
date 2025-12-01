import { Navbar } from './navbar/navbar';
import { Component, signal, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { AuthService } from './auth.service';
import { AccessibilityService } from './accessibility.service';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Navbar, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('HandTalk');
  showNavbar: boolean = false;

  constructor(
    private authService: AuthService,
    private accessibilityService: AccessibilityService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Inicializar servicio de accesibilidad (aplica estilos automáticamente)
    this.accessibilityService.getSettings();
    
    // Verificar autenticación inicial
    this.updateNavbarVisibility();
    
    // Escuchar cambios de ruta
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateNavbarVisibility();
      });
  }

  private updateNavbarVisibility(): void {
    const isLoginPage = this.router.url === '/login' || this.router.url === '/registro';
    const isAyudaPage = this.router.url === '/ayuda';
    // Mostrar navbar si está autenticado o está en la página de ayuda
    this.showNavbar = !isLoginPage && (this.authService.isAuthenticated() || isAyudaPage);
  }
}
