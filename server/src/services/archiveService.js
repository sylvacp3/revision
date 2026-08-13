import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'node:url';
import { pool, databaseDisponible } from '../db.js';

const VERT='#08783e';const JAUNE='#f4c542';const GRIS='#66736b';
const LOGO_OFFICIEL=fileURLToPath(new URL('../../assets/logo-soi-tresor.png',import.meta.url));

export async function listerArchives(utilisateur){
  if(!(await databaseDisponible())){const demandeService=await import('./demandeService.js');const maintenanceService=await import('./maintenanceService.js');const demandes=(await demandeService.lister(utilisateur)).filter(d=>d.statut!=='En attente');const maintenances=(await maintenanceService.lister()).filter(m=>m.statut==='Terminée');return{demandes,maintenances};}
  const demandes=(await pool.query(`SELECT d.*,e.nom,e.prenom,e.matricule,e.poste,m.reference,m.designation FROM demandes d JOIN employes e ON e.id=d.employe_id LEFT JOIN materiels m ON m.id=d.materiel_id WHERE d.statut<>'En attente' ORDER BY COALESCE(d.date_traitement,d.created_at) DESC`)).rows;
  const maintenances=(await pool.query(`SELECT x.*,m.reference,m.designation,m.marque,m.modele FROM maintenances x JOIN materiels m ON m.id=x.materiel_id WHERE x.statut='Terminée' ORDER BY COALESCE(x.date_fin,x.created_at) DESC`)).rows;
  return{demandes,maintenances};
}

export async function obtenirDemande(id){
  if(!(await databaseDisponible()))return null;
  return(await pool.query(`SELECT d.*,e.nom,e.prenom,e.matricule,e.poste,e.email,e.telephone,m.reference,m.designation,m.marque,m.modele FROM demandes d JOIN employes e ON e.id=d.employe_id LEFT JOIN materiels m ON m.id=d.materiel_id WHERE d.id=$1 AND d.statut<>'En attente'`,[id])).rows[0]||null;
}
export async function obtenirMaintenance(id){
  if(!(await databaseDisponible()))return null;
  return(await pool.query(`SELECT x.*,m.reference,m.designation,m.marque,m.modele,m.numero_serie FROM maintenances x JOIN materiels m ON m.id=x.materiel_id WHERE x.id=$1 AND x.statut='Terminée'`,[id])).rows[0]||null;
}

function dateFr(value){return value?new Date(value).toLocaleDateString('fr-FR'):'-';}
function argent(value){return`${Number(value||0).toLocaleString('fr-FR')} Ar`;}
function entete(doc,titre,numero){
  doc.rect(0,0,595,138).fill(VERT);
  doc.image(LOGO_OFFICIEL,44,11,{fit:[58,112],align:'center',valign:'center'});
  doc.fillColor(JAUNE).font('Helvetica-Bold').fontSize(19).text('SOI TRESOR MADAGASCAR',122,31,{width:390});
  doc.fillColor('white').font('Helvetica').fontSize(9.5).text('Direction de la Comptabilite Publique',122,61,{width:390});
  doc.text("Service de l'Organisation de l'Informatique",122,79,{width:390});
  doc.fillColor('#d2eadc').fontSize(8).text('Gestion des ressources materielles',122,99,{width:390});
  doc.moveTo(42,139).lineTo(553,139).lineWidth(1.5).strokeColor(JAUNE).stroke();
  doc.fillColor(VERT).font('Helvetica-Bold').fontSize(12).text(titre,42,151,{width:405});
  doc.fillColor('#a87800').fontSize(9).text(numero,455,154,{width:98,align:'right'});
  doc.y=182;
}
function titreSection(doc,titre){doc.moveDown(.4);doc.fillColor(VERT).font('Helvetica-Bold').fontSize(10).text(titre.toUpperCase(),42,doc.y,{width:511});doc.moveTo(42,doc.y+3).lineTo(553,doc.y+3).lineWidth(1).strokeColor('#cbd6cf').stroke();doc.moveDown(.8);}
function ligne(doc,label,valeur){const y=doc.y;doc.fillColor(GRIS).font('Helvetica-Bold').fontSize(8.5).text(label,48,y,{width:135});doc.fillColor('#17231c').font('Helvetica').fontSize(9).text(String(valeur??'-'),183,y,{width:360});doc.y=Math.max(doc.y,y+17);}
function blocTexte(doc,label,valeur){doc.fillColor(GRIS).font('Helvetica-Bold').fontSize(8.5).text(label,48,doc.y);doc.moveDown(.4);const y=doc.y;doc.roundedRect(48,y,499,Math.max(46,doc.heightOfString(String(valeur||'-'),{width:477})+18),6).fillAndStroke('#f5f8f6','#dbe4de');doc.fillColor('#17231c').font('Helvetica').fontSize(9).text(String(valeur||'-'),59,y+9,{width:477});doc.y=y+Math.max(46,doc.heightOfString(String(valeur||'-'),{width:477})+18)+10;}
function signatures(doc,libelles){if(doc.y>610)doc.addPage();doc.y=Math.max(doc.y+18,620);doc.fillColor(VERT).font('Helvetica-Bold').fontSize(10).text('VALIDATION ET SIGNATURES',42,doc.y);const y=doc.y+28;const largeur=155;libelles.forEach((l,i)=>{const x=42+i*177;doc.roundedRect(x,y,largeur,105,5).strokeColor('#aebbb3').stroke();doc.fillColor('#17231c').font('Helvetica-Bold').fontSize(8).text(l,x+8,y+10,{width:largeur-16,align:'center'});doc.moveTo(x+15,y+77).lineTo(x+largeur-15,y+77).strokeColor('#c5cec8').stroke();doc.fillColor(GRIS).font('Helvetica').fontSize(7).text('Nom, date et signature',x+8,y+83,{width:largeur-16,align:'center'});});doc.fillColor(GRIS).fontSize(7).text('Document genere par SOI Tresor Madagascar - DCP / SOI',42,785,{width:511,align:'center',lineBreak:false});}

