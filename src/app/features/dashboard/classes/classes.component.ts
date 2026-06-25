import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Classe } from '../../../core/models/classe.model';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-classes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './classes.component.html',
  styleUrls: ['./classes.component.css']
})
export class ClassesComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  protected authService = inject(AuthService);

  classes = signal<Classe[]>([]);
  isLoading = signal(false);
  showModal = signal(false);
  isEditing = signal(false);
  selectedClassId = signal<number | null>(null);
  
  classForm: FormGroup;
  searchQuery = signal('');
  errorMessage = signal<string | null>(null);

  constructor() {
    this.classForm = this.fb.group({
      nom_classe: ['', [Validators.required, Validators.minLength(2)]]
    });
  }

  isAdmin(): boolean {
    const user = this.authService.currentUser();
    return user ? (user.role === 'SuperAdmin' || user.role === 'Administrateur') : false;
  }

  ngOnInit(): void {
    this.loadClasses();
  }

  loadClasses(): void {
    this.isLoading.set(true);
    let url = '/classes';
    if (this.searchQuery()) {
      url += `?recherche=${this.searchQuery()}`;
    }
    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.classes.set(res.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement classes:', err);
        this.isLoading.set(false);
      }
    });
  }

  onSearch(event: any): void {
    this.searchQuery.set(event.target.value);
    this.loadClasses();
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.selectedClassId.set(null);
    this.classForm.reset();
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  openEditModal(classe: Classe): void {
    this.isEditing.set(true);
    this.selectedClassId.set(classe.id);
    this.classForm.patchValue({
      nom_classe: classe.nom_classe
    });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onSubmit(): void {
    if (this.classForm.invalid) return;

    const payload = this.classForm.value;
    const request$ = this.isEditing()
      ? this.http.put<any>(`/classes/${this.selectedClassId()}`, payload)
      : this.http.post<any>('/classes', payload);

    request$.subscribe({
      next: () => {
        this.loadClasses();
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

  deleteClass(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette classe ?')) {
      this.http.delete(`/classes/${id}`).subscribe({
        next: () => {
          this.loadClasses();
        },
        error: (err) => {
          alert('Impossible de supprimer la classe. Vérifiez si elle contient des étudiants.');
        }
      });
    }
  }
}
