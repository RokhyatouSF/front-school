import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Enseignant } from '../../../core/models/enseignant.model';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-enseignants',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './enseignants.component.html',
  styleUrls: ['./enseignants.component.css']
})
export class EnseignantsComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  protected authService = inject(AuthService);

  enseignants = signal<Enseignant[]>([]);
  isLoading = signal(false);
  showModal = signal(false);
  isEditing = signal(false);
  selectedEnseignantId = signal<number | null>(null);

  enseignantForm: FormGroup;
  searchQuery = signal('');
  selectedFile: File | null = null;
  errorMessage = signal<string | null>(null);

  isAdmin(): boolean {
    const user = this.authService.currentUser();
    return user ? (user.role === 'SuperAdmin' || user.role === 'Administrateur') : false;
  }

  constructor() {
    this.enseignantForm = this.fb.group({
      matricule: ['', [Validators.required]],
      prenom_ens: ['', [Validators.required]],
      nom_ens: ['', [Validators.required]],
      phone_ens: [''],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      image: [null]
    });
  }

  ngOnInit(): void {
    this.loadEnseignants();
  }

  loadEnseignants(): void {
    this.isLoading.set(true);
    let url = '/enseignants';
    if (this.searchQuery()) {
      url += `?recherche=${this.searchQuery()}`;
    }
    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.enseignants.set(res.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement enseignants:', err);
        this.isLoading.set(false);
      }
    });
  }

  onSearch(event: any): void {
    this.searchQuery.set(event.target.value);
    this.loadEnseignants();
  }

  onFileChange(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];
    }
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.selectedEnseignantId.set(null);
    this.selectedFile = null;
    this.enseignantForm.reset();
    this.enseignantForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.enseignantForm.get('password')?.updateValueAndValidity();
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  openEditModal(enseignant: Enseignant): void {
    this.isEditing.set(true);
    this.selectedEnseignantId.set(enseignant.id);
    this.selectedFile = null;
    this.enseignantForm.get('password')?.clearValidators();
    this.enseignantForm.get('password')?.updateValueAndValidity();
    this.enseignantForm.patchValue({
      matricule: enseignant.matricule,
      prenom_ens: enseignant.prenom_ens,
      nom_ens: enseignant.nom_ens,
      phone_ens: enseignant.phone_ens || '',
      email: enseignant.email,
      password: ''
    });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onSubmit(): void {
    if (this.enseignantForm.invalid) return;

    const formData = new FormData();
    formData.append('matricule', this.enseignantForm.get('matricule')?.value);
    formData.append('prenom_ens', this.enseignantForm.get('prenom_ens')?.value);
    formData.append('nom_ens', this.enseignantForm.get('nom_ens')?.value);
    formData.append('phone_ens', this.enseignantForm.get('phone_ens')?.value || '');
    formData.append('email', this.enseignantForm.get('email')?.value);
    
    if (!this.isEditing()) {
      formData.append('password', this.enseignantForm.get('password')?.value);
    }
    
    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    let request$;
    if (this.isEditing()) {
      formData.append('_method', 'PUT');
      request$ = this.http.post<any>(`/enseignants/${this.selectedEnseignantId()}`, formData);
    } else {
      request$ = this.http.post<any>('/enseignants', formData);
    }

    request$.subscribe({
      next: () => {
        this.loadEnseignants();
        this.closeModal();
      },
      error: (err) => {
        if (err.error && err.error.message) {
          this.errorMessage.set(err.error.message);
        } else {
          this.errorMessage.set("Une erreur s'est produite lors de l'enregistrement.");
        }
      }
    });
  }

  deleteEnseignant(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet enseignant ?')) {
      this.http.delete(`/enseignants/${id}`).subscribe({
        next: () => {
          this.loadEnseignants();
        },
        error: (err) => {
          alert("Impossible de supprimer l'enseignant.");
        }
      });
    }
  }

  toggleActive(enseignant: Enseignant): void {
    if (!enseignant.user_id) {
      alert("Cet enseignant n'a pas de compte utilisateur associé.");
      return;
    }

    const action = enseignant.user?.is_active ? 'désactiver' : 'activer';
    if (confirm(`Êtes-vous sûr de vouloir ${action} le compte de cet enseignant ?`)) {
      this.http.patch(`/users/${enseignant.user_id}/toggle-actif`, {}).subscribe({
        next: () => {
          this.loadEnseignants();
        },
        error: (err) => {
          alert("Impossible de modifier le statut du compte.");
        }
      });
    }
  }

  getAvatarUrl(enseignant: Enseignant): string {
    if (enseignant.image) {
      return `http://localhost:8000/storage/${enseignant.image}`;
    }
    return 'assets/placeholder-avatar.png'; // Handled via css if missing
  }

  exportCsv(): void {
    this.http.get('/export/enseignants', { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `enseignants_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('Erreur lors de l\'export CSV.')
    });
  }
}
