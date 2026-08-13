import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { pool, databaseDisponible } from '../db.js';

const sessions = new Map();
let utilisateursDemo = [];
let inscriptionsDemo = [];

export function hashMotDePasse(motDePasse) {
  const sel = randomBytes(16).toString('hex');
  const hash = scryptSync(motDePasse, sel, 64).toString('hex');
  return `${sel}:${hash}`;
}

function verifierMotDePasse(motDePasse, valeur) {
  const [sel, hash] = valeur.split(':');
  if (!sel || !hash) return false;
  const calcule = scryptSync(motDePasse, sel, 64);
  const attendu = Buffer.from(hash, 'hex');
  return calcule.length === attendu.length && timingSafeEqual(calcule, attendu);
}

export async function initialiserAdmin() {
  if (!(await databaseDisponible())) {
    if (!utilisateursDemo.length) utilisateursDemo.push({ id: 1, employe_id: null, nom_utilisateur: 'admin', mot_de_passe_hash: hashMotDePasse('Admin@123'), type_compte: 'admin', actif: true });
    return;
  }
  const existe = (await pool.query("SELECT 1 FROM utilisateurs WHERE type_compte='admin' LIMIT 1")).rowCount;
  if (!existe) await pool.query(`INSERT INTO utilisateurs(nom_utilisateur,mot_de_passe_hash,type_compte,nom,prenom) VALUES('admin',$1,'admin','Administrateur','SOI Trésor Madagascar')`, [hashMotDePasse('Admin@123')]);
  await pool.query(`UPDATE utilisateurs SET prenom='SOI Trésor Madagascar' WHERE type_compte='admin' AND prenom=$1`, ['E'+'GR']);
  const sansCompte=(await pool.query(`SELECT e.id,e.matricule FROM employes e LEFT JOIN utilisateurs u ON u.employe_id=e.id WHERE u.id IS NULL`)).rows;
  for(const e of sansCompte)await creerCompteEmploye(e.id,e.matricule);
}

export async function creerCompteEmploye(employeId, matricule, client = pool) {
  const nomUtilisateur = String(matricule).toLowerCase();
  await client.query(`INSERT INTO utilisateurs(employe_id,nom_utilisateur,mot_de_passe_hash,type_compte) VALUES($1,$2,$3,'employe') ON CONFLICT(employe_id) DO NOTHING`, [employeId, nomUtilisateur, hashMotDePasse('Bienvenue123!')]);
  return nomUtilisateur;
}

export function creerCompteEmployeDemo(employe) {
  const compte = { id: Date.now() + 1, employe_id: employe.id, nom_utilisateur: String(employe.matricule).toLowerCase(), mot_de_passe_hash: hashMotDePasse('Bienvenue123!'), type_compte: 'employe', actif: true, nom: employe.nom, prenom: employe.prenom, poste: employe.poste };
  utilisateursDemo.push(compte);
}

export async function connecter(nomUtilisateur, motDePasse) {
  nomUtilisateur=String(nomUtilisateur||'').trim().toLowerCase();
  let utilisateur;
  if (!(await databaseDisponible())) utilisateur = utilisateursDemo.find(u => u.nom_utilisateur === nomUtilisateur && u.actif !== false);
  else utilisateur = (await pool.query(`SELECT u.id,u.employe_id,u.nom_utilisateur,u.mot_de_passe_hash,u.type_compte,u.actif,COALESCE(e.nom,u.nom,'Administrateur') AS nom,COALESCE(e.prenom,u.prenom,'') AS prenom,COALESCE(e.poste,'Administration SOI Trésor Madagascar') AS poste,COALESCE(e.email,u.email,'') AS email,COALESCE(e.telephone,u.telephone,'') AS telephone FROM utilisateurs u LEFT JOIN employes e ON e.id=u.employe_id WHERE u.nom_utilisateur=$1 AND u.actif=TRUE`, [nomUtilisateur])).rows[0];
  if (!utilisateur || !verifierMotDePasse(motDePasse, utilisateur.mot_de_passe_hash)) throw new Error('Identifiant ou mot de passe incorrect.');
  const token = randomBytes(32).toString('hex');
  const profil = { id: utilisateur.id, employe_id: utilisateur.employe_id, nom_utilisateur: utilisateur.nom_utilisateur, type_compte: utilisateur.type_compte, nom: utilisateur.nom || 'Administrateur', prenom: utilisateur.prenom || '', poste: utilisateur.poste || 'Administration SOI Trésor Madagascar', email:utilisateur.email||'', telephone:utilisateur.telephone||'' };
  sessions.set(token, { profil, expire: Date.now() + 8 * 60 * 60 * 1000 });
  return { token, utilisateur: profil };
}

