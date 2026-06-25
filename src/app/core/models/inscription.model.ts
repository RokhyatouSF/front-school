import { Etudiant } from './etudiant.model';
import { Classe } from './classe.model';
import { AnneeScolaire } from './anneescolaire.model';

export interface Inscription {
  id: number;
  etudiant_id: number;
  classe_id: number;
  annee_scolaire_id: number;
  ecole_id?: number;
  etudiant?: Etudiant;
  classe?: Classe;
  annee_scolaire?: AnneeScolaire;
  created_at?: string;
  updated_at?: string;
}
