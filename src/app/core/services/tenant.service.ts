import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TenantService {
  private activeEcoleId = signal<number | null>(null);
  activeEcoleName = signal<string | null>(null);

  constructor() {
    this.detectTenant();
  }

  detectTenant(): void {
    const hostname = window.location.hostname;
    const parts = hostname.split('.');
    let subdomain: string | null = null;
    
    // Détection du sous-domaine (ex: ecole.localhost ou ecole.monsaas.com)
    if (parts.length > 1 && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      const firstPart = parts[0];
      if (!['www', 'api', 'admin'].includes(firstPart)) {
        subdomain = firstPart;
      }
    }

    if (subdomain) {
      console.log('Sous-domaine détecté:', subdomain);
      // Utilisation de fetch natif pour éviter les dépendances circulaires avec HttpClient
      fetch(`http://localhost:8000/api/v1/ecoles/sous-domaine/${subdomain}`)
        .then(res => {
          if (!res.ok) throw new Error('École introuvable');
          return res.json();
        })
        .then(data => {
          if (data && data.id) {
            this.setEcoleId(data.id);
            this.setEcoleName(data.nom);
            console.log('Établissement identifié:', data.nom, '(ID:', data.id, ')');
          }
        })
        .catch(err => {
          console.error('Erreur lors de la détection de l\'établissement:', err);
        });
    }

    const storedId = localStorage.getItem('x-ecole-id');
    if (storedId) {
      this.activeEcoleId.set(parseInt(storedId, 10));
    }
    const storedName = localStorage.getItem('x-ecole-name');
    if (storedName) {
      this.activeEcoleName.set(storedName);
    }
  }

  setEcoleId(id: number | null): void {
    this.activeEcoleId.set(id);
    if (id) {
      localStorage.setItem('x-ecole-id', id.toString());
    } else {
      localStorage.removeItem('x-ecole-id');
      localStorage.removeItem('x-ecole-name');
      this.activeEcoleName.set(null);
    }
  }

  setEcoleName(name: string | null): void {
    this.activeEcoleName.set(name);
    if (name) {
      localStorage.setItem('x-ecole-name', name);
    } else {
      localStorage.removeItem('x-ecole-name');
    }
  }

  getEcoleId(): number | null {
    return this.activeEcoleId();
  }

  getEcoleIdSignal() {
    return this.activeEcoleId;
  }
}
