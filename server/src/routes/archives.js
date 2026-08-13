import{Router}from'express';import*as service from'../services/archiveService.js';
export const archivesRouter=Router();
archivesRouter.get('/',async(q,r,n)=>{try{r.json(await service.listerArchives(q.utilisateur))}catch(e){n(e)}});
archivesRouter.get('/demandes/:id/pdf',async(q,r,n)=>{try{const d=await service.obtenirDemande(q.params.id);if(!d)return r.status(404).json({message:'Demande archivée introuvable.'});r.setHeader('Content-Type','application/pdf');r.setHeader('Content-Disposition',`inline; filename="demande-${d.id}.pdf"`);service.pdfDemande(d,r)}catch(e){n(e)}});
archivesRouter.get('/maintenances/:id/pdf',async(q,r,n)=>{try{const m=await service.obtenirMaintenance(q.params.id);if(!m)return r.status(404).json({message:'Maintenance archivée introuvable.'});r.setHeader('Content-Type','application/pdf');r.setHeader('Content-Disposition',`inline; filename="maintenance-${m.id}.pdf"`);service.pdfMaintenance(m,r)}catch(e){n(e)}});
