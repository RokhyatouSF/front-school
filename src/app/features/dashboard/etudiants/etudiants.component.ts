import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Etudiant } from '../../../core/models/etudiant.model';
import { Classe } from '../../../core/models/classe.model';
import { Semestre } from '../../../core/models/semestre.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-etudiants',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './etudiants.component.html',
  styleUrls: ['./etudiants.component.css']
})
export class EtudiantsComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  protected authService = inject(AuthService);

  etudiants = signal<Etudiant[]>([]);
  classes = signal<Classe[]>([]);
  semestres = signal<Semestre[]>([]);
  isLoading = signal(false);
  
  showModal = signal(false);
  isEditing = signal(false);
  selectedEtudiantId = signal<number | null>(null);
  etudiantForm: FormGroup;
  selectedFile: File | null = null;
  errorMessage = signal<string | null>(null);

  showBulletinModal = signal(false);
  activeBulletin = signal<any>(null);
  selectedSemestreId = signal<number | null>(null);
  isLoadingBulletin = signal(false);

  searchQuery = signal('');
  filterClasseId = signal<string>('');

  constructor() {
    this.etudiantForm = this.fb.group({
      numCard: ['', [Validators.required]],
      prenom_etd: ['', [Validators.required]],
      nom_etd: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      classe_id: [''],
      adresse_etd: [''],
      date_naiss: [''],
      lieu_naiss: [''],
      phone_etd: [''],
      image: [null]
    });
  }

  isAdmin(): boolean {
    const user = this.authService.currentUser();
    return user ? (user.role === 'SuperAdmin' || user.role === 'Administrateur') : false;
  }

  ngOnInit(): void {
    this.loadEtudiants();
    this.loadClasses();
    this.loadSemestres();
  }

  loadClasses(): void {
    this.http.get<any>('/classes?tous=1').subscribe({
      next: (res) => this.classes.set(res.data || [])
    });
  }

  loadSemestres(): void {
    this.http.get<any>('/semestres?tous=1').subscribe({
      next: (res) => {
        const list = res.data || [];
        this.semestres.set(list);
        if (list.length > 0) {
          this.selectedSemestreId.set(list[0].id);
        }
      }
    });
  }

  loadEtudiants(): void {
    this.isLoading.set(true);
    let params: string[] = [];
    if (this.searchQuery()) {
      params.push(`search=${this.searchQuery()}`);
    }
    if (this.filterClasseId()) {
      params.push(`classe_id=${this.filterClasseId()}`);
    }

    let url = '/etudiants';
    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.etudiants.set(res.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement étudiants:', err);
        this.isLoading.set(false);
      }
    });
  }

  onSearch(event: any): void {
    this.searchQuery.set(event.target.value);
    this.loadEtudiants();
  }

  onFilterClass(event: any): void {
    this.filterClasseId.set(event.target.value);
    this.loadEtudiants();
  }

  onFileChange(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];
    }
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.selectedEtudiantId.set(null);
    this.selectedFile = null;
    this.etudiantForm.reset({
      classe_id: ''
    });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  openEditModal(etd: Etudiant): void {
    this.isEditing.set(true);
    this.selectedEtudiantId.set(etd.id);
    this.selectedFile = null;
    this.etudiantForm.patchValue({
      numCard: etd.numCard,
      prenom_etd: etd.prenom_etd,
      nom_etd: etd.nom_etd,
      email: etd.email,
      classe_id: etd.classe_id,
      adresse_etd: etd.adresse_etd || '',
      date_naiss: etd.date_naiss ? etd.date_naiss.substring(0, 10) : '',
      lieu_naiss: etd.lieu_naiss || '',
      phone_etd: etd.phone_etd || ''
    });
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onSubmit(): void {
    if (this.etudiantForm.invalid) return;

    const formData = new FormData();
    formData.append('numCard', this.etudiantForm.get('numCard')?.value);
    formData.append('prenom_etd', this.etudiantForm.get('prenom_etd')?.value);
    formData.append('nom_etd', this.etudiantForm.get('nom_etd')?.value);
    formData.append('email', this.etudiantForm.get('email')?.value);
    formData.append('classe_id', this.etudiantForm.get('classe_id')?.value);
    formData.append('adresse_etd', this.etudiantForm.get('adresse_etd')?.value || '');
    formData.append('date_naiss', this.etudiantForm.get('date_naiss')?.value || '');
    formData.append('lieu_naiss', this.etudiantForm.get('lieu_naiss')?.value || '');
    formData.append('phone_etd', this.etudiantForm.get('phone_etd')?.value || '');

    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    let request$;
    if (this.isEditing()) {
      formData.append('_method', 'PUT');
      request$ = this.http.post<any>(`/etudiants/${this.selectedEtudiantId()}`, formData);
    } else {
      request$ = this.http.post<any>('/etudiants', formData);
    }

    request$.subscribe({
      next: () => {
        this.loadEtudiants();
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

  deleteEtudiant(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet étudiant ?')) {
      this.http.delete(`/etudiants/${id}`).subscribe({
        next: () => {
          this.loadEtudiants();
        },
        error: (err) => {
          alert("Impossible de supprimer l'étudiant.");
        }
      });
    }
  }

  viewBulletin(etd: Etudiant): void {
    this.selectedEtudiantId.set(etd.id);
    this.activeBulletin.set(null);
    this.showBulletinModal.set(true);
    this.loadActiveStudentBulletin(etd.classe_id);
  }

  loadActiveStudentBulletin(classeId: number): void {
    if (!this.selectedEtudiantId() || !this.selectedSemestreId()) return;

    this.isLoadingBulletin.set(true);
    this.http.get<any>(`/etudiants/${this.selectedEtudiantId()}/bulletin?classe_id=${classeId}&semestre_id=${this.selectedSemestreId()}`).subscribe({
      next: (res) => {
        this.activeBulletin.set(res);
        this.isLoadingBulletin.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement bulletin:', err);
        this.isLoadingBulletin.set(false);
      }
    });
  }

  onSemestreChange(event: any, classeId: number): void {
    this.selectedSemestreId.set(parseInt(event.target.value, 10));
    this.loadActiveStudentBulletin(classeId);
  }

  closeBulletinModal(): void {
    this.showBulletinModal.set(false);
  }

  getAvatarUrl(etd: Etudiant): string {
    if (etd.image) {
      return `http://localhost:8000/storage/${etd.image}`;
    }
    return 'assets/placeholder-avatar.png';
  }

  exportCsv(): void {
    this.http.get('/export/etudiants', { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `etudiants_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('Erreur lors de l\'export CSV.')
    });
  }
}