export async function reinitialiserMotDePasseEmploye(employeId,nouveau){
  if(!nouveau||nouveau.length<8)throw new Error('Le nouveau mot de passe doit contenir au moins 8 caractères.');
  if(!(await databaseDisponible())){const u=utilisateursDemo.find(x=>Number(x.employe_id)===Number(employeId)&&x.type_compte==='employe');if(!u)return false;u.mot_de_passe_hash=hashMotDePasse(nouveau);return true;}
  return(await pool.query(`UPDATE utilisateurs SET mot_de_passe_hash=$1 WHERE employe_id=$2 AND type_compte='employe'`,[hashMotDePasse(nouveau),employeId])).rowCount>0;
}

export function trouverSession(token) { const session = sessions.get(token); if (!session || session.expire < Date.now()) { if (token) sessions.delete(token); return null; } return session.profil; }
export function deconnecter(token) { sessions.delete(token); }

export async function modifierProfilAdmin(utilisateurId,data){
  if(!data.nom||!data.nom_utilisateur)throw new Error('Le nom et l’identifiant sont obligatoires.');
  const profilPartiel={nom:String(data.nom).trim(),prenom:String(data.prenom||'').trim(),nom_utilisateur:String(data.nom_utilisateur).trim().toLowerCase(),email:String(data.email||'').trim(),telephone:String(data.telephone||'').trim()};
  if(!(await databaseDisponible())){const u=utilisateursDemo.find(x=>x.id===utilisateurId);if(!u)return null;Object.assign(u,profilPartiel);return profilPartiel;}
  return(await pool.query(`UPDATE utilisateurs SET nom=$1,prenom=$2,nom_utilisateur=$3,email=$4,telephone=$5 WHERE id=$6 AND type_compte='admin' RETURNING nom,prenom,nom_utilisateur,email,telephone`,[profilPartiel.nom,profilPartiel.prenom,profilPartiel.nom_utilisateur,profilPartiel.email,profilPartiel.telephone,utilisateurId])).rows[0]||null;
}

export function actualiserSession(token,modifications){const session=sessions.get(token);if(session)session.profil={...session.profil,...modifications};return session?.profil||null;}

export async function changerMotDePasse(utilisateurId, ancien, nouveau) {
  if (!nouveau || nouveau.length < 8) throw new Error('Le nouveau mot de passe doit contenir au moins 8 caractères.');
  if (!(await databaseDisponible())) { const u = utilisateursDemo.find(x => x.id === utilisateurId); if (!u || !verifierMotDePasse(ancien, u.mot_de_passe_hash)) throw new Error('Ancien mot de passe incorrect.'); u.mot_de_passe_hash = hashMotDePasse(nouveau); return; }
  const u = (await pool.query('SELECT * FROM utilisateurs WHERE id=$1', [utilisateurId])).rows[0];
  if (!u || !verifierMotDePasse(ancien, u.mot_de_passe_hash)) throw new Error('Ancien mot de passe incorrect.');
  await pool.query('UPDATE utilisateurs SET mot_de_passe_hash=$1 WHERE id=$2', [hashMotDePasse(nouveau), utilisateurId]);
}

export async function confirmerMotDePasse(utilisateurId,motDePasse){
  if(!motDePasse)throw new Error('Le mot de passe administrateur est obligatoire.');
  if(!(await databaseDisponible())){const u=utilisateursDemo.find(x=>x.id===utilisateurId&&x.type_compte==='admin');return Boolean(u&&verifierMotDePasse(motDePasse,u.mot_de_passe_hash));}
  const u=(await pool.query(`SELECT mot_de_passe_hash FROM utilisateurs WHERE id=$1 AND type_compte='admin' AND actif=TRUE`,[utilisateurId])).rows[0];
  return Boolean(u&&verifierMotDePasse(motDePasse,u.mot_de_passe_hash));
}

