import { pool, databaseDisponible } from '../db.js';
let demandesMemoire = [];
let notificationsMemoire = [];
export function ajouterNotificationDemo(notification){notificationsMemoire.unshift({id:Date.now()+Math.random(),lu:false,created_at:new Date().toISOString(),...notification});}

export async function catalogue() {
  if (!(await databaseDisponible())) { const { lister } = await import('./materielService.js'); return (await lister()).filter(m => Number(m.quantite_disponible) > 0); }
  return (await pool.query(`SELECT id,reference,designation,categorie,marque,modele,quantite_disponible FROM materiels WHERE quantite_disponible>0 ORDER BY designation`)).rows;
}

export async function equipementsEmploye(utilisateur){
  if(!utilisateur.employe_id)return[];
  if(!(await databaseDisponible())){const{lister}=await import('./affectationService.js');return(await lister()).filter(a=>a.employe_id===utilisateur.employe_id&&a.statut==='En cours');}
  return(await pool.query(`SELECT DISTINCT m.id,m.reference,m.designation,m.marque,m.modele,a.quantite FROM affectations a JOIN materiels m ON m.id=a.materiel_id WHERE a.employe_id=$1 AND a.statut='En cours' ORDER BY m.designation`,[utilisateur.employe_id])).rows;
}

export async function lister(utilisateur) {
  if (!(await databaseDisponible())) return utilisateur.type_compte === 'admin' ? demandesMemoire : demandesMemoire.filter(d => d.employe_id === utilisateur.employe_id);
  const filtre = utilisateur.type_compte === 'admin' ? '' : 'WHERE d.employe_id=$1';
  const params = utilisateur.type_compte === 'admin' ? [] : [utilisateur.employe_id];
  return (await pool.query(`SELECT d.*,e.nom,e.prenom,e.poste,m.reference,m.designation FROM demandes d JOIN employes e ON e.id=d.employe_id LEFT JOIN materiels m ON m.id=d.materiel_id ${filtre} ORDER BY d.created_at DESC`, params)).rows;
}

export async function creer(utilisateur, data) {
  if (utilisateur.type_compte !== 'employe' || !utilisateur.employe_id) throw new Error('Seul un employé peut créer une demande.');
  const typeRecu=String(data.type||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const type=typeRecu.includes('mater')?'Matériel':typeRecu.includes('maintenance')?'Maintenance':null;
  if (!type || !data.objet || !data.description) throw new Error('Type, objet et description sont obligatoires.');
  if (!data.materiel_id) throw new Error(type==='Matériel'?'Sélectionnez le matériel demandé.':'Sélectionnez le matériel concerné par la maintenance.');
  const item = { employe_id:utilisateur.employe_id, type, materiel_id:data.materiel_id?Number(data.materiel_id):null, quantite:Math.max(1,Number(data.quantite)||1), objet:data.objet, description:data.description, statut:'En attente', created_at:new Date().toISOString(), nom:utilisateur.nom, prenom:utilisateur.prenom };
  if (!(await databaseDisponible())) { const d={id:Date.now(),...item};demandesMemoire.unshift(d);notificationsMemoire.unshift({id:Date.now()+1,demande_id:d.id,titre:`Nouvelle demande de ${type.toLowerCase()}`,message:`${utilisateur.prenom} ${utilisateur.nom} a envoyé une demande.`,lu:false,created_at:d.created_at});return d; }
  const client=await pool.connect();
  try { await client.query('BEGIN'); const d=(await client.query(`INSERT INTO demandes(employe_id,type,materiel_id,quantite,objet,description) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,[item.employe_id,item.type,item.materiel_id,item.quantite,item.objet,item.description])).rows[0]; await client.query(`INSERT INTO notifications(utilisateur_id,demande_id,titre,message) SELECT id,$1,$2,$3 FROM utilisateurs WHERE type_compte='admin' AND actif=TRUE`,[d.id,`Nouvelle demande de ${type.toLowerCase()}`,`${utilisateur.prenom} ${utilisateur.nom} a envoyé une demande.`]);await client.query('COMMIT');return d; } catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

export async function traiter(utilisateur,id,data){
  const recu=String(data.statut||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const statut=recu.startsWith('appr')?'Approuvée':recu.startsWith('refus')?'Refusée':recu.startsWith('trait')?'Traitée':null;
  if(!statut)throw new Error('Statut invalide.');
  if(!(await databaseDisponible())){const d=demandesMemoire.find(x=>x.id===Number(id));if(!d)return null;d.statut=statut;d.reponse_admin=data.reponse_admin||'';return d;}
  return(await pool.query(`UPDATE demandes SET statut=$1,reponse_admin=$2,traite_par=$3,date_traitement=NOW() WHERE id=$4 RETURNING *`,[statut,data.reponse_admin||'',utilisateur.id,id])).rows[0]||null;
}
export async function listerNotifications(utilisateur){if(!(await databaseDisponible()))return notificationsMemoire;return(await pool.query('SELECT * FROM notifications WHERE utilisateur_id=$1 ORDER BY created_at DESC LIMIT 50',[utilisateur.id])).rows;}
export async function marquerLues(utilisateur){if(!(await databaseDisponible())){notificationsMemoire.forEach(n=>n.lu=true);return;}await pool.query('UPDATE notifications SET lu=TRUE WHERE utilisateur_id=$1',[utilisateur.id]);}
