import { trouverSession } from '../services/authService.js';
export function authentifier(req,res,next){const token=req.headers.authorization?.replace(/^Bearer\s+/,'');const utilisateur=trouverSession(token);if(!utilisateur)return res.status(401).json({message:'Session absente ou expirée.'});req.utilisateur=utilisateur;req.token=token;next();}
export function exigerAdmin(req,res,next){if(req.utilisateur?.type_compte!=='admin')return res.status(403).json({message:'Accès réservé à l’administrateur.'});next();}
