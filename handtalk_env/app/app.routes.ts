import { Routes } from '@angular/router';
import { AuthGuard } from './auth.guard';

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
        path: 'modulos',
        loadChildren: () => import('./modulos/modulos.routes').then(m => m.default),
        canActivate: [AuthGuard]
    }
];
