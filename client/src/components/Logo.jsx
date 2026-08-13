import React from 'react';

export default function Logo({ grand = false }) {
  return <div className={`embleme ${grand ? 'grand' : ''}`}>
    <img src="/logo-soi-tresor.png" alt="Logo SOI Trésor Madagascar" />
  </div>;
}
