import React from 'react';

export default function StatCard({ titre, valeur, note, icone: Icon, couleur }) {
  return <article className="stat"><div className={`stat-icone ${couleur}`}><Icon/></div><div><span>{titre}</span><strong>{valeur}</strong><small>{note}</small></div></article>;
}
