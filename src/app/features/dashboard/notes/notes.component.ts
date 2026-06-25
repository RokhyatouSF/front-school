import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Classe } from '../../../core/models/classe.model';
import { Matiere } from '../../../core/models/matiere.model';
import { Semestre } from '../../../core/models/semestre.model';
import { Etudiant } from '../../../core/models/etudiant.model';
import { AnneeScolaire } from '../../../core/models/anneescolaire.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './notes.component.html',
  styleUrls: ['./notes.component.css']
})
export class NotesComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  protected authService = inject(AuthService);

  classes = signal<Classe[]>([]);
  matieres = signal<Matiere[]>([]);
  semestres = signal<Semestre[]>([]);
  studentsInClass = signal<Etudiant[]>([]);
  
  selectedClasseId = signal<number | null>(null);
  selectedMatiereId = signal<number | null>(null);
  selectedSemestreId = signal<number | null>(null);

  bulkForm: FormGroup;
  
  isLoadingStudents = signal(false);
  isSaving = signal(false);
  messageSuccess = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  activeAnneeLabel = signal<string | null>(null);
  annees = signal<AnneeScolaire[]>([]);
  selectedAnneeScolaireId = signal<number | null>(null);

  // Student specific signals
  myNotes = signal<any[]>([]);
  isLoadingMyNotes = signal(false);

  constructor() {
    this.bulkForm = this.fb.group({
      annee_scolaire_id: ['', [Validators.required]],
      classe_id: ['', [Validators.required]],
      matiere_id: ['', [Validators.required]],
      semestre_id: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    if (this.isStudent()) {
      this.loadMyNotes();
    } else {
      this.loadClasses();
      this.loadMatieres();
      this.loadSemestres();
      this.loadAcademicYears();
      this.loadActiveYear();
    }
  }

  isStudent(): boolean {
    return this.authService.currentUser()?.role === 'Etudiant';
  }

  loadMyNotes(): void {
    this.isLoadingMyNotes.set(true);
    this.http.get<any>('/notes').subscribe({
      next: (res) => {
        this.myNotes.set(res.data || []);
        this.isLoadingMyNotes.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement de mes notes:', err);
        this.isLoadingMyNotes.set(false);
      }
    });
  }

  loadAcademicYears(): void {
    this.http.get<any>('/annees_scolaires').subscribe({
      next: (res) => this.annees.set(res.data || [])
    });
  }

  loadActiveYear(): void {
    this.http.get<any>('/ecole/profil').subscribe({
      next: (res) => {
        const ecole = res.data || res;
        if (ecole.annee_active) {
          this.activeAnneeLabel.set(`${ecole.annee_active.annee_debut} - ${ecole.annee_active.annee_fin}`);
          this.bulkForm.patchValue({ annee_scolaire_id: ecole.annee_active_id }, { emitEvent: true });
          this.selectedAnneeScolaireId.set(ecole.annee_active_id);
        } else {
          this.activeAnneeLabel.set('Aucune active');
        }
      },
      error: () => this.activeAnneeLabel.set('Aucune active')
    });
  }

  loadClasses(): void {
    this.http.get<any>('/classes?tous=1').subscribe({
      next: (res) => this.classes.set(res.data || [])
    });
  }

  loadMatieres(classeId?: number | null): void {
    let url = '/matieres?tous=1';
    if (classeId) {
      url += `&classe_id=${classeId}`;
    }
    this.http.get<any>(url).subscribe({
      next: (res) => this.matieres.set(res.data || [])
    });
  }

  loadSemestres(): void {
    this.http.get<any>('/semestres?tous=1').subscribe({
      next: (res) => this.semestres.set(res.data || [])
    });
  }

  onSelectionChange(): void {
    const val = this.bulkForm.value;
    this.selectedAnneeScolaireId.set(val.annee_scolaire_id ? parseInt(val.annee_scolaire_id, 10) : null);

    if (val.classe_id) {
      const classId = parseInt(val.classe_id, 10);
      this.selectedClasseId.set(classId);
      // Reload matières filtered by this class (with class-specific coefficients)
      this.loadMatieres(classId);
      this.loadStudents(val.classe_id);
    } else {
      this.selectedClasseId.set(null);
      this.studentsInClass.set([]);
      this.loadMatieres(); // reload all
    }

    this.selectedMatiereId.set(val.matiere_id ? parseInt(val.matiere_id, 10) : null);
    this.selectedSemestreId.set(val.semestre_id ? parseInt(val.semestre_id, 10) : null);
  }

  loadStudents(classeId: number): void {
    this.isLoadingStudents.set(true);
    const anneeId = this.selectedAnneeScolaireId();
    let url = `/etudiants?classe_id=${classeId}`;
    if (anneeId) {
      url += `&annee_scolaire_id=${anneeId}`;
    }
    this.http.get<any>(url).subscribe({
      next: (res) => {
        const list = res.data || [];
        this.studentsInClass.set(list.map((std: any) => {
          std.grade = ''; 
          std.originalGrade = '';
          return std;
        }));
        this.loadExistingGrades();
        this.isLoadingStudents.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement étudiants:', err);
        this.isLoadingStudents.set(false);
      }
    });
  }

  loadExistingGrades(): void {
    const classId = this.selectedClasseId();
    const matiereId = this.selectedMatiereId();
    const semestreId = this.selectedSemestreId();
    const anneeScolaireId = this.selectedAnneeScolaireId();

    if (!classId || !matiereId || !semestreId) return;

    let url = `/notes?classe_id=${classId}&matiere_id=${matiereId}&semestre_id=${semestreId}`;
    if (anneeScolaireId) {
      url += `&annee_scolaire_id=${anneeScolaireId}`;
    }

    this.http.get<any>(url).subscribe({
      next: (res) => {
        const grades = res.data || [];
        const students = this.studentsInClass();
        
        students.forEach((std: any) => {
          const match = grades.find((g: any) => g.etudiant_id === std.id);
          std.grade = match ? match.note : '';
          std.originalGrade = match ? match.note : '';
        });
        
        this.studentsInClass.set([...students]);
      }
    });
  }

  onGradeInput(studentId: number, event: any): void {
    const val = event.target.value;
    const students = this.studentsInClass();
    const match = students.find(s => s.id === studentId);
    if (match) {
      (match as any).grade = val === '' ? '' : parseFloat(val);
    }
  }

  submitBulk(): void {
    const classId = this.selectedClasseId();
    const matiereId = this.selectedMatiereId();
    const semestreId = this.selectedSemestreId();
    const anneeScolaireId = this.selectedAnneeScolaireId();

    if (!classId || !matiereId || !semestreId) {
      this.errorMessage.set("Veuillez sélectionner la classe, la matière et le semestre.");
      return;
    }

    const payloadNotes: any[] = [];
    let hasInvalidGrade = false;

    this.studentsInClass().forEach((std: any) => {
      const original = std.originalGrade !== undefined && std.originalGrade !== null ? std.originalGrade : '';
      const current = std.grade !== undefined && std.grade !== null ? std.grade : '';

      if (current !== original) {
        if (current === '') {
          payloadNotes.push({
            etudiant_id: std.id,
            note: null
          });
        } else {
          const noteVal = parseFloat(current);
          if (isNaN(noteVal) || noteVal < 0 || noteVal > 20) {
            hasInvalidGrade = true;
          } else {
            payloadNotes.push({
              etudiant_id: std.id,
              note: noteVal
            });
          }
        }
      }
    });

    if (hasInvalidGrade) {
      this.errorMessage.set("Toutes les notes saisies doivent être comprises entre 0 et 20.");
      return;
    }

    if (payloadNotes.length === 0) {
      this.errorMessage.set("Aucun changement détecté à sauvegarder.");
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.messageSuccess.set(null);

    const payload: any = {
      classe_id: classId,
      matiere_id: matiereId,
      semestre_id: semestreId,
      notes: payloadNotes
    };

    if (anneeScolaireId) {
      payload.annee_scolaire_id = anneeScolaireId;
    }

    this.http.post<any>('/notes/bulk', payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.messageSuccess.set("Les notes ont été enregistrées avec succès !");
        this.loadExistingGrades();
      },
      error: (err) => {
        this.isSaving.set(false);
        if (err.error && err.error.message) {
          this.errorMessage.set(err.error.message);
        } else {
          this.errorMessage.set("Une erreur est survenue lors de l'enregistrement des notes.");
        }
      }
    });
  }

  clearStudentGrade(studentId: number): void {
    const students = this.studentsInClass();
    const match = students.find(s => s.id === studentId);
    if (match) {
      (match as any).grade = '';
      this.studentsInClass.set([...students]);
    }
  }

  exportNotesCsv(): void {
    const classId = this.selectedClasseId();
    const semestreId = this.selectedSemestreId();
    if (!classId || !semestreId) {
      alert("Veuillez sélectionner une classe et un semestre pour pouvoir exporter les notes.");
      return;
    }

    this.http.get(`/export/notes?classe_id=${classId}&semestre_id=${semestreId}`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `notes_classe_${classId}_semestre_${semestreId}_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('Erreur lors de l\'export des notes CSV.')
    });
  }
}
