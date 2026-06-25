export interface Ecole {
  id: number;
  nom: string;
  sous_domaine: string;
  logo?: string;
  adresse?: string;
  telephone?: string;
  email_contact?: string;
  plan_abonnement?: 'mensuel' | 'annuel';
  statut_abonnement: 'essai' | 'actif' | 'suspendu';
  date_fin_essai?: string;
  date_expiration_abonnement?: string;
  dernier_paiement_le?: string;
  annee_active_id?: number;
  created_at?: string;
  updated_at?: string;
}
