import { Etudiant } from './etudiant.model';
import { Classe } from './classe.model';

export interface Note {
  id: number;
  note: number;
  etudiant_id: number;
  classe_id: number;
  matiere_id: number;
  semestre_id: number;
  ecole_id: number;
  annee_scolaire_id: number;
  etudiant?: Etudiant;
  classe?: Classe;
  created_at?: string;
  updated_at?: string;
}
