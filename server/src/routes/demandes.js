import{Router}from'express';import*as service from'../services/demandeService.js';import{authentifier,exigerAdmin}from'../middleware/auth.js';
export const demandesRouter=Router();demandesRouter.use(authentifier);
demandesRouter.get('/catalogue',async(q,r,n)=>{try{r.json(await service.catalogue())}catch(e){n(e)}});
demandesRouter.get('/mes-equipements',async(q,r,n)=>{try{r.json(await service.equipementsEmploye(q.utilisateur))}catch(e){n(e)}});
demandesRouter.get('/notifications/liste',exigerAdmin,async(q,r,n)=>{try{r.json(await service.listerNotifications(q.utilisateur))}catch(e){n(e)}});
demandesRouter.patch('/notifications/lire',exigerAdmin,async(q,r,n)=>{try{await service.marquerLues(q.utilisateur);r.status(204).end()}catch(e){n(e)}});
demandesRouter.get('/',async(q,r,n)=>{try{r.json(await service.lister(q.utilisateur))}catch(e){n(e)}});
demandesRouter.post('/',async(q,r,n)=>{try{r.status(201).json(await service.creer(q.utilisateur,q.body))}catch(e){n(e)}});
demandesRouter.patch('/:id',exigerAdmin,async(q,r,n)=>{try{const d=await service.traiter(q.utilisateur,q.params.id,q.body);d?r.json(d):r.status(404).json({message:'Demande introuvable.'})}catch(e){n(e)}});
