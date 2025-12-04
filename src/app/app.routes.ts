import { Routes } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { AdminGuard } from './admin.guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: '/login',
        pathMatch: 'full'
    },
    {
        path: 'login',
        loadComponent: () => import('./modulos/login/login').then(m => m.LoginComponent)
    },
    {
        path: 'registro',
        loadComponent: () => import('./modulos/registro/registro').then(m => m.RegistroComponent)
    },
    {
        path: 'ayuda',
        loadComponent: () => import('./modulos/ayuda/ayuda').then(m => m.AyudaComponent)
    },
    {
        path: 'seguridad',
        loadComponent: () => import('./modulos/seguridad/seguridad').then(m => m.SeguridadComponent)
    },
    {
        path: 'multimedia',
        loadComponent: () => import('./modulos/multimedia/multimedia').then(m => m.MultimediaComponent),
        canActivate: [AdminGuard]
    },
    {
        path: 'perfil',
        loadComponent: () => import('./modulos/perfil/perfil').then(m => m.PerfilComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'progreso',
        loadComponent: () => import('./modulos/progreso/progreso').then(m => m.ProgresoComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'estadisticas',
        loadComponent: () => import('./modulos/estadisticas/estadisticas').then(m => m.EstadisticasComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'dashboard',
        loadComponent: () => import('./modulos/dashboard/dashboard').then(m => m.DashboardComponent),
        canActivate: [AdminGuard]
    },
    {
        path: 'configuracion',
        loadComponent: () => import('./modulos/configuracion/configuracion').then(m => m.ConfiguracionComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'modulos',
        loadChildren: () => import('./modulos/actividades/modulos.routes').then(m => m.default),
        canActivate: [AuthGuard]
    }
];
