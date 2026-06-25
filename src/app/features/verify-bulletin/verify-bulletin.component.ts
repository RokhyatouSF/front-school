import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-verify-bulletin',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './verify-bulletin.component.html',
  styleUrls: ['./verify-bulletin.component.css']
})
export class VerifyBulletinComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  isLoading = signal(true);
  isAuthentic = signal(false);
  bulletinData = signal<any>(null);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const cle = this.route.snapshot.paramMap.get('cle');
    if (!cle) {
      this.errorMessage.set("Clé de signature numérique manquante.");
      this.isLoading.set(false);
      return;
    }

    this.http.get<any>(`/bulletins/verifier/${cle}`).subscribe({
      next: (res) => {
        if (res.statut === 'authentique') {
          this.isAuthentic.set(true);
          this.bulletinData.set(res.donnees);
        } else {
          this.isAuthentic.set(false);
          this.errorMessage.set(res.message);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isAuthentic.set(false);
        this.errorMessage.set(err.error?.message || "Signature numérique invalide. Ce document a pu être altéré.");
        this.isLoading.set(false);
      }
    });
  }
}
