import React from 'react';
import { LayoutDashboard, Package, ArrowLeftRight, Wrench, BarChart3, Settings, X, UsersRound, ClipboardList, LogOut, UserCog, Archive } from 'lucide-react';
import Logo from './Logo';

const menusAdmin = [['Tableau de bord', LayoutDashboard], ['Matériels', Package], ['Affectations', ArrowLeftRight], ['Maintenance', Wrench], ['Employés SOI', UsersRound], ['Demandes', ClipboardList], ['Archives', Archive], ['Rapports', BarChart3], ['Paramètres', Settings], ['Mon profil', UserCog]];
const menusEmploye = [['Mes demandes', ClipboardList]];

export default function Sidebar({ page, setPage, ouvert, fermer, utilisateur, deconnecter }) {
  const menus = utilisateur.type_compte === 'admin' ? menusAdmin : menusEmploye;
  const initiales = `${utilisateur.prenom?.[0] || ''}${utilisateur.nom?.[0] || 'A'}`.toUpperCase();
  return <aside className={`sidebar ${ouvert ? 'ouvert' : ''}`}>
    <div className="marque"><Logo /><div><b>SOI Trésor</b><small>Madagascar</small></div><button className="fermer" onClick={fermer}><X /></button></div>
    <div className="service"><small>DIRECTION</small><strong>Comptabilité Publique</strong><span>Service de l’Organisation de l’Informatique</span></div>
    <nav>{menus.map(([nom, Icon]) => <button key={nom} className={page === nom ? 'actif' : ''} onClick={() => { setPage(nom); fermer(); }}><Icon size={19} />{nom}</button>)}</nav>
    <div className="profil"><div className="avatar">{initiales}</div><div><b>{utilisateur.prenom} {utilisateur.nom}</b><small>{utilisateur.type_compte === 'admin' ? 'Administrateur' : utilisateur.poste}</small></div><button className="deconnexion-mini" title="Se déconnecter" onClick={deconnecter}><LogOut /></button></div>
  </aside>;
}
