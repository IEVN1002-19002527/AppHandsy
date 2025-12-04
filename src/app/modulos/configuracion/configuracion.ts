import { Component, OnInit, OnDestroy, AfterViewInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AccessibilityService, AccessibilitySettings } from '../../accessibility.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.css'
})
export class ConfiguracionComponent implements OnInit, OnDestroy, AfterViewInit {
  settings: AccessibilitySettings = {
    fontSize: 'normal',
    theme: 'light',
    highContrast: false
  };

  private subscription?: Subscription;
  successMessage: string = '';

  constructor(
    @Inject(AccessibilityService) private accessibilityService: AccessibilityService
  ) {}

  ngOnInit(): void {
    this.settings = { ...this.accessibilityService.getSettings() };
    
    this.subscription = this.accessibilityService.settings$.subscribe((settings: AccessibilitySettings) => {
      this.settings = { ...settings };
    });
  }

  ngAfterViewInit(): void {
    // Agregar event listeners a los inputs con data-action
    setTimeout(() => {
      // Radio buttons de fontSize
      const fontSizeInputs = document.querySelectorAll('input[name="fontSize"][data-action="fontSize"]');
      fontSizeInputs.forEach((input) => {
        input.addEventListener('change', () => {
          this.onFontSizeChange();
        });
      });

      // Radio buttons de theme
      const themeInputs = document.querySelectorAll('input[name="theme"][data-action="theme"]');
      themeInputs.forEach((input) => {
        input.addEventListener('change', () => {
          this.onThemeChange();
        });
      });

      // Checkbox de highContrast
      const highContrastInput = document.querySelector('input[type="checkbox"][data-action="highContrast"]');
      if (highContrastInput) {
        highContrastInput.addEventListener('change', () => {
          this.onHighContrastChange();
        });
      }
    }, 0);
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  getFontSizeLabel(size: string): string {
    const labels: { [key: string]: string } = {
      'normal': 'Normal',
      'large': 'Grande',
      'extra-large': 'Extra Grande'
    };
    return labels[size] || size;
  }

  getThemeLabel(theme: string): string {
    const labels: { [key: string]: string } = {
      'light': 'Claro',
      'dark': 'Oscuro',
      'high-contrast': 'Alto Contraste'
    };
    return labels[theme] || theme;
  }

  onFontSizeChange(): void {
    this.accessibilityService.updateSettings({ fontSize: this.settings.fontSize });
    this.showSuccessMessage('Tamaño de fuente actualizado');
  }

  onThemeChange(): void {
    this.accessibilityService.updateSettings({ theme: this.settings.theme });
    this.showSuccessMessage('Tema actualizado');
  }

  onHighContrastChange(): void {
    this.accessibilityService.updateSettings({ highContrast: this.settings.highContrast });
    this.showSuccessMessage('Contraste actualizado');
  }

  resetSettings(): void {
    if (confirm('¿Estás seguro de que deseas restaurar la configuración por defecto?')) {
      this.accessibilityService.resetSettings();
      this.settings = { ...this.accessibilityService.getSettings() };
      this.showSuccessMessage('Configuración restaurada');
    }
  }

  private showSuccessMessage(message: string): void {
    this.successMessage = message;
    setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }

  getImagePath(filename: string): string {
    // Usar ruta desde la carpeta assets/img que Angular puede servir
    return `/assets/img/${filename}`;
  }
}
