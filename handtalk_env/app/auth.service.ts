import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'handtalk_auth';
  private readonly USERS_KEY = 'handtalk_users';
  private readonly DEFAULT_USERNAME = 'admin';
  private readonly DEFAULT_PASSWORD = 'admin123';

  constructor(private router: Router) {
    // Inicializar usuarios por defecto si no existen
    this.initializeDefaultUsers();
  }

  private initializeDefaultUsers(): void {
    const users = this.getUsers();
    // Agregar usuario admin por defecto si no existe
    if (!users.find((u: any) => u.username === this.DEFAULT_USERNAME)) {
      users.push({
        username: this.DEFAULT_USERNAME,
        email: 'admin@handtalk.com',
        password: this.DEFAULT_PASSWORD
      });
      localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    }
  }

  private getUsers(): any[] {
    const usersData = localStorage.getItem(this.USERS_KEY);
    if (usersData) {
      try {
        return JSON.parse(usersData);
      } catch {
        return [];
      }
    }
    return [];
  }

  register(username: string, email: string, password: string): boolean {
    const users = this.getUsers();
    
    // Verificar si el usuario ya existe
    if (users.find((u: any) => u.username === username)) {
      return false;
    }

    // Agregar nuevo usuario
    users.push({
      username: username,
      email: email,
      password: password
    });
    
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    return true;
  }

  login(username: string, password: string): boolean {
    const users = this.getUsers();
    const user = users.find((u: any) => u.username === username && u.password === password);
    
    if (user) {
      const authData = {
        username: username,
        timestamp: Date.now()
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(authData));
      return true;
    }
    return false;
  }

  logout(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    const authData = localStorage.getItem(this.STORAGE_KEY);
    if (!authData) {
      return false;
    }
    
    try {
      const data = JSON.parse(authData);
      // Verificar que la sesión no sea muy antigua (opcional: 24 horas)
      const maxAge = 24 * 60 * 60 * 1000; // 24 horas
      if (Date.now() - data.timestamp > maxAge) {
        this.logout();
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  getUsername(): string | null {
    const authData = localStorage.getItem(this.STORAGE_KEY);
    if (authData) {
      try {
        const data = JSON.parse(authData);
        return data.username || null;
      } catch {
        return null;
      }
    }
    return null;
  }
}
