import { Injectable, Inject } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'handtalk_auth';
  // En desarrollo, usar proxy de Angular para evitar CORS
  // Si el proxy no funciona, usar URL absoluta temporalmente
  // En producción, usar la URL completa del servidor
  // private readonly API_URL = '/backend/api'; // Proxy (comentado temporalmente)
  private readonly API_URL = 'http://localhost/backend/api'; // URL absoluta (temporal)
  private readonly DEFAULT_USERNAME = 'admin';
  private readonly DEFAULT_PASSWORD = 'admin123';

  constructor(
    private router: Router,
    @Inject(HttpClient) private http: HttpClient
  ) {}

  register(username: string, email: string, password: string): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth.php`, {
      action: 'register',
      username: username,
      email: email,
      password: password
    }).pipe(
      map(response => response.success),
      catchError(() => of(false))
    );
  }

  createUser(username: string, email: string, password: string, role: string = 'user'): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth.php`, {
      action: 'createUser',
      username: username,
      email: email,
      password: password,
      role: role
    }).pipe(
      map(response => response.success),
      catchError(() => of(false))
    );
  }

  updateUser(oldUsername: string, username: string, email: string, password: string | null, role: string): Observable<boolean> {
    // Esta funcionalidad se puede implementar en el backend si es necesaria
    return of(false); // Por ahora retornar false, se puede implementar después
  }

  getUserByUsername(username: string): Observable<any | null> {
    return this.http.get<any>(`${this.API_URL}/auth.php?action=getUser&username=${username}`).pipe(
      map(response => response.success ? response.user : null),
      catchError(() => of(null))
    );
  }

  login(username: string, password: string): Observable<boolean> {
    return this.http.post<any>(`${this.API_URL}/auth.php`, {
      action: 'login',
      username: username,
      password: password
    }).pipe(
      map(response => {
        if (response.success && response.user) {
          const authData = {
            username: response.user.username,
            role: response.user.role || 'user',
            timestamp: Date.now()
          };
          localStorage.setItem(this.STORAGE_KEY, JSON.stringify(authData));
          return true;
        }
        return false;
      }),
      catchError(() => of(false))
    );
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

  getAllUsers(): Observable<any[]> {
    return this.http.get(`${this.API_URL}/auth.php?action=getAllUsers`, {
      responseType: 'text' // Primero recibir como texto para verificar que sea JSON
    }).pipe(
      map(responseText => {
        // Verificar si la respuesta es HTML (error común cuando el proxy no funciona)
        if (typeof responseText === 'string' && responseText.trim().startsWith('<!')) {
          console.error('El servidor devolvió HTML en lugar de JSON. Verifica que el proxy esté funcionando y que el archivo PHP exista.');
          console.error('Respuesta recibida:', responseText.substring(0, 200));
          return [];
        }
        
        // Intentar parsear como JSON
        let response: any;
        try {
          response = JSON.parse(responseText);
        } catch (e) {
          console.error('Error al parsear respuesta JSON:', e);
          console.error('Respuesta recibida:', responseText.substring(0, 200));
          return [];
        }
        
        if (response && response.success && response.users) {
          return response.users;
        }
        
        // Si no tiene la estructura esperada, verificar si es un array directo
        if (Array.isArray(response)) {
          return response;
        }
        
        console.warn('Respuesta inesperada del servidor:', response);
        return [];
      }),
      catchError((error) => {
        console.error('Error al obtener usuarios:', error);
        
        // Si el error tiene un body, intentar extraer información
        if (error.error) {
          console.error('Detalles del error:', error.error);
          
          // Si el error es un string HTML, mostrar mensaje específico
          if (typeof error.error === 'string' && error.error.trim().startsWith('<!')) {
            console.error('El servidor devolvió HTML. Posibles causas:');
            console.error('1. El proxy no está funcionando correctamente');
            console.error('2. El archivo PHP no existe en la ruta esperada');
            console.error('3. Hay un error de PHP que está generando HTML');
            console.error('Respuesta HTML recibida:', error.error.substring(0, 500));
          } else if (typeof error.error === 'string') {
            try {
              const parsed = JSON.parse(error.error);
              console.error('Error parseado:', parsed);
            } catch (e) {
              console.error('No se pudo parsear el error como JSON:', error.error.substring(0, 200));
            }
          }
        }
        
        // Retornar array vacío pero también mostrar error en consola
        return of([]);
      })
    );
  }

  deleteUser(username: string): Observable<boolean> {
    if (username === this.DEFAULT_USERNAME) {
      return of(false); // No se puede eliminar al admin por defecto
    }
    
    return this.http.post<any>(`${this.API_URL}/auth.php`, {
      action: 'deleteUser',
      username: username
    }).pipe(
      map(response => response.success || false),
      catchError(() => of(false))
    );
  }
}