export function pdfDemande(d,sortie){const doc=new PDFDocument({size:'A4',margin:42,info:{Title:`Fiche de demande ${d.id}`,Author:'DCP - SOI'}});doc.pipe(sortie);entete(doc,d.type==='Matériel'?'FICHE DE DEMANDE DE MATERIEL':'FICHE DE DEMANDE DE MAINTENANCE',`DEM-${String(d.id).padStart(5,'0')}`);titreSection(doc,'Informations du demandeur');ligne(doc,'Nom et prenom',`${d.prenom||''} ${d.nom}`.trim());ligne(doc,'Matricule',d.matricule);ligne(doc,'Poste',d.poste);ligne(doc,'Contact',d.email||d.telephone||'-');titreSection(doc,'Informations de la demande');ligne(doc,'Date de demande',dateFr(d.created_at));ligne(doc,'Objet',d.objet);ligne(doc,'Materiel',d.reference?`${d.reference} - ${d.designation}`:'-');if(d.type==='Matériel')ligne(doc,'Quantite demandee',d.quantite||1);ligne(doc,'Decision',d.statut);ligne(doc,'Date de traitement',dateFr(d.date_traitement));blocTexte(doc,'Motif et details',d.description);blocTexte(doc,"Reponse de l'administrateur",d.reponse_admin||'-');signatures(doc,['Le demandeur','Responsable SOI','Visa de la Direction']);doc.end();}

export function pdfMaintenance(m,sortie){const doc=new PDFDocument({size:'A4',margin:42,info:{Title:`Fiche de maintenance ${m.id}`,Author:'DCP - SOI'}});doc.pipe(sortie);entete(doc,'FICHE DE MAINTENANCE MATERIEL',`MAINT-${String(m.id).padStart(5,'0')}`);titreSection(doc,'Identification du materiel');ligne(doc,'Reference',m.reference);ligne(doc,'Designation',m.designation);ligne(doc,'Marque et modele',`${m.marque||'-'} ${m.modele||''}`.trim());ligne(doc,'Numero de serie',m.numero_serie||'-');titreSection(doc,'Intervention');ligne(doc,"Type d'intervention",m.type);ligne(doc,'Prestataire / technicien',m.prestataire||'Equipe interne SOI');ligne(doc,'Date de debut',dateFr(m.date_debut));ligne(doc,'Date de fin',dateFr(m.date_fin));ligne(doc,'Cout',argent(m.cout));ligne(doc,'Statut',m.statut);blocTexte(doc,'Description des travaux',m.description);blocTexte(doc,'Observations',m.notes||'-');signatures(doc,['Technicien / Prestataire','Responsable SOI','Visa de la Direction']);doc.end();}
