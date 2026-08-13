import { pool, databaseDisponible } from '../db.js';
import { creerCompteEmploye, creerCompteEmployeDemo } from './authService.js';

let rolesMemoire = [
  {id:1,nom:'Chef de service',description:'Supervision du SOI et validation des opérations',permissions:['administration','validation','rapports']},
  {id:2,nom:'Administrateur système',description:'Administration technique de l’application et du parc',permissions:['materiels','affectations','maintenance','employes','parametres']},
  {id:3,nom:'Gestionnaire du parc',description:'Gestion quotidienne des équipements et mouvements',permissions:['materiels','affectations','maintenance','rapports']},
  {id:4,nom:'Technicien informatique',description:'Prise en charge des interventions techniques',permissions:['materiels','maintenance']},
  {id:5,nom:'Consultation',description:'Accès en lecture aux informations du parc',permissions:['lecture']}
];
let employesMemoire=[];

const champsEmploye=['matricule','nom','prenom','email','telephone','poste','role_id','actif','date_arrivee','notes'];

export async function listerEmployes(){
  if(!(await databaseDisponible()))return employesMemoire.map(e=>({...e,role_nom:rolesMemoire.find(r=>r.id===Number(e.role_id))?.nom||null}));
  return (await pool.query(`SELECT e.*,r.nom AS role_nom,u.nom_utilisateur FROM employes e LEFT JOIN roles r ON r.id=e.role_id LEFT JOIN utilisateurs u ON u.employe_id=e.id ORDER BY e.actif DESC,e.nom,e.prenom`)).rows;
}
export async function obtenirEmploye(id){
  if(!(await databaseDisponible()))return employesMemoire.find(e=>e.id===Number(id))||null;
  return(await pool.query('SELECT * FROM employes WHERE id=$1 AND actif=TRUE',[id])).rows[0]||null;
}
export async function creerEmploye(data){
  if(!data.matricule||!data.nom||!data.poste)throw new Error('Matricule, nom et poste sont obligatoires.');
  const objet=Object.fromEntries(champsEmploye.map(c=>[c,data[c]??null]));objet.actif=data.actif!==false;objet.role_id=data.role_id?Number(data.role_id):null;
  if(!(await databaseDisponible())){if(employesMemoire.some(e=>e.matricule===objet.matricule))throw new Error('Ce matricule existe déjà.');const e={id:Date.now(),...objet};employesMemoire.push(e);creerCompteEmployeDemo(e);return{...e,nom_utilisateur:String(e.matricule).toLowerCase()};}
  const noms=champsEmploye.join(',');const params=champsEmploye.map((_,i)=>`$${i+1}`).join(',');
  const client=await pool.connect();try{await client.query('BEGIN');const e=(await client.query(`INSERT INTO employes(${noms}) VALUES(${params}) RETURNING *`,champsEmploye.map(c=>objet[c]))).rows[0];const nom_utilisateur=await creerCompteEmploye(e.id,e.matricule,client);await client.query('COMMIT');return{...e,nom_utilisateur};}catch(err){await client.query('ROLLBACK');throw err;}finally{client.release();}
}
export async function modifierEmploye(id,data){
  const objet=Object.fromEntries(champsEmploye.map(c=>[c,data[c]??null]));objet.actif=data.actif!==false;objet.role_id=data.role_id?Number(data.role_id):null;
  if(!(await databaseDisponible())){const i=employesMemoire.findIndex(e=>e.id===Number(id));if(i<0)return null;employesMemoire[i]={...employesMemoire[i],...objet};return employesMemoire[i];}
  const clause=champsEmploye.map((c,i)=>`${c}=$${i+1}`).join(',');return (await pool.query(`UPDATE employes SET ${clause},updated_at=NOW() WHERE id=$${champsEmploye.length+1} RETURNING *`,[...champsEmploye.map(c=>objet[c]),id])).rows[0]||null;
}
export async function supprimerEmploye(id){
  if(!(await databaseDisponible())){const n=employesMemoire.length;employesMemoire=employesMemoire.filter(e=>e.id!==Number(id));return n!==employesMemoire.length;}
  return (await pool.query('DELETE FROM employes WHERE id=$1',[id])).rowCount>0;
}
export async function listerRoles(){if(!(await databaseDisponible()))return rolesMemoire;return(await pool.query('SELECT * FROM roles ORDER BY nom')).rows;}
export async function creerRole(data){
  if(!data.nom)throw new Error('Le nom du rôle est obligatoire.');const permissions=Array.isArray(data.permissions)?data.permissions:[];
  if(!(await databaseDisponible())){const r={id:Date.now(),nom:data.nom,description:data.description||'',permissions};rolesMemoire.push(r);return r;}
  return(await pool.query('INSERT INTO roles(nom,description,permissions) VALUES($1,$2,$3) RETURNING *',[data.nom,data.description||'',JSON.stringify(permissions)])).rows[0];
}
export async function modifierRole(id,data){
  const permissions=Array.isArray(data.permissions)?data.permissions:[];
  if(!(await databaseDisponible())){const i=rolesMemoire.findIndex(r=>r.id===Number(id));if(i<0)return null;rolesMemoire[i]={...rolesMemoire[i],nom:data.nom,description:data.description||'',permissions};return rolesMemoire[i];}
  return(await pool.query('UPDATE roles SET nom=$1,description=$2,permissions=$3 WHERE id=$4 RETURNING *',[data.nom,data.description||'',JSON.stringify(permissions),id])).rows[0]||null;
}
export async function supprimerRole(id){
  if(!(await databaseDisponible())){if(employesMemoire.some(e=>Number(e.role_id)===Number(id)))throw new Error('Ce rôle est attribué à un employé.');const n=rolesMemoire.length;rolesMemoire=rolesMemoire.filter(r=>r.id!==Number(id));return n!==rolesMemoire.length;}
  const utilise=(await pool.query('SELECT 1 FROM employes WHERE role_id=$1 LIMIT 1',[id])).rowCount;if(utilise)throw new Error('Ce rôle est attribué à un employé.');return(await pool.query('DELETE FROM roles WHERE id=$1',[id])).rowCount>0;
}