export async function demanderInscription(data){
  if(!data.matricule||!data.nom||!data.poste||!data.role_id||!data.mot_de_passe)throw new Error('Matricule, nom, poste, rôle et mot de passe sont obligatoires.');
  if(data.mot_de_passe.length<8)throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
  const matricule=String(data.matricule).trim();const nomUtilisateur=matricule.toLowerCase();
  if(!(await databaseDisponible())){if(inscriptionsDemo.some(i=>i.matricule===matricule&&i.statut==='En attente')||utilisateursDemo.some(u=>u.nom_utilisateur===nomUtilisateur))throw new Error('Une demande ou un compte existe déjà pour ce matricule.');const i={id:Date.now(),matricule,nom:data.nom,prenom:data.prenom||'',email:data.email||'',telephone:data.telephone||'',poste:data.poste,role_id:Number(data.role_id),nom_utilisateur:nomUtilisateur,mot_de_passe_hash:hashMotDePasse(data.mot_de_passe),statut:'En attente',created_at:new Date().toISOString()};inscriptionsDemo.unshift(i);const{ajouterNotificationDemo}=await import('./demandeService.js');ajouterNotificationDemo({inscription_id:i.id,titre:'Demande de création de compte',message:`${i.prenom} ${i.nom} demande l’accès à SOI Trésor Madagascar.`});return{id:i.id,statut:i.statut,nom_utilisateur:nomUtilisateur};}
  const conflit=(await pool.query(`SELECT 1 FROM utilisateurs u LEFT JOIN employes e ON e.id=u.employe_id WHERE u.nom_utilisateur=$1 OR e.matricule=$2 UNION ALL SELECT 1 FROM inscriptions WHERE (nom_utilisateur=$1 OR matricule=$2) AND statut='En attente' LIMIT 1`,[nomUtilisateur,matricule])).rowCount;
  if(conflit)throw new Error('Une demande ou un compte existe déjà pour ce matricule.');
  const roleExiste=(await pool.query('SELECT 1 FROM roles WHERE id=$1',[data.role_id])).rowCount;if(!roleExiste)throw new Error('Le rôle sélectionné est introuvable.');
  const client=await pool.connect();try{await client.query('BEGIN');const i=(await client.query(`INSERT INTO inscriptions(matricule,nom,prenom,email,telephone,poste,role_id,nom_utilisateur,mot_de_passe_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,statut,nom_utilisateur`,[matricule,data.nom,data.prenom||'',data.email||'',data.telephone||'',data.poste,data.role_id,nomUtilisateur,hashMotDePasse(data.mot_de_passe)])).rows[0];await client.query(`INSERT INTO notifications(utilisateur_id,inscription_id,titre,message) SELECT id,$1,'Demande de création de compte',$2 FROM utilisateurs WHERE type_compte='admin' AND actif=TRUE`,[i.id,`${data.prenom||''} ${data.nom} demande l’accès à SOI Trésor Madagascar.`]);await client.query('COMMIT');return i;}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

export async function listerRolesPublics(){
  if(!(await databaseDisponible()))return[{id:1,nom:'Chef de service'},{id:2,nom:'Administrateur système'},{id:3,nom:'Gestionnaire du parc'},{id:4,nom:'Technicien informatique'},{id:5,nom:'Consultation'}];
  return(await pool.query('SELECT id,nom,description FROM roles ORDER BY nom')).rows;
}

export async function listerInscriptions(){
  if(!(await databaseDisponible()))return inscriptionsDemo.map(({mot_de_passe_hash,...i})=>i);
  return(await pool.query(`SELECT i.id,i.matricule,i.nom,i.prenom,i.email,i.telephone,i.poste,i.role_id,r.nom AS role_nom,i.nom_utilisateur,i.statut,i.reponse_admin,i.date_traitement,i.created_at FROM inscriptions i LEFT JOIN roles r ON r.id=i.role_id ORDER BY i.created_at DESC`)).rows;
}

export async function traiterInscription(admin,id,data){
  const recu=String(data.statut||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const statut=recu.startsWith('appr')?'Approuvée':recu.startsWith('refus')?'Refusée':null;if(!statut)throw new Error('Décision invalide.');
  if(!(await databaseDisponible())){const i=inscriptionsDemo.find(x=>x.id===Number(id)&&x.statut==='En attente');if(!i)return null;i.statut=statut;i.reponse_admin=data.reponse_admin||'';if(statut==='Approuvée')utilisateursDemo.push({id:Date.now()+1,employe_id:i.id,nom_utilisateur:i.nom_utilisateur,mot_de_passe_hash:i.mot_de_passe_hash,type_compte:'employe',actif:true,nom:i.nom,prenom:i.prenom,poste:i.poste});return{...i,mot_de_passe_hash:undefined};}
  const client=await pool.connect();try{await client.query('BEGIN');const i=(await client.query(`SELECT * FROM inscriptions WHERE id=$1 AND statut='En attente' FOR UPDATE`,[id])).rows[0];if(!i){await client.query('ROLLBACK');return null;}if(statut==='Approuvée'){let employe=(await client.query('SELECT id FROM employes WHERE matricule=$1',[i.matricule])).rows[0];if(!employe)employe=(await client.query(`INSERT INTO employes(matricule,nom,prenom,email,telephone,poste,role_id,actif,date_arrivee) VALUES($1,$2,$3,$4,$5,$6,$7,TRUE,CURRENT_DATE) RETURNING id`,[i.matricule,i.nom,i.prenom,i.email,i.telephone,i.poste,i.role_id])).rows[0];await client.query(`INSERT INTO utilisateurs(employe_id,nom_utilisateur,mot_de_passe_hash,type_compte) VALUES($1,$2,$3,'employe')`,[employe.id,i.nom_utilisateur,i.mot_de_passe_hash]);}const resultat=(await client.query(`UPDATE inscriptions SET statut=$1,reponse_admin=$2,traite_par=$3,date_traitement=NOW() WHERE id=$4 RETURNING id,matricule,nom,prenom,email,telephone,poste,role_id,nom_utilisateur,statut,reponse_admin,date_traitement,created_at`,[statut,data.reponse_admin||'',admin.id,id])).rows[0];await client.query('UPDATE notifications SET lu=TRUE WHERE inscription_id=$1',[id]);await client.query('COMMIT');return resultat;}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
