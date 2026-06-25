import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Matiere } from '../../../core/models/matiere.model';
import { Classe } from '../../../core/models/classe.model';
import { AuthService } from '../../../core/services/auth.service';

interface ClasseAffectation {
  classe_id: number;
  nom_classe: string;
  coefficient: number;
}

@Component({
  selector: 'app-matieres',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './matieres.component.html',
  styleUrls: ['./matieres.component.css']
})
export class MatieresComponent implements OnInit {
  private http = inject(HttpClient);
  private fb   = inject(FormBuilder);
  protected authService = inject(AuthService);

  matieres         = signal<Matiere[]>([]);
  classes          = signal<Classe[]>([]);
  isLoading        = signal(false);
  showModal        = signal(false);
  showClasseModal  = signal(false);
  isEditing        = signal(false);
  selectedMatiereId = signal<number | null>(null);
  selectedMatiereLibelle = signal<string>('');
  affectations     = signal<ClasseAffectation[]>([]);
  isLoadingAffect  = signal(false);

  matiereForm:  FormGroup;
  affectForm:   FormGroup;
  searchQuery   = signal('');
  errorMessage  = signal<string | null>(null);
  successMsg    = signal<string | null>(null);

  isAdmin(): boolean {
    const user = this.authService.currentUser();
    return user ? (user.role === 'SuperAdmin' || user.role === 'Administrateur') : false;
  }

  constructor() {
    this.matiereForm = this.fb.group({
      code:        ['', [Validators.required, Validators.maxLength(50)]],
      libelle:     ['', [Validators.required, Validators.maxLength(255)]],
      coefficient: [1,  [Validators.required, Validators.min(0.5)]]
    });

    this.affectForm = this.fb.group({
      classe_id:   ['', [Validators.required]],
      coefficient: [1,  [Validators.required, Validators.min(0.5)]]
    });
  }

  ngOnInit(): void {
    this.loadMatieres();
    this.loadClasses();
  }

  loadMatieres(): void {
    this.isLoading.set(true);
    let url = '/matieres';
    if (this.searchQuery()) url += `?recherche=${this.searchQuery()}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.matieres.set(res.data || []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadClasses(): void {
    this.http.get<any>('/classes?tous=1').subscribe({
      next: (res) => this.classes.set(res.data || [])
    });
  }

  onSearch(event: any): void {
    this.searchQuery.set(event.target.value);
    this.loadMatieres();
  }

  // ── CRUD Matières ────────────────────────────────────
  openCreateModal(): void {
    this.isEditing.set(false);
    this.selectedMatiereId.set(null);
    this.matiereForm.reset({ coefficient: 1 });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  openEditModal(matiere: Matiere): void {
    this.isEditing.set(true);
    this.selectedMatiereId.set(matiere.id);
    this.matiereForm.patchValue({ code: matiere.code, libelle: matiere.libelle, coefficient: matiere.coefficient });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  onSubmit(): void {
    if (this.matiereForm.invalid) return;
    const payload = this.matiereForm.value;
    const req$ = this.isEditing()
      ? this.http.put<any>(`/matieres/${this.selectedMatiereId()}`, payload)
      : this.http.post<any>('/matieres', payload);

    req$.subscribe({
      next: () => { this.loadMatieres(); this.closeModal(); },
      error: (err) => this.errorMessage.set(err.error?.message ?? "Erreur lors de l'enregistrement.")
    });
  }

  deleteMatiere(id: number): void {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette matière ?')) return;
    this.http.delete(`/matieres/${id}`).subscribe({
      next: () => this.loadMatieres(),
      error: () => alert('Impossible de supprimer : la matière est peut-être liée à des notes.')
    });
  }

  // ── Affectation aux Classes (Coefficients) ───────────
  openClasseModal(matiere: Matiere): void {
    this.selectedMatiereId.set(matiere.id);
    this.selectedMatiereLibelle.set(matiere.libelle);
    this.affectForm.reset({ coefficient: 1 });
    this.successMsg.set(null);
    this.errorMessage.set(null);
    this.showClasseModal.set(true);
    this.loadAffectations(matiere.id);
  }

  closeClasseModal(): void { this.showClasseModal.set(false); }

  loadAffectations(matiereId: number): void {
    this.isLoadingAffect.set(true);
    this.http.get<any>(`/matieres/${matiereId}/classes`).subscribe({
      next: (res) => { this.affectations.set(res.data || []); this.isLoadingAffect.set(false); },
      error: () => this.isLoadingAffect.set(false)
    });
  }

  submitAffectation(): void {
    if (this.affectForm.invalid) return;
    const matiereId = this.selectedMatiereId();
    if (!matiereId) return;

    this.http.post<any>(`/matieres/${matiereId}/classes`, this.affectForm.value).subscribe({
      next: (res) => {
        this.successMsg.set(res.message);
        this.affectForm.reset({ coefficient: 1 });
        this.loadAffectations(matiereId);
      },
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Erreur lors de l\'affectation.')
    });
  }

  detacherClasse(classeId: number): void {
    const matiereId = this.selectedMatiereId();
    if (!matiereId) return;
    if (!confirm('Retirer cette matière de la classe ?')) return;

    this.http.delete<any>(`/matieres/${matiereId}/classes/${classeId}`).subscribe({
      next: () => this.loadAffectations(matiereId),
      error: () => alert('Erreur lors du détachement.')
    });
  }

  getNomClasse(classeId: number): string {
    const found = this.classes().find(c => c.id === classeId);
    return found ? found.nom_classe : `Classe #${classeId}`;
  }
}
