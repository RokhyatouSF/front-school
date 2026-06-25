import { Component, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../core/services/tenant.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent {
  protected authService = inject(AuthService);
  protected tenantService = inject(TenantService);
  private router = inject(Router);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user && user.doit_changer_mdp) {
        this.router.navigate(['/auth/change-password-force']);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }

  getWelcomeSubtitle(): string {
    const user = this.authService.currentUser();
    if (!user) return '';

    if (user.is_super_admin || user.role === 'SuperAdmin') {
      return 'Console de Super Administration - Gestion globale de la plateforme SaaS.';
    }

    switch (user.role) {
      case 'Administrateur':
        return "Portail d'Administration - Gestion et supervision de votre établissement.";
      case 'Enseignant':
        return "Espace Enseignant - Suivi de vos classes, matières et saisie des évaluations.";
      case 'Etudiant':
        return "Espace Étudiant - Suivi de vos cours, de vos évaluations et bulletins.";
      default:
        return "Bienvenue sur le portail de gestion de votre école.";
    }
  }

  isMenuVisible(menu: string): boolean {
    const user = this.authService.currentUser();
    if (!user) return false;

    if (menu === 'super-admin') {
      return user.is_super_admin === true;
    }

    if (user.role === 'SuperAdmin' || user.role === 'Administrateur') {
      return true;
    }

    switch (menu) {
      case 'overview':
        return true;
      case 'classes':
      case 'matieres':
        return user.role === 'Enseignant';
      case 'enseignants':
        return user.role === 'Enseignant' || user.role === 'Etudiant';
      case 'etudiants':
        return user.role === 'Enseignant';
      case 'inscriptions':
        return false; // Seuls les administrateurs gèrent les inscriptions
      case 'notes':
        return user.role === 'Enseignant' || user.role === 'Etudiant';
      case 'bulletins':
        return true;
      case 'settings':
      case 'corbeille':
        return false; // Seuls les administrateurs y ont accès
      default:
        return false;
    }
  }
}
