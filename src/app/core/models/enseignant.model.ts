export interface Enseignant {
  id: number;
  matricule: string;
  prenom_ens: string;
  nom_ens: string;
  phone_ens?: string;
  email: string;
  image?: string;
  ecole_id?: number;
  user_id?: number;
  created_at?: string;
  updated_at?: string;
  user?: {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
    doit_changer_mdp: boolean;
  };
}
