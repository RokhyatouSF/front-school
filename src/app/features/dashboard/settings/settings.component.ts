import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { User } from '../../../core/models/user.model';
import { AnneeScolaire } from '../../../core/models/anneescolaire.model';
import { Semestre } from '../../../core/models/semestre.model';

function passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
  const pass = group.get('new_password')?.value;
  const confirm = group.get('new_password_confirmation')?.value;
  return pass === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);

  activeTab = signal<'profil' | 'academic' | 'users' | 'security'>('profil');

  // --- Profile ---
  schoolForm: FormGroup;
  isLoadingProfile = signal(false);
  profileSuccess = signal<string | null>(null);
  profileError = signal<string | null>(null);
  selectedLogoFile: File | null = null;
  selectedModeleFile: File | null = null;
  logoUrl = signal<string | null>(null);
  modeleUrl = signal<string | null>(null);

  // --- Academic ---
  annees = signal<AnneeScolaire[]>([]);
  semestres = signal<Semestre[]>([]);
  activeAnneeId = signal<number | null>(null);
  isLoadingAcademic = signal(false);

  showAnneeForm = signal(false);
  showSemestreForm = signal(false);
  anneeForm: FormGroup;
  semestreForm: FormGroup;

  // Édition années
  editingAnneeId = signal<number | null>(null);
  editAnneeForm: FormGroup;

  // Édition semestres
  editingSemestreId = signal<number | null>(null);
  editSemestreForm: FormGroup;

  // --- Users ---
  usersList = signal<User[]>([]);
  isLoadingUsers = signal(false);
  showUserModal = signal(false);
  userForm: FormGroup;
  userErrorMessage = signal<string | null>(null);

  // Changer rôle
  showRoleModal = signal(false);
  selectedUser = signal<User | null>(null);
  roleForm: FormGroup;
  roleError = signal<string | null>(null);
  isUpdatingRole = signal(false);

  // Reset MDP utilisateur
  isResettingPassword = signal<number | null>(null);

  // --- Security (changement MDP connecté) ---
  securityForm: FormGroup;
  isLoadingSecurity = signal(false);
  securitySuccess = signal<string | null>(null);
  securityError = signal<string | null>(null);

  constructor() {
    this.schoolForm = this.fb.group({
      nom: ['', [Validators.required]],
      email_contact: ['', [Validators.email]],
      telephone: [''],
      adresse: [''],
      instructions_ia_bulletin: ['']
    });

    this.anneeForm = this.fb.group({
      annee_debut: ['', [Validators.required, Validators.min(2020)]],
      annee_fin: ['', [Validators.required, Validators.min(2020)]]
    });

    this.anneeForm.get('annee_debut')?.valueChanges.subscribe(val => {
      if (val) {
        this.anneeForm.patchValue({ annee_fin: val + 1 }, { emitEvent: false });
      }
    });

    this.semestreForm = this.fb.group({
      nom_semestre: ['', [Validators.required]]
    });

    this.editAnneeForm = this.fb.group({
      annee_debut: ['', [Validators.required, Validators.min(2020)]],
      annee_fin: ['', [Validators.required, Validators.min(2020)]]
    });

    this.editAnneeForm.get('annee_debut')?.valueChanges.subscribe(val => {
      if (val) {
        this.editAnneeForm.patchValue({ annee_fin: val + 1 }, { emitEvent: false });
      }
    });

    this.editSemestreForm = this.fb.group({
      nom_semestre: ['', [Validators.required]]
    });

    this.userForm = this.fb.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      password_confirmation: ['', [Validators.required]],
      role: ['Utilisateur', [Validators.required]]
    }, {
      validators: (group: FormGroup) => {
        const pass = group.get('password')?.value;
        const confirm = group.get('password_confirmation')?.value;
        return pass === confirm ? null : { mismatch: true };
      }
    });

    this.roleForm = this.fb.group({
      role: ['', [Validators.required]]
    });

    this.securityForm = this.fb.group({
      current_password: ['', [Validators.required]],
      new_password: ['', [Validators.required, Validators.minLength(8)]],
      new_password_confirmation: ['', [Validators.required]]
    }, { validators: passwordMatchValidator });
  }

  ngOnInit(): void {
    this.loadProfile();
    this.loadAcademicData();
    this.loadUsers();
  }

  // ===================== PROFILE =====================
  loadProfile(): void {
    this.isLoadingProfile.set(true);
    this.http.get<any>('/ecole/profil').subscribe({
      next: (res) => {
        const ecole = res.data || res;
        this.schoolForm.patchValue({
          nom: ecole.nom || '',
          email_contact: ecole.email_contact || '',
          telephone: ecole.telephone || '',
          adresse: ecole.adresse || '',
          instructions_ia_bulletin: ecole.instructions_ia_bulletin || ''
        });
        this.logoUrl.set(ecole.logo_url || null);
        this.modeleUrl.set(ecole.modele_bulletin_url || null);
        this.activeAnneeId.set(ecole.annee_active_id || null);
        this.isLoadingProfile.set(false);
      },
      error: () => this.isLoadingProfile.set(false)
    });
  }

  onLogoFileChange(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.selectedLogoFile = event.target.files[0];
    }
  }

  onModeleFileChange(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.selectedModeleFile = event.target.files[0];
    }
  }

  saveProfile(): void {
    if (this.schoolForm.invalid) return;
    this.isLoadingProfile.set(true);
    this.profileSuccess.set(null);
    this.profileError.set(null);

    const formData = new FormData();
    formData.append('nom', this.schoolForm.get('nom')?.value || '');
    formData.append('email_contact', this.schoolForm.get('email_contact')?.value || '');
    formData.append('telephone', this.schoolForm.get('telephone')?.value || '');
    formData.append('adresse', this.schoolForm.get('adresse')?.value || '');
    formData.append('instructions_ia_bulletin', this.schoolForm.get('instructions_ia_bulletin')?.value || '');

    if (this.selectedLogoFile) {
      formData.append('logo', this.selectedLogoFile);
    }
    if (this.selectedModeleFile) {
      formData.append('modele_bulletin', this.selectedModeleFile);
    }

    this.http.post<any>('/ecole/profil', formData).subscribe({
      next: () => {
        this.profileSuccess.set('Le profil de l\'établissement a été mis à jour avec succès.');
        this.isLoadingProfile.set(false);
        this.selectedLogoFile = null;
        this.selectedModeleFile = null;
        this.loadProfile();
      },
      error: (err) => {
        this.profileError.set(err.error?.message || 'Erreur lors de la mise à jour.');
        this.isLoadingProfile.set(false);
      }
    });
  }

  // ===================== ACADEMIC =====================
  loadAcademicData(): void {
    this.isLoadingAcademic.set(true);
    const years$ = this.http.get<any>('/annees_scolaires');
    const semestres$ = this.http.get<any>('/semestres');

    years$.subscribe({
      next: (res) => this.annees.set(res.data || [])
    });

    semestres$.subscribe({
      next: (res) => {
        this.semestres.set(res.data || []);
        this.isLoadingAcademic.set(false);
      },
      error: () => this.isLoadingAcademic.set(false)
    });
  }

  createAnnee(): void {
    if (this.anneeForm.invalid) return;
    this.http.post('/annees_scolaires', this.anneeForm.value).subscribe({
      next: () => {
        this.loadAcademicData();
        this.loadProfile();
        this.showAnneeForm.set(false);
        this.anneeForm.reset();
      }
    });
  }

  definirAnneeActive(id: number): void {
    this.http.post<any>('/ecole/profil', { annee_active_id: id }).subscribe({
      next: (res) => {
        const ecole = res.data || res;
        this.activeAnneeId.set(ecole.annee_active_id || null);
        this.loadProfile();
      },
      error: (err) => {
        alert(err.error?.message || "Erreur lors de l'activation de l'année scolaire.");
      }
    });
  }

  startEditAnnee(a: AnneeScolaire): void {
    this.editingAnneeId.set(a.id);
    this.editAnneeForm.patchValue({ annee_debut: a.annee_debut, annee_fin: a.annee_fin });
  }

  cancelEditAnnee(): void {
    this.editingAnneeId.set(null);
  }

  updateAnnee(id: number): void {
    if (this.editAnneeForm.invalid) return;
    this.http.put(`/annees_scolaires/${id}`, this.editAnneeForm.value).subscribe({
      next: () => {
        this.editingAnneeId.set(null);
        this.loadAcademicData();
      }
    });
  }

  deleteAnnee(id: number): void {
    if (confirm('Supprimer cette année scolaire ?')) {
      this.http.delete(`/annees_scolaires/${id}`).subscribe({
        next: () => this.loadAcademicData()
      });
    }
  }

  createSemestre(): void {
    if (this.semestreForm.invalid) return;
    this.http.post('/semestres', this.semestreForm.value).subscribe({
      next: () => {
        this.loadAcademicData();
        this.showSemestreForm.set(false);
        this.semestreForm.reset();
      }
    });
  }

  startEditSemestre(s: Semestre): void {
    this.editingSemestreId.set(s.id);
    this.editSemestreForm.patchValue({ nom_semestre: s.nom_semestre });
  }

  cancelEditSemestre(): void {
    this.editingSemestreId.set(null);
  }

  updateSemestre(id: number): void {
    if (this.editSemestreForm.invalid) return;
    this.http.put(`/semestres/${id}`, this.editSemestreForm.value).subscribe({
      next: () => {
        this.editingSemestreId.set(null);
        this.loadAcademicData();
      }
    });
  }

  deleteSemestre(id: number): void {
    if (confirm('Supprimer ce semestre ?')) {
      this.http.delete(`/semestres/${id}`).subscribe({
        next: () => this.loadAcademicData()
      });
    }
  }

  // ===================== USERS =====================
  loadUsers(): void {
    this.isLoadingUsers.set(true);
    this.http.get<any>('/users').subscribe({
      next: (res) => {
        this.usersList.set(res.data || []);
        this.isLoadingUsers.set(false);
      },
      error: () => this.isLoadingUsers.set(false)
    });
  }

  toggleUserStatus(user: User): void {
    this.http.patch(`/users/${user.id}/toggle-actif`, {}).subscribe({
      next: () => this.loadUsers(),
      error: (err) => alert(err.error?.message || "Erreur d'action.")
    });
  }

  openUserModal(): void {
    this.userForm.reset({ role: 'Utilisateur' });
    this.userErrorMessage.set(null);
    this.showUserModal.set(true);
  }

  closeUserModal(): void {
    this.showUserModal.set(false);
  }

  createUser(): void {
    if (this.userForm.invalid) return;
    this.userErrorMessage.set(null);

    this.http.post('/users', this.userForm.value).subscribe({
      next: () => {
        this.loadUsers();
        this.closeUserModal();
      },
      error: (err) => {
        this.userErrorMessage.set(err.error?.message || "Erreur de création de l'utilisateur.");
      }
    });
  }

  openRoleModal(user: User): void {
    this.selectedUser.set(user);
    this.roleForm.patchValue({ role: user.role || 'Utilisateur' });
    this.roleError.set(null);
    this.showRoleModal.set(true);
  }

  closeRoleModal(): void {
    this.showRoleModal.set(false);
    this.selectedUser.set(null);
  }

  updateUserRole(): void {
    if (this.roleForm.invalid || !this.selectedUser()) return;
    this.isUpdatingRole.set(true);
    this.roleError.set(null);

    this.http.patch(`/users/${this.selectedUser()!.id}/role`, this.roleForm.value).subscribe({
      next: () => {
        this.isUpdatingRole.set(false);
        this.showRoleModal.set(false);
        this.loadUsers();
      },
      error: (err) => {
        this.isUpdatingRole.set(false);
        this.roleError.set(err.error?.message || 'Erreur lors du changement de rôle.');
      }
    });
  }

  resetUserPassword(user: User): void {
    if (!confirm(`Réinitialiser le mot de passe de ${user.name} ? Un nouveau mot de passe temporaire lui sera envoyé.`)) return;
    this.isResettingPassword.set(user.id);

    this.http.post<any>(`/users/${user.id}/reset-password`, {}).subscribe({
      next: (res) => {
        this.isResettingPassword.set(null);
        const msg = res.message || 'Mot de passe réinitialisé avec succès.';
        alert(`✅ ${msg}`);
      },
      error: (err) => {
        this.isResettingPassword.set(null);
        alert(err.error?.message || 'Erreur lors de la réinitialisation.');
      }
    });
  }

  // ===================== SECURITY =====================
  changePassword(): void {
    if (this.securityForm.invalid) return;
    this.isLoadingSecurity.set(true);
    this.securitySuccess.set(null);
    this.securityError.set(null);

    this.http.post<any>('/auth/change-password', this.securityForm.value).subscribe({
      next: () => {
        this.isLoadingSecurity.set(false);
        this.securitySuccess.set('Votre mot de passe a été modifié avec succès.');
        this.securityForm.reset();
      },
      error: (err) => {
        this.isLoadingSecurity.set(false);
        this.securityError.set(err.error?.message || 'Erreur lors du changement de mot de passe. Vérifiez votre mot de passe actuel.');
      }
    });
  }
}
