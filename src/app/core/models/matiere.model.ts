export interface Matiere {
  id: number;
  code: string;
  libelle: string;
  coefficient: number;
  /** Coefficient spécifique à une classe (retourné quand filtré par classe_id) */
  coefficient_classe?: number;
  ecole_id?: number;
  created_at?: string;
  updated_at?: string;
}
