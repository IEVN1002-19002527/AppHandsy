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
        loadComponent: () => import('./login/login').then(m => m.LoginComponent)
    },
    {
        path: 'registro',
        loadComponent: () => import('./registro/registro').then(m => m.RegistroComponent)
    },
    {
        path: 'ayuda',
        loadComponent: () => import('./ayuda/ayuda').then(m => m.AyudaComponent)
    },
    {
        path: 'seguridad',
        loadComponent: () => import('./seguridad/seguridad').then(m => m.SeguridadComponent)
    },
    {
        path: 'multimedia',
        loadComponent: () => import('./multimedia/multimedia').then(m => m.MultimediaComponent),
        canActivate: [AdminGuard]
    },
    {
        path: 'perfil',
        loadComponent: () => import('./perfil/perfil').then(m => m.PerfilComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'progreso',
        loadComponent: () => import('./progreso/progreso').then(m => m.ProgresoComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'estadisticas',
        loadComponent: () => import('./estadisticas/estadisticas').then(m => m.EstadisticasComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/dashboard').then(m => m.DashboardComponent),
        canActivate: [AdminGuard]
    },
    {
        path: 'configuracion',
        loadComponent: () => import('./configuracion/configuracion').then(m => m.ConfiguracionComponent),
        canActivate: [AuthGuard]
    },
    {
        path: 'modulos',
        loadChildren: () => import('./modulos/modulos.routes').then(m => m.default),
        canActivate: [AuthGuard]
    }
];
