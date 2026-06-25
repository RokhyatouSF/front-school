import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-super-admin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './super-admin.component.html',
  styleUrls: ['./super-admin.component.css']
})
export class SuperAdminComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  protected authService = inject(AuthService);

  activeTab = signal<'ecoles' | 'statistiques'>('ecoles');

  // Écoles
  ecoles = signal<any[]>([]);
  isLoadingEcoles = signal(false);
  selectedEcole = signal<any>(null);
  showDetailModal = signal(false);
  isLoadingDetail = signal(false);

  // Statut modal
  showStatutModal = signal(false);
  statutForm: FormGroup;
  isUpdatingStatut = signal(false);
  statutError = signal<string | null>(null);

  // Abonnement modal
  showAbonnementModal = signal(false);
  abonnementForm: FormGroup;
  isUpdatingAbonnement = signal(false);
  abonnementError = signal<string | null>(null);

  // Statistiques
  stats = signal<any>(null);
  isLoadingStats = signal(false);

  constructor() {
    this.statutForm = this.fb.group({
      statut: ['', [Validators.required]]
    });

    this.abonnementForm = this.fb.group({
      statut_abonnement: ['', [Validators.required]],
      date_expiration_abonnement: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadEcoles();
    this.loadStats();
  }

  loadEcoles(): void {
    this.isLoadingEcoles.set(true);
    this.http.get<any>('/super-admin/ecoles').subscribe({
      next: (res) => {
        this.ecoles.set(res.data || res || []);
        this.isLoadingEcoles.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement écoles:', err);
        this.isLoadingEcoles.set(false);
      }
    });
  }

  loadStats(): void {
    this.isLoadingStats.set(true);
    this.http.get<any>('/super-admin/statistiques').subscribe({
      next: (res) => {
        this.stats.set(res);
        this.isLoadingStats.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement statistiques:', err);
        this.isLoadingStats.set(false);
      }
    });
  }

  viewDetail(ecole: any): void {
    this.showDetailModal.set(true);
    this.isLoadingDetail.set(true);
    this.http.get<any>(`/super-admin/ecoles/${ecole.id}`).subscribe({
      next: (res) => {
        this.selectedEcole.set(res);
        this.isLoadingDetail.set(false);
      },
      error: () => {
        this.selectedEcole.set(ecole);
        this.isLoadingDetail.set(false);
      }
    });
  }

  closeDetailModal(): void {
    this.showDetailModal.set(false);
    this.selectedEcole.set(null);
  }

  openStatutModal(ecole: any): void {
    this.selectedEcole.set(ecole);
    this.statutForm.patchValue({ statut: ecole.statut || 'actif' });
    this.statutError.set(null);
    this.showStatutModal.set(true);
  }

  closeStatutModal(): void {
    this.showStatutModal.set(false);
  }

  updateStatut(): void {
    if (this.statutForm.invalid || !this.selectedEcole()) return;
    this.isUpdatingStatut.set(true);
    this.statutError.set(null);

    this.http.patch<any>(`/super-admin/ecoles/${this.selectedEcole().id}/statut`, this.statutForm.value).subscribe({
      next: () => {
        this.isUpdatingStatut.set(false);
        this.showStatutModal.set(false);
        this.loadEcoles();
      },
      error: (err) => {
        this.isUpdatingStatut.set(false);
        this.statutError.set(err.error?.message || 'Erreur lors de la mise à jour du statut.');
      }
    });
  }

  openAbonnementModal(ecole: any): void {
    this.selectedEcole.set(ecole);
    this.abonnementForm.patchValue({
      statut_abonnement: ecole.statut_abonnement || 'essai',
      date_expiration_abonnement: ecole.date_expiration_abonnement
        ? ecole.date_expiration_abonnement.substring(0, 10)
        : ''
    });
    this.abonnementError.set(null);
    this.showAbonnementModal.set(true);
  }

  closeAbonnementModal(): void {
    this.showAbonnementModal.set(false);
  }

  updateAbonnement(): void {
    if (this.abonnementForm.invalid || !this.selectedEcole()) return;
    this.isUpdatingAbonnement.set(true);
    this.abonnementError.set(null);

    this.http.patch<any>(`/super-admin/ecoles/${this.selectedEcole().id}/abonnement`, this.abonnementForm.value).subscribe({
      next: () => {
        this.isUpdatingAbonnement.set(false);
        this.showAbonnementModal.set(false);
        this.loadEcoles();
      },
      error: (err) => {
        this.isUpdatingAbonnement.set(false);
        this.abonnementError.set(err.error?.message || 'Erreur lors de la mise à jour de l\'abonnement.');
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  getStatutClass(statut: string): string {
    switch (statut) {
      case 'actif': return 'badge-actif';
      case 'suspendu': return 'badge-suspendu';
      case 'inactif': return 'badge-inactif';
      default: return 'badge-default';
    }
  }

  getAbonnementClass(statut: string): string {
    switch (statut) {
      case 'actif': return 'badge-actif';
      case 'essai': return 'badge-essai';
      case 'expire': return 'badge-expire';
      default: return 'badge-default';
    }
  }
}
