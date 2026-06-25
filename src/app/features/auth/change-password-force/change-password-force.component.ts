import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';

function passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
  const pass = group.get('nouveau_mot_de_passe')?.value;
  const confirm = group.get('nouveau_mot_de_passe_confirmation')?.value;
  return pass === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'app-change-password-force',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './change-password-force.component.html',
  styleUrls: ['./change-password-force.component.css']
})
export class ChangePasswordForceComponent {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private router = inject(Router);
  private authService = inject(AuthService);

  changeForm: FormGroup;
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor() {
    this.changeForm = this.fb.group({
      ancien_mot_de_passe: ['', [Validators.required]],
      nouveau_mot_de_passe: ['', [Validators.required, Validators.minLength(8)]],
      nouveau_mot_de_passe_confirmation: ['', [Validators.required]]
    }, { validators: passwordMatchValidator });
  }

  onSubmit(): void {
    if (this.changeForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.http.post<any>('/auth/change-password', this.changeForm.value).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set("Votre mot de passe a été modifié avec succès. Redirection...");
        
        // Mettre à jour l'état de l'utilisateur connecté localement
        const user = this.authService.currentUser();
        if (user) {
          user.doit_changer_mdp = false;
          this.authService.currentUser.set({ ...user });
        }

        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 2000);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || "Une erreur est survenue lors de la modification du mot de passe.");
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
