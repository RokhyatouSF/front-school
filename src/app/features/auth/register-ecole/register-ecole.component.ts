import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';

// Validateur personnalisé pour la confirmation du mot de passe
function passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
  const password = group.get('mot_de_passe_admin')?.value;
  const confirmPassword = group.get('mot_de_passe_admin_confirmation')?.value;
  return password === confirmPassword ? null : { mismatch: true };
}

@Component({
  selector: 'app-register-ecole',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register-ecole.component.html',
  styleUrls: ['./register-ecole.component.css']
})
export class RegisterEcoleComponent {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);

  registerForm: FormGroup;
  isLoading = false;
  isSuccess = false;
  showErrors = false;
  errorMessage: string | null = null;
  successData: any = null;

  constructor() {
    this.registerForm = this.fb.group({
      nom_ecole: ['', [Validators.required, Validators.minLength(3)]],
      sous_domaine: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9-]+$/)]],
      nom_admin: ['', [Validators.required]],
      email_admin: ['', [Validators.required, Validators.email]],
      mot_de_passe_admin: ['', [Validators.required, Validators.minLength(8)]],
      mot_de_passe_admin_confirmation: ['', [Validators.required]]
    }, { validators: passwordMatchValidator });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.registerForm.get(fieldName);
    return field ? field.invalid && (field.touched || this.showErrors) : false;
  }

  onSubmit(): void {
    this.showErrors = true;
    this.errorMessage = null;

    if (this.registerForm.invalid) {
      return;
    }

    this.isLoading = true;
    const payload = this.registerForm.value;

    // Appel direct vers l'API d'enregistrement
    // Grâce à l'intercepteur API global, l'URL relative /ecoles/enregistrer est résolue
    this.http.post<any>('/ecoles/enregistrer', payload).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.isSuccess = true;
        this.successData = response;
        // Rediriger immédiatement vers l'URL de connexion spécifique du sous-domaine
        window.location.href = this.getDashboardUrl();
      },
      error: (error) => {
        this.isLoading = false;
        // Tenter de récupérer le message d'erreur renvoyé par Laravel
        if (error.error && error.error.message) {
          this.errorMessage = error.error.message;
        } else if (error.error && error.error.error) {
          this.errorMessage = error.error.error;
        } else {
          this.errorMessage = "Une erreur est survenue lors de la création de l'établissement.";
        }
        console.error('Erreur inscription:', error);
      }
    });
  }

  getDashboardUrl(): string {
    if (!this.successData || !this.successData.ecole) {
      return '/auth/login';
    }
    const subdomain = this.successData.ecole.sous_domaine;
    const protocol = window.location.protocol; // http: ou https:
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';

    // Si on est sur localhost ou IP locale de dev
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `${protocol}//${subdomain}.localhost${port}/auth/login`;
    }

    // Gestion pour les domaines en production (ex: monsaas.com)
    const domainParts = hostname.split('.');
    if (domainParts.length > 1) {
      if (domainParts.length === 3) {
        domainParts[0] = subdomain; // Remplacer le sous-domaine existant (ex: app.monsaas.com -> ecole.monsaas.com)
      } else {
        domainParts.unshift(subdomain); // Ajouter le sous-domaine (ex: monsaas.com -> ecole.monsaas.com)
      }
      return `${protocol}//${domainParts.join('.')}${port}/auth/login`;
    }

    return `${protocol}//${subdomain}.localhost${port}/auth/login`;
  }
}
