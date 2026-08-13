import React from 'react';
import { Bell, Menu, Moon, Sun, LogOut } from 'lucide-react';

const descriptions = {
  'Tableau de bord': 'Vue d’ensemble du parc informatique',
  'Matériels': 'Registre complet des équipements',
  'Affectations': 'Mouvements et bénéficiaires',
  'Maintenance': 'Suivi des interventions techniques',
  'Employés SOI': 'Agents du service et responsabilités',
  'Demandes': 'Demandes reçues des employés',
  'Mes demandes': 'Suivi de mes demandes',
  'Archives': 'Dossiers clôturés et documents à signer',
  'Rapports': 'Indicateurs et exports',
  'Paramètres': 'Configuration de l’application',
  'Mon profil': 'Informations et sécurité du compte administrateur'
};

export default function Header({ sombre, basculer, ouvrir, page, notifications = 0, ouvrirDemandes, deconnecter, estAdmin }) {
  return <header><button className="icone mobile" onClick={ouvrir}><Menu /></button><div className="titre"><h1>{page}</h1><p>{descriptions[page]}</p></div><div className="actions"><button className="icone" onClick={basculer}>{sombre ? <Sun /> : <Moon />}</button>{estAdmin && <button className="icone notification" onClick={ouvrirDemandes}><Bell />{notifications > 0 && <i />}{notifications > 0 && <b>{notifications}</b>}</button>}<button className="icone logout-header" title="Se déconnecter" onClick={deconnecter}><LogOut /></button></div></header>;
}
