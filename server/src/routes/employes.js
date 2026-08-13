import {Router} from 'express';import * as service from '../services/employeService.js';import{reinitialiserMotDePasseEmploye}from'../services/authService.js';
export const employesRouter=Router();
employesRouter.get('/',async(_q,r,n)=>{try{r.json(await service.listerEmployes())}catch(e){n(e)}});
employesRouter.post('/',(_q,r)=>r.status(403).json({message:'Les employés sont créés uniquement après approbation de leur demande de compte.'}));
employesRouter.put('/:id',async(q,r,n)=>{try{const x=await service.modifierEmploye(q.params.id,q.body);x?r.json(x):r.status(404).json({message:'Employé introuvable.'})}catch(e){n(e)}});
employesRouter.delete('/:id',async(q,r,n)=>{try{(await service.supprimerEmploye(q.params.id))?r.status(204).end():r.status(404).json({message:'Employé introuvable.'})}catch(e){n(e)}});
employesRouter.put('/:id/mot-de-passe',async(q,r,n)=>{try{(await reinitialiserMotDePasseEmploye(q.params.id,q.body.nouveau))?r.json({message:'Mot de passe réinitialisé.'}):r.status(404).json({message:'Compte employé introuvable.'})}catch(e){n(e)}});
