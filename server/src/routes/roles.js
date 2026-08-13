import {Router} from 'express';import * as service from '../services/employeService.js';
export const rolesRouter=Router();
rolesRouter.get('/',async(_q,r,n)=>{try{r.json(await service.listerRoles())}catch(e){n(e)}});
rolesRouter.post('/',async(q,r,n)=>{try{r.status(201).json(await service.creerRole(q.body))}catch(e){n(e)}});
rolesRouter.put('/:id',async(q,r,n)=>{try{const x=await service.modifierRole(q.params.id,q.body);x?r.json(x):r.status(404).json({message:'Rôle introuvable.'})}catch(e){n(e)}});
rolesRouter.delete('/:id',async(q,r,n)=>{try{(await service.supprimerRole(q.params.id))?r.status(204).end():r.status(404).json({message:'Rôle introuvable.'})}catch(e){n(e)}});
