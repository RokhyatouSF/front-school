import { Etudiant } from './etudiant.model';
import { Classe } from './classe.model';
import { Semestre } from './semestre.model';
import { AnneeScolaire } from './anneescolaire.model';

export interface Bulletin {
  id: number;
  etudiant_id: number;
  classe_id: number;
  semestre_id: number;
  annee_scolaire_id: number;
  ecole_id: number;
  moyenne_generale: number;
  rang: number;
  appreciation_automatique: string;
  commentaire_enseignant?: string;
  est_valide_directeur: boolean;
  cle_signature: string;
  chemin_pdf?: string;
  etudiant?: Etudiant;
  classe?: Classe;
  semestre?: Semestre;
  annee_scolaire?: AnneeScolaire;
  created_at?: string;
  updated_at?: string;
}
