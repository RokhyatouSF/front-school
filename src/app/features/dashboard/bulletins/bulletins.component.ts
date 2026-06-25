import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Classe } from '../../../core/models/classe.model';
import { Semestre } from '../../../core/models/semestre.model';
import { Etudiant } from '../../../core/models/etudiant.model';
import { Bulletin } from '../../../core/models/bulletin.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-bulletins',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './bulletins.component.html',
  styleUrls: ['./bulletins.component.css']
})
export class BulletinsComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  protected authService = inject(AuthService);

  bulletins = signal<Bulletin[]>([]);
  classes = signal<Classe[]>([]);
  semestres = signal<Semestre[]>([]);
  etudiants = signal<Etudiant[]>([]);

  isLoading = signal(false);
  showModal = signal(false);
  isSaving = signal(false);

  validationForm: FormGroup;
  
  filterClasseId = signal<string>('');
  filterSemestreId = signal<string>('');

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  isAdmin(): boolean {
    const user = this.authService.currentUser();
    return user ? (user.role === 'SuperAdmin' || user.role === 'Administrateur') : false;
  }

  constructor() {
    this.validationForm = this.fb.group({
      etudiant_id: ['', [Validators.required]],
      classe_id: ['', [Validators.required]],
      semestre_id: ['', [Validators.required]],
      commentaire_enseignant: ['']
    });
  }

  ngOnInit(): void {
    this.loadBulletins();
    this.loadClasses();
    this.loadSemestres();
  }

  loadBulletins(): void {
    this.isLoading.set(true);
    let params: string[] = [];
    if (this.filterClasseId()) {
      params.push(`classe_id=${this.filterClasseId()}`);
    }
    if (this.filterSemestreId()) {
      params.push(`semestre_id=${this.filterSemestreId()}`);
    }

    let url = '/bulletins';
    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.bulletins.set(res.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement bulletins:', err);
        this.isLoading.set(false);
      }
    });
  }

  loadClasses(): void {
    this.http.get<any>('/classes?tous=1').subscribe({
      next: (res) => this.classes.set(res.data || [])
    });
  }

  loadSemestres(): void {
    this.http.get<any>('/semestres?tous=1').subscribe({
      next: (res) => this.semestres.set(res.data || [])
    });
  }

  onFilterChange(): void {
    this.loadBulletins();
  }

  onClasseFilterChange(event: Event): void {
    const element = event.target as HTMLSelectElement;
    this.filterClasseId.set(element.value);
    this.onFilterChange();
  }

  onSemestreFilterChange(event: Event): void {
    const element = event.target as HTMLSelectElement;
    this.filterSemestreId.set(element.value);
    this.onFilterChange();
  }

  onValidationClassChange(): void {
    const classId = this.validationForm.get('classe_id')?.value;
    if (classId) {
      this.http.get<any>(`/etudiants?classe_id=${classId}`).subscribe({
        next: (res) => this.etudiants.set(res.data || [])
      });
    } else {
      this.etudiants.set([]);
    }
  }

  openValidationModal(): void {
    this.validationForm.reset({
      classe_id: this.classes().length > 0 ? this.classes()[0].id : '',
      semestre_id: this.semestres().length > 0 ? this.semestres()[0].id : ''
    });
    this.onValidationClassChange();
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onSubmit(): void {
    if (this.validationForm.invalid) return;

    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.http.post<any>('/bulletins/valider', this.validationForm.value).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('Bulletin validé, signé et généré avec succès !');
        this.loadBulletins();
        setTimeout(() => this.closeModal(), 1500);
      },
      error: (err) => {
        this.isSaving.set(false);
        if (err.error && err.error.message) {
          this.errorMessage.set(err.error.message);
        } else {
          this.errorMessage.set("Une erreur est survenue lors de la validation du bulletin.");
        }
      }
    });
  }

  downloadPdf(bulletin: Bulletin): void {
    // Use the dedicated download endpoint that streams or generates the PDF
    window.open(`/api/v1/bulletins/${bulletin.id}/download`, '_blank');
  }

  exportBulletinsCsv(): void {
    let params: string[] = [];
    if (this.filterClasseId()) {
      params.push(`classe_id=${this.filterClasseId()}`);
    }
    if (this.filterSemestreId()) {
      params.push(`semestre_id=${this.filterSemestreId()}`);
    }

    let url = '/export/bulletins';
    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `bulletins_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
      },
      error: () => alert('Erreur lors de l\'export des bulletins CSV.')
    });
  }
}
