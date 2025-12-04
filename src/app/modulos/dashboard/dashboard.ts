import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';

interface User {
  username: string;
  email: string;
  role: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {
  users: User[] = [];
  totalUsers: number = 0;
  totalAdmins: number = 0;
  totalRegularUsers: number = 0;
  currentUser: string | null = null;
  errorMessage: string = '';
  successMessage: string = '';

  // Formulario de usuario
  showUserForm: boolean = false;
  isEditing: boolean = false;
  editingUsername: string = '';
  formUsername: string = '';
  formEmail: string = '';
  formPassword: string = '';
  formRole: string = 'user';

  constructor(
    @Inject(AuthService) private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Verificar que el usuario sea admin
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/modulos/letra']);
      return;
    }

    this.currentUser = this.authService.getUsername();
    this.loadUsers();
  }

  loadUsers(): void {
    this.errorMessage = '';
    this.authService.getAllUsers().subscribe({
      next: (allUsers: any[]) => {
        if (allUsers && allUsers.length > 0) {
          this.users = allUsers.map((u: any) => ({
            username: u.username,
            email: u.email || 'N/A',
            role: u.role || 'user'
          }));

          this.totalUsers = this.users.length;
          this.totalAdmins = this.users.filter(u => u.role === 'admin').length;
          this.totalRegularUsers = this.users.filter(u => u.role === 'user').length;
        } else {
          this.users = [];
          this.totalUsers = 0;
          this.totalAdmins = 0;
          this.totalRegularUsers = 0;
          this.errorMessage = 'No se encontraron usuarios. Verifica la conexión a la base de datos.';
        }
      },
      error: (error: any) => {
        console.error('Error al cargar usuarios:', error);
        this.errorMessage = 'Error al cargar usuarios. Verifica que el servidor PHP esté ejecutándose y que la base de datos esté configurada correctamente.';
        this.users = [];
        this.totalUsers = 0;
        this.totalAdmins = 0;
        this.totalRegularUsers = 0;
      }
    });
  }

  openAddUserForm(): void {
    this.isEditing = false;
    this.editingUsername = '';
    this.formUsername = '';
    this.formEmail = '';
    this.formPassword = '';
    this.formRole = 'user';
    this.showUserForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openEditUserForm(username: string): void {
    this.authService.getUserByUsername(username).subscribe({
      next: (user: any) => {
        if (user) {
          this.isEditing = true;
          this.editingUsername = username;
          this.formUsername = user.username;
          this.formEmail = user.email || '';
          this.formPassword = '';
          this.formRole = user.role || 'user';
          this.showUserForm = true;
          this.errorMessage = '';
          this.successMessage = '';
        }
      },
      error: () => {
        this.errorMessage = 'Error al cargar información del usuario';
      }
    });
  }

  closeUserForm(): void {
    this.showUserForm = false;
    this.isEditing = false;
    this.editingUsername = '';
    this.formUsername = '';
    this.formEmail = '';
    this.formPassword = '';
    this.formRole = 'user';
    this.errorMessage = '';
    this.successMessage = '';
  }

  saveUser(): void {
    this.errorMessage = '';
    this.successMessage = '';

    // Validaciones
    if (!this.formUsername.trim() || !this.formEmail.trim()) {
      this.errorMessage = 'Usuario y email son obligatorios';
      return;
    }

    if (!this.isEditing && !this.formPassword.trim()) {
      this.errorMessage = 'La contraseña es obligatoria para nuevos usuarios';
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.formEmail)) {
      this.errorMessage = 'Por favor, ingresa un email válido';
      return;
    }

    if (this.isEditing) {
      // Actualizar usuario existente
      const success = this.authService.updateUser(
        this.editingUsername,
        this.formUsername,
        this.formEmail,
        this.formPassword.trim() || null,
        this.formRole
      );

      if (success) {
        this.successMessage = `Usuario "${this.formUsername}" actualizado exitosamente`;
        this.loadUsers();
        setTimeout(() => {
          this.closeUserForm();
        }, 1500);
      } else {
        this.errorMessage = 'Error al actualizar el usuario. Verifica que el nombre de usuario no esté en uso.';
      }
    } else {
      // Crear nuevo usuario
      this.authService.createUser(
        this.formUsername,
        this.formEmail,
        this.formPassword,
        this.formRole
      ).subscribe({
        next: (success: boolean) => {
          if (success) {
            this.successMessage = `Usuario "${this.formUsername}" creado exitosamente`;
            this.loadUsers();
            setTimeout(() => {
              this.closeUserForm();
            }, 1500);
          } else {
            this.errorMessage = 'El nombre de usuario ya existe o hubo un error. Por favor, verifica e intenta de nuevo.';
          }
        },
        error: () => {
          this.errorMessage = 'Error de conexión. Verifica que el servidor esté ejecutándose.';
        }
      });
    }
  }

  deleteUser(username: string): void {
    if (username === 'admin') {
      this.errorMessage = 'No se puede eliminar al administrador principal';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }

    if (confirm(`¿Estás seguro de que deseas eliminar al usuario "${username}"?`)) {
      this.authService.deleteUser(username).subscribe({
        next: (success: boolean) => {
          if (success) {
            this.successMessage = `Usuario "${username}" eliminado exitosamente`;
            this.loadUsers();
            setTimeout(() => this.successMessage = '', 3000);
          } else {
            this.errorMessage = 'Error al eliminar el usuario. Verifica que el usuario exista y que tengas permisos.';
            setTimeout(() => this.errorMessage = '', 3000);
          }
        },
        error: () => {
          this.errorMessage = 'Error de conexión al eliminar el usuario. Verifica que el servidor esté ejecutándose.';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  getRoleBadgeClass(role: string): string {
    return role === 'admin' ? 'badge-admin' : 'badge-user';
  }

  getRoleLabel(role: string): string {
    return role === 'admin' ? 'Administrador' : 'Usuario';
  }
}
