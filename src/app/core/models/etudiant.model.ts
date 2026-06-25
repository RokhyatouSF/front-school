import { Classe } from './classe.model';

export interface Etudiant {
  id: number;
  numCard: string;
  prenom_etd: string;
  nom_etd: string;
  image?: string;
  adresse_etd?: string;
  date_naiss?: string;
  lieu_naiss?: string;
  phone_etd?: string;
  email: string;
  classe_id: number;
  ecole_id: number;
  user_id?: number;
  classe?: Classe;
  created_at?: string;
  updated_at?: string;
  grade?: any;
}
