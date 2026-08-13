import React from 'react';
import { X } from 'lucide-react';

export default function ModalOperation({ titre, sousTitre, fermer, soumettre, children, bouton='Enregistrer' }) {
  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&fermer()}>
    <form className="modal modal-operation" onSubmit={soumettre}>
      <div className="modal-titre"><div><h2>{titre}</h2><p>{sousTitre}</p></div><button type="button" className="icone" onClick={fermer}><X/></button></div>
      <div className="grille-form">{children}</div>
      <div className="modal-actions"><button type="button" className="secondaire" onClick={fermer}>Annuler</button>{bouton&&<button className="primaire">{bouton}</button>}</div>
    </form>
  </div>;
}
