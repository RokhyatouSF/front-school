import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';

interface TrashedData {
  etudiants: any[];
  notes: any[];
  bulletins: any[];
  enseignants: any[];
  transactions: any[];
}

@Component({
  selector: 'app-corbeille',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './corbeille.component.html',
  styleUrls: ['./corbeille.component.css']
})
export class CorbeilleComponent implements OnInit {
  private http = inject(HttpClient);
  protected authService = inject(AuthService);

  activeTab = signal<string>('etudiants');
  isLoading = signal(false);

  deletedItems = signal<TrashedData>({
    etudiants: [],
    notes: [],
    bulletins: [],
    enseignants: [],
    transactions: []
  });

  ngOnInit(): void {
    this.loadDeletedItems();
  }

  loadDeletedItems(): void {
    this.isLoading.set(true);
    this.http.get<TrashedData>('/corbeille').subscribe({
      next: (data) => {
        this.deletedItems.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur de chargement de la corbeille:', err);
        this.isLoading.set(false);
      }
    });
  }

  changeTab(tab: string): void {
    this.activeTab.set(tab);
  }

  restaurerElement(type: string, id: number): void {
    if (confirm('Êtes-vous sûr de vouloir restaurer cet élément ?')) {
      this.isLoading.set(true);
      this.http.post('/corbeille/restaurer', { type, id }).subscribe({
        next: () => {
          this.loadDeletedItems();
        },
        error: (err) => {
          console.error('Erreur lors de la restauration:', err);
          alert('Une erreur est survenue lors de la restauration de l\'élément.');
          this.isLoading.set(false);
        }
      });
    }
  }

  supprimerDefinitivement(type: string, id: number): void {
    if (confirm('ATTENTION: Cette action est irréversible. Êtes-vous sûr de vouloir supprimer définitivement cet élément de la base de données ?')) {
      this.isLoading.set(true);
      this.http.post('/corbeille/supprimer-definitivement', { type, id }).subscribe({
        next: () => {
          this.loadDeletedItems();
        },
        error: (err) => {
          console.error('Erreur lors de la suppression définitive:', err);
          alert('Une erreur est survenue lors de la suppression définitive.');
          this.isLoading.set(false);
        }
      });
    }
  }
}
