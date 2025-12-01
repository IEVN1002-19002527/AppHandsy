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
        password: this.DEFAULT_PASSWORD,
        role: 'admin'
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

    // Agregar nuevo usuario (por defecto es usuario normal)
    users.push({
      username: username,
      email: email,
      password: password,
      role: 'user'
    });
    
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    return true;
  }

  createUser(username: string, email: string, password: string, role: string = 'user'): boolean {
    const users = this.getUsers();
    
    // Verificar si el usuario ya existe
    if (users.find((u: any) => u.username === username)) {
      return false;
    }

    // Agregar nuevo usuario con rol especificado
    users.push({
      username: username,
      email: email,
      password: password,
      role: role
    });
    
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    return true;
  }

  updateUser(oldUsername: string, username: string, email: string, password: string | null, role: string): boolean {
    if (oldUsername === this.DEFAULT_USERNAME && username !== this.DEFAULT_USERNAME) {
      return false; // No se puede cambiar el nombre del admin principal
    }

    const users = this.getUsers();
    const userIndex = users.findIndex((u: any) => u.username === oldUsername);
    
    if (userIndex === -1) {
      return false;
    }

    // Si se cambia el username, verificar que no exista otro con ese nombre
    if (oldUsername !== username) {
      if (users.find((u: any) => u.username === username && u.username !== oldUsername)) {
        return false;
      }
    }

    // Actualizar usuario
    users[userIndex] = {
      username: username,
      email: email,
      password: password || users[userIndex].password, // Mantener contraseña si no se proporciona
      role: role
    };
    
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    return true;
  }

  getUserByUsername(username: string): any | null {
    const users = this.getUsers();
    return users.find((u: any) => u.username === username) || null;
  }

  login(username: string, password: string): boolean {
    const users = this.getUsers();
    const user = users.find((u: any) => u.username === username && u.password === password);
    
    if (user) {
      const authData = {
        username: username,
        role: user.role || 'user',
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

  isAdmin(): boolean {
    const authData = localStorage.getItem(this.STORAGE_KEY);
    if (!authData) {
      return false;
    }
    
    try {
      const data = JSON.parse(authData);
      return data.role === 'admin' || data.username === this.DEFAULT_USERNAME;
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

  getAllUsers(): any[] {
    return this.getUsers();
  }

  deleteUser(username: string): boolean {
    if (username === this.DEFAULT_USERNAME) {
      return false; // No se puede eliminar al admin por defecto
    }
    
    const users = this.getUsers();
    const filteredUsers = users.filter((u: any) => u.username !== username);
    localStorage.setItem(this.USERS_KEY, JSON.stringify(filteredUsers));
    return true;
  }
}
