import { Injectable, Inject } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // API Flask en lugar de PHP
  private readonly API_URL = 'http://localhost:5000/api'; // Flask API
  private readonly DEFAULT_USERNAME = 'admin';
  private readonly DEFAULT_PASSWORD = 'admin123';

  constructor(
    private router: Router,
    @Inject(HttpClient) private http: HttpClient
  ) {}

  register(username: string, email: string, password: string): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth`, {
      action: 'register',
      username: username,
      email: email,
      password: password
    }).pipe(
      map(response => response.exito || false),
      catchError(() => of(false))
    );
  }

  createUser(username: string, email: string, password: string, role: string = 'user'): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth`, {
      action: 'createUser',
      username: username,
      email: email,
      password: password,
      role: role
    }).pipe(
      map(response => response.exito || false),
      catchError(() => of(false))
    );
  }

  updateUser(oldUsername: string, username: string, email: string, password: string | null, role: string): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth`, {
      action: 'updateUser',
      oldUsername: oldUsername,
      username: username,
      email: email,
      password: password,
      role: role
    }).pipe(
      map(response => response.exito || false),
      catchError(() => of(false))
    );
  }

  deleteUser(username: string): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth`, {
      action: 'deleteUser',
      username: username
    }).pipe(
      map(response => response.exito || false),
      catchError(() => of(false))
    );
  }

  login(username: string, password: string): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth`, {
      action: 'login',
      username: username,
      password: password
    }).pipe(
      map(response => {
        if (response.exito && response.user) {
          // Guardar solo en sesión (no localStorage)
          sessionStorage.setItem('handtalk_auth', JSON.stringify({
            username: response.user.username,
            email: response.user.email,
            role: response.user.role || 'user',
            id: response.user.id
          }));
          return true;
        }
        return false;
      }),
      catchError(() => of(false))
    );
  }

  logout(): void {
    sessionStorage.removeItem('handtalk_auth');
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    const authData = sessionStorage.getItem('handtalk_auth');
    if (!authData) {
      return false;
    }
    
    try {
      const data = JSON.parse(authData);
      return !!data.username;
    } catch {
      return false;
    }
  }

  isAdmin(): boolean {
    const authData = sessionStorage.getItem('handtalk_auth');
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
    const authData = sessionStorage.getItem('handtalk_auth');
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

  getUserByUsername(username: string): Observable<any | null> {
    return this.http.get<any>(`${this.API_URL}/auth?action=getUser&username=${username}`).pipe(
      map(response => {
        if (response.exito && response.user) {
          return response.user;
        }
        return null;
      }),
      catchError(() => of(null))
    );
  }

  getAllUsers(): Observable<any[]> {
    return this.http.get<any>(`${this.API_URL}/auth?action=getAllUsers`).pipe(
      map(response => {
        if (response.exito && response.users) {
          return response.users;
        }
        return [];
      }),
      catchError(() => of([]))
    );
  }

  getCurrentUser(): any | null {
    const authData = sessionStorage.getItem('handtalk_auth');
    if (authData) {
      try {
        return JSON.parse(authData);
      } catch {
        return null;
      }
    }
    return null;
  }
}

