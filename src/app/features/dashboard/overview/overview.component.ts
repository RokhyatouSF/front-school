import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

import { TenantService } from '../../../core/services/tenant.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.css']
})
export class OverviewComponent implements OnInit {
  private http = inject(HttpClient);
  protected tenantService = inject(TenantService);
  protected authService = inject(AuthService);

  stats = signal({
    classes: 0,
    matieres: 0,
    enseignants: 0,
    etudiants: 0,
    notes: 0
  });

  subscription = signal<any>({
    statut_abonnement: 'essai',
    date_fin_essai: '',
    jours_restants: 0
  });

  isLoading = signal(true);

  // Subscription modal
  showSubscribeModal = signal(false);
  isSubscribing = signal(false);
  subscribeSuccess = signal<string | null>(null);
  subscribeError = signal<string | null>(null);
  paymentUrl = signal<string | null>(null);

  ngOnInit(): void {
    this.http.get<any>('/dashboard/stats').subscribe({
      next: (res: any) => {
        if (res.stats) {
          this.stats.set({
            classes: res.stats.classes || 0,
            matieres: res.stats.matieres || 0,
            enseignants: res.stats.enseignants || 0,
            etudiants: res.stats.etudiants || 0,
            notes: res.stats.notes || 0
          });
        }

        if (res.statut) {
          const targetDateStr = res.statut.date_expiration_abonnement || res.statut.date_fin_essai;
          let diffDays = 0;
          if (targetDateStr) {
            const expiration = new Date(targetDateStr);
            const diffTime = expiration.getTime() - new Date().getTime();
            diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          }

          this.subscription.set({
            statut_abonnement: res.statut.statut_abonnement || 'essai',
            date_fin_essai: targetDateStr || '',
            jours_restants: diffDays > 0 ? diffDays : 0
          });
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement statistiques:', err);
        this.isLoading.set(false);
      }
    });
  }

  openSubscribeModal(): void {
    this.subscribeSuccess.set(null);
    this.subscribeError.set(null);
    this.paymentUrl.set(null);
    this.showSubscribeModal.set(true);
  }

  closeSubscribeModal(): void {
    this.showSubscribeModal.set(false);
  }

  souscrire(methode: string): void {
    this.isSubscribing.set(true);
    this.subscribeError.set(null);

    this.http.post<any>('/abonnement/souscrire', { methode_paiement: methode }).subscribe({
      next: (res) => {
        this.isSubscribing.set(false);
        this.subscribeSuccess.set(res.message || 'Votre demande de souscription a été initialisée.');
        if (res.url_paiement || res.payment_url) {
          this.paymentUrl.set(res.url_paiement || res.payment_url);
        }
      },
      error: (err) => {
        this.isSubscribing.set(false);
        this.subscribeError.set(err.error?.message || 'Erreur lors de l\'initialisation du paiement.');
      }
    });
  }
}

