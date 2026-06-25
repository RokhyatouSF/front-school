import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TenantService } from '../../../core/services/tenant.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  protected tenantService = inject(TenantService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loginForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;

  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const magicToken = params['magic_token'];
      if (magicToken) {
        localStorage.setItem('auth_token', magicToken);
        this.isLoading = true;
        this.errorMessage = null;

        this.authService.loadCurrentUser().subscribe({
          next: (user) => {
            this.isLoading = false;
            if (user && user.doit_changer_mdp) {
              this.router.navigate(['/auth/change-password-force']);
            } else {
              this.router.navigate(['/dashboard']);
            }
          },
          error: (err) => {
            this.isLoading = false;
            localStorage.removeItem('auth_token');
            if (err.error && err.error.message) {
              this.errorMessage = err.error.message;
            } else {
              this.errorMessage = "Le lien d'activation a expiré ou est invalide.";
            }
            console.error('Erreur magic token login:', err);
          }
        });
      }
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    this.authService.login(this.loginForm.value).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.user && res.user.doit_changer_mdp) {
          this.router.navigate(['/auth/change-password-force']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.isLoading = false;
        if (err.error && err.error.message) {
          this.errorMessage = err.error.message;
        } else {
          this.errorMessage = "Identifiants de connexion incorrects.";
        }
        console.error('Erreur login:', err);
      }
    });
  }
}
