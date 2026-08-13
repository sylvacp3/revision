const URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function requete(path, options = {}) {
  const token = localStorage.getItem('soi_tresor_madagascar_token');
  const response = await fetch(`${URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
  if (!response.ok) {
    const corps = await response.json().catch(() => ({}));
    if (response.status === 401 && path !== '/auth/connexion') localStorage.removeItem('soi_tresor_madagascar_token');
    throw new Error(corps.message || 'Erreur de communication');
  }
  return response.status === 204 ? null : response.json();
}

async function ouvrirFichier(path){
  const token=localStorage.getItem('soi_tresor_madagascar_token');const response=await fetch(`${URL}${path}`,{headers:{Authorization:`Bearer ${token}`}});if(!response.ok){const corps=await response.json().catch(()=>({}));throw new Error(corps.message||'Impossible de générer le PDF.');}const blob=await response.blob();const url=window.URL.createObjectURL(blob);const fenetre=window.open(url,'_blank');if(!fenetre){const lien=document.createElement('a');lien.href=url;lien.download=path.split('/').slice(-2,-1)[0]+'.pdf';lien.click()}setTimeout(()=>window.URL.revokeObjectURL(url),60000);
}

export const api = {
  connexion: (nom_utilisateur, mot_de_passe) => requete('/auth/connexion', { method:'POST', body:JSON.stringify({nom_utilisateur,mot_de_passe}) }),
  inscription: data => requete('/auth/inscription', { method:'POST', body:JSON.stringify(data) }),
  listerRolesPublics: () => requete('/auth/roles-publics'),
  listerInscriptions: () => requete('/auth/inscriptions'),
  traiterInscription: (id,data) => requete(`/auth/inscriptions/${id}`, { method:'PATCH', body:JSON.stringify(data) }),
  profil: () => requete('/auth/profil'),
  modifierProfil: data => requete('/auth/profil', { method:'PUT', body:JSON.stringify(data) }),
  deconnexion: () => requete('/auth/deconnexion', { method:'POST' }),
  changerMotDePasse: data => requete('/auth/mot-de-passe', { method:'PUT', body:JSON.stringify(data) }),
  lister: () => requete('/materiels'),
  creer: data => requete('/materiels', { method:'POST', body:JSON.stringify(data) }),
  modifier: (id,data) => requete(`/materiels/${id}`, { method:'PUT', body:JSON.stringify(data) }),
  supprimer: id => requete(`/materiels/${id}`, { method:'DELETE' }),
  listerAffectations: () => requete('/affectations'),
  affecter: data => requete('/affectations', { method:'POST', body:JSON.stringify(data) }),
  restituer: (id,mot_de_passe) => requete(`/affectations/${id}/restituer`, { method:'PATCH', body:JSON.stringify({mot_de_passe}) }),
  listerMaintenances: () => requete('/maintenances'),
  creerMaintenance: data => requete('/maintenances', { method:'POST', body:JSON.stringify(data) }),
  terminerMaintenance: id => requete(`/maintenances/${id}/terminer`, { method:'PATCH' }),
  lireParametres: () => requete('/parametres'),
  enregistrerParametres: data => requete('/parametres', { method:'PUT', body:JSON.stringify(data) }),
  listerEmployes: () => requete('/employes'),
  creerEmploye: data => requete('/employes', { method:'POST', body:JSON.stringify(data) }),
  modifierEmploye: (id,data) => requete(`/employes/${id}`, { method:'PUT', body:JSON.stringify(data) }),
  supprimerEmploye: id => requete(`/employes/${id}`, { method:'DELETE' }),
  reinitialiserMotDePasseEmploye: (id,nouveau) => requete(`/employes/${id}/mot-de-passe`, { method:'PUT', body:JSON.stringify({nouveau}) }),
  listerRoles: () => requete('/roles'),
  creerRole: data => requete('/roles', { method:'POST', body:JSON.stringify(data) }),
  modifierRole: (id,data) => requete(`/roles/${id}`, { method:'PUT', body:JSON.stringify(data) }),
  supprimerRole: id => requete(`/roles/${id}`, { method:'DELETE' }),
  catalogue: () => requete('/demandes/catalogue'),
  mesEquipements: () => requete('/demandes/mes-equipements'),
  listerDemandes: () => requete('/demandes'),
  creerDemande: data => requete('/demandes', { method:'POST', body:JSON.stringify(data) }),
  traiterDemande: (id,data) => requete(`/demandes/${id}`, { method:'PATCH', body:JSON.stringify(data) }),
  notifications: () => requete('/demandes/notifications/liste'),
  lireNotifications: () => requete('/demandes/notifications/lire', { method:'PATCH' }),
  listerArchives: () => requete('/archives'),
  ouvrirPdfDemande: id => ouvrirFichier(`/archives/demandes/${id}/pdf`),
  ouvrirPdfMaintenance: id => ouvrirFichier(`/archives/maintenances/${id}/pdf`)
};
