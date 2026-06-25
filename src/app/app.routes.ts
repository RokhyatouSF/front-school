import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';

export const routes: Routes = [
  { path: 'register-ecole', loadComponent: () => import('./features/auth/register-ecole/register-ecole.component').then(m => m.RegisterEcoleComponent) },
  { path: 'auth/login', loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) },
  { path: 'auth/forgot-password', loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  { path: 'auth/reset-password', loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent) },
  { path: 'auth/change-password-force', loadComponent: () => import('./features/auth/change-password-force/change-password-force.component').then(m => m.ChangePasswordForceComponent), canActivate: [authGuard] },
  { path: 'bulletins/verifier/:cle', loadComponent: () => import('./features/verify-bulletin/verify-bulletin.component').then(m => m.VerifyBulletinComponent) },
  {
    path: 'super-admin',
    loadComponent: () => import('./features/super-admin/super-admin.component').then(m => m.SuperAdminComponent),
    canActivate: [superAdminGuard]
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./features/dashboard/overview/overview.component').then(m => m.OverviewComponent) },
      { path: 'classes', loadComponent: () => import('./features/dashboard/classes/classes.component').then(m => m.ClassesComponent) },
      { path: 'matieres', loadComponent: () => import('./features/dashboard/matieres/matieres.component').then(m => m.MatieresComponent) },
      { path: 'enseignants', loadComponent: () => import('./features/dashboard/enseignants/enseignants.component').then(m => m.EnseignantsComponent) },
      { path: 'etudiants', loadComponent: () => import('./features/dashboard/etudiants/etudiants.component').then(m => m.EtudiantsComponent) },
      { path: 'inscriptions', loadComponent: () => import('./features/dashboard/inscriptions/inscriptions.component').then(m => m.InscriptionsComponent) },
      { path: 'notes', loadComponent: () => import('./features/dashboard/notes/notes.component').then(m => m.NotesComponent) },
      { path: 'bulletins', loadComponent: () => import('./features/dashboard/bulletins/bulletins.component').then(m => m.BulletinsComponent) },
      { path: 'settings', loadComponent: () => import('./features/dashboard/settings/settings.component').then(m => m.SettingsComponent) },
      { path: 'corbeille', loadComponent: () => import('./features/dashboard/corbeille/corbeille.component').then(m => m.CorbeilleComponent) }
    ]
  },
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'auth/login' }
];
