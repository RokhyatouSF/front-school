import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { User } from '../models/user.model';
import { TenantService } from './tenant.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private tenantService = inject(TenantService);

  currentUser = signal<User | null>(null);
  isAuthenticated = computed(() => this.currentUser() !== null);

  constructor() {
    this.checkSession();
  }

  login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post<any>('/auth/login', credentials).pipe(
      tap(response => {
        localStorage.setItem('auth_token', response.access_token);
        if (response.user && response.user.ecole_id) {
          this.tenantService.setEcoleId(response.user.ecole_id);
        }
        
        const userModel: User = {
          id: response.user.id,
          name: response.user.name,
          email: response.user.email,
          ecole_id: response.user.ecole_id,
          is_super_admin: response.user.role === 'SuperAdmin',
          is_active: true,
          doit_changer_mdp: response.user.doit_changer_mdp,
          role: response.user.role,
          permissions: response.user.permissions || []
        };
        this.currentUser.set(userModel);
      })
    );
  }

  logout(): void {
    this.http.post('/auth/logout', {}).subscribe({
      next: () => this.clearSession(),
      error: () => this.clearSession()
    });
  }

  private clearSession(): void {
    localStorage.removeItem('auth_token');
    this.tenantService.setEcoleId(null);
    this.currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  loadCurrentUser(): Observable<User> {
    return this.http.get<User>('/user').pipe(
      tap(user => {
        this.currentUser.set(user);
        if (user && user.ecole_id) {
          this.tenantService.setEcoleId(user.ecole_id);
        }
      })
    );
  }

  private checkSession(): void {
    // Si un jeton magique est présent dans l'URL, on ignore l'ancienne session
    // car le LoginComponent va gérer l'activation et écraser le jeton
    if (typeof window !== 'undefined' && window.location.search.includes('magic_token=')) {
      return;
    }

    const token = localStorage.getItem('auth_token');
    if (token) {
      this.loadCurrentUser().subscribe({
        error: () => this.clearSession()
      });
    }
  }

  hasRole(role: string): boolean {
    const user = this.currentUser();
    return user ? user.role === role : false;
  }

  hasPermission(permission: string): boolean {
    const user = this.currentUser();
    return user ? (user.permissions?.includes(permission) ?? false) : false;
  }
}
