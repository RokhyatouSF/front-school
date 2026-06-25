import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Inscription } from '../../../core/models/inscription.model';
import { Etudiant } from '../../../core/models/etudiant.model';
import { Classe } from '../../../core/models/classe.model';
import { AnneeScolaire } from '../../../core/models/anneescolaire.model';

@Component({
  selector: 'app-inscriptions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './inscriptions.component.html',
  styleUrls: ['./inscriptions.component.css']
})
export class InscriptionsComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);

  inscriptions = signal<Inscription[]>([]);
  etudiants = signal<Etudiant[]>([]);
  classes = signal<Classe[]>([]);
  anneesScolaires = signal<AnneeScolaire[]>([]);
  
  isLoading = signal(false);
  showModal = signal(false);
  isEditing = signal(false);
  selectedInscriptionId = signal<number | null>(null);

  inscriptionForm: FormGroup;
  searchQuery = signal('');
  errorMessage = signal<string | null>(null);

  constructor() {
    this.inscriptionForm = this.fb.group({
      etudiant_id: ['', [Validators.required]],
      classe_id: ['', [Validators.required]],
      annee_scolaire_id: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadInscriptions();
    this.loadEtudiants();
    this.loadClasses();
    this.loadAnneesScolaires();
  }

  loadInscriptions(): void {
    this.isLoading.set(true);
    let url = '/inscriptions';
    if (this.searchQuery()) {
      url += `?search=${this.searchQuery()}`;
    }
    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.inscriptions.set(res.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement inscriptions:', err);
        this.isLoading.set(false);
      }
    });
  }

  loadEtudiants(): void {
    this.http.get<any>('/etudiants?tous=1').subscribe({
      next: (res) => this.etudiants.set(res.data || [])
    });
  }

  loadClasses(): void {
    this.http.get<any>('/classes?tous=1').subscribe({
      next: (res) => this.classes.set(res.data || [])
    });
  }

  loadAnneesScolaires(): void {
    this.http.get<any>('/annees_scolaires?tous=1').subscribe({
      next: (res) => this.anneesScolaires.set(res.data || [])
    });
  }

  onSearch(event: any): void {
    this.searchQuery.set(event.target.value);
    this.loadInscriptions();
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.selectedInscriptionId.set(null);
    this.inscriptionForm.reset({
      etudiant_id: this.etudiants().length > 0 ? this.etudiants()[0].id : '',
      classe_id: this.classes().length > 0 ? this.classes()[0].id : '',
      annee_scolaire_id: this.anneesScolaires().length > 0 ? this.anneesScolaires()[0].id : ''
    });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  openEditModal(ins: Inscription): void {
    this.isEditing.set(true);
    this.selectedInscriptionId.set(ins.id);
    this.inscriptionForm.patchValue({
      etudiant_id: ins.etudiant_id,
      classe_id: ins.classe_id,
      annee_scolaire_id: ins.annee_scolaire_id
    });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onSubmit(): void {
    if (this.inscriptionForm.invalid) return;

    const payload = this.inscriptionForm.value;
    const request$ = this.isEditing()
      ? this.http.put<any>(`/inscriptions/${this.selectedInscriptionId()}`, payload)
      : this.http.post<any>('/inscriptions', payload);

    request$.subscribe({
      next: () => {
        this.loadInscriptions();
        this.closeModal();
      },
      error: (err) => {
        if (err.error && err.error.message) {
          this.errorMessage.set(err.error.message);
        } else {
          this.errorMessage.set("Une erreur s'est produite lors de l'inscription.");
        }
      }
    });
  }

  deleteInscription(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir annuler cette inscription ?')) {
      this.http.delete(`/inscriptions/${id}`).subscribe({
        next: () => {
          this.loadInscriptions();
        },
        error: (err) => {
          alert("Impossible d'annuler l'inscription.");
        }
      });
    }
  }
}
