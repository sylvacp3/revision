import { Router } from 'express'; import * as service from '../services/affectationService.js'; import { confirmerMotDePasse } from '../services/authService.js';
export const affectationsRouter=Router();
affectationsRouter.get('/',async(_q,r,n)=>{try{r.json(await service.lister())}catch(e){n(e)}});
affectationsRouter.post('/',async(q,r,n)=>{try{r.status(201).json(await service.creer(q.body))}catch(e){n(e)}});
affectationsRouter.patch('/:id/restituer',async(q,r,n)=>{try{if(!(await confirmerMotDePasse(q.utilisateur.id,q.body.mot_de_passe)))return r.status(403).json({message:'Mot de passe administrateur incorrect.'});const x=await service.restituer(q.params.id);x?r.json(x):r.status(404).json({message:'Affectation active introuvable.'})}catch(e){n(e)}});
