CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS materiels (
  id SERIAL PRIMARY KEY,
  reference VARCHAR(50) UNIQUE NOT NULL,
  designation VARCHAR(150) NOT NULL,
  categorie VARCHAR(100) NOT NULL,
  marque VARCHAR(100),
  modele VARCHAR(100),
  numero_serie VARCHAR(100),
  statut VARCHAR(30) NOT NULL DEFAULT 'Disponible'
    CHECK (statut IN ('Disponible', 'Affecté', 'En maintenance', 'Réformé')),
  localisation VARCHAR(150),
  beneficiaire VARCHAR(150),
  date_acquisition DATE,
  valeur NUMERIC(14, 2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_materiels_statut ON materiels(statut);
CREATE INDEX IF NOT EXISTS idx_materiels_categorie ON materiels(categorie);

CREATE TABLE IF NOT EXISTS affectations (
  id SERIAL PRIMARY KEY,
  materiel_id INTEGER NOT NULL REFERENCES materiels(id) ON DELETE RESTRICT,
  beneficiaire VARCHAR(150) NOT NULL,
  service VARCHAR(150) NOT NULL,
  localisation VARCHAR(150),
  date_affectation DATE NOT NULL DEFAULT CURRENT_DATE,
  date_restitution DATE,
  statut VARCHAR(30) NOT NULL DEFAULT 'En cours'
    CHECK (statut IN ('En cours', 'Restituée')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenances (
  id SERIAL PRIMARY KEY,
  materiel_id INTEGER NOT NULL REFERENCES materiels(id) ON DELETE RESTRICT,
  type VARCHAR(50) NOT NULL DEFAULT 'Corrective',
  description TEXT NOT NULL,
  prestataire VARCHAR(150),
  date_debut DATE NOT NULL DEFAULT CURRENT_DATE,
  date_fin DATE,
  cout NUMERIC(14, 2) DEFAULT 0,
  statut VARCHAR(30) NOT NULL DEFAULT 'En cours'
    CHECK (statut IN ('Planifiée', 'En cours', 'Terminée')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parametres (
  cle VARCHAR(80) PRIMARY KEY,
  valeur TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employes (
  id SERIAL PRIMARY KEY,
  matricule VARCHAR(50) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100),
  email VARCHAR(150),
  telephone VARCHAR(50),
  poste VARCHAR(150) NOT NULL,
  role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
  actif BOOLEAN NOT NULL DEFAULT TRUE,
  date_arrivee DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS utilisateurs (
  id SERIAL PRIMARY KEY,
  employe_id INTEGER UNIQUE REFERENCES employes(id) ON DELETE CASCADE,
  nom_utilisateur VARCHAR(80) UNIQUE NOT NULL,
  mot_de_passe_hash TEXT NOT NULL,
  type_compte VARCHAR(20) NOT NULL DEFAULT 'employe'
    CHECK (type_compte IN ('admin', 'employe')),
  actif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS nom VARCHAR(100);
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS prenom VARCHAR(100);
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS email VARCHAR(150);
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS telephone VARCHAR(50);

CREATE TABLE IF NOT EXISTS demandes (
  id SERIAL PRIMARY KEY,
  employe_id INTEGER NOT NULL REFERENCES employes(id) ON DELETE RESTRICT,
  type VARCHAR(30) NOT NULL CHECK (type IN ('Matériel', 'Maintenance')),
  materiel_id INTEGER REFERENCES materiels(id) ON DELETE RESTRICT,
  quantite INTEGER NOT NULL DEFAULT 1,
  objet VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'En attente'
    CHECK (statut IN ('En attente', 'Approuvée', 'Refusée', 'Traitée')),
  reponse_admin TEXT,
  traite_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_traitement TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inscriptions (
  id SERIAL PRIMARY KEY,
  matricule VARCHAR(50) NOT NULL,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100),
  email VARCHAR(150),
  telephone VARCHAR(50),
  poste VARCHAR(150) NOT NULL,
  role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
  nom_utilisateur VARCHAR(80) NOT NULL,
  mot_de_passe_hash TEXT NOT NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'En attente'
    CHECK (statut IN ('En attente', 'Approuvée', 'Refusée')),
  reponse_admin TEXT,
  traite_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_traitement TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE inscriptions ADD COLUMN IF NOT EXISTS role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE CASCADE,
  demande_id INTEGER REFERENCES demandes(id) ON DELETE CASCADE,
  inscription_id INTEGER REFERENCES inscriptions(id) ON DELETE CASCADE,
  titre VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  lu BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS inscription_id INTEGER REFERENCES inscriptions(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_demandes_employe ON demandes(employe_id);
CREATE INDEX IF NOT EXISTS idx_demandes_statut ON demandes(statut);
CREATE INDEX IF NOT EXISTS idx_notifications_utilisateur ON notifications(utilisateur_id,lu);
CREATE INDEX IF NOT EXISTS idx_inscriptions_statut ON inscriptions(statut);

-- Évolution du modèle vers une gestion de stock au dépôt.
ALTER TABLE materiels ADD COLUMN IF NOT EXISTS quantite_total INTEGER NOT NULL DEFAULT 1;
ALTER TABLE materiels ADD COLUMN IF NOT EXISTS quantite_disponible INTEGER NOT NULL DEFAULT 1;
ALTER TABLE materiels ALTER COLUMN localisation SET DEFAULT 'Dépôt SOI';
ALTER TABLE affectations ADD COLUMN IF NOT EXISTS employe_id INTEGER REFERENCES employes(id) ON DELETE RESTRICT;
ALTER TABLE affectations ADD COLUMN IF NOT EXISTS quantite INTEGER NOT NULL DEFAULT 1;

UPDATE materiels SET localisation='Dépôt SOI' WHERE localisation IS NULL OR localisation='';

-- Un matériel sans mouvement actif reste intégralement au dépôt, sans bénéficiaire.
UPDATE materiels m SET
  statut='Disponible', localisation='Dépôt SOI', beneficiaire=NULL,
  quantite_disponible=quantite_total
WHERE NOT EXISTS (
  SELECT 1 FROM affectations a WHERE a.materiel_id=m.id AND a.statut='En cours'
) AND NOT EXISTS (
  SELECT 1 FROM maintenances x WHERE x.materiel_id=m.id AND x.statut<>'Terminée'
);

CREATE INDEX IF NOT EXISTS idx_affectations_materiel ON affectations(materiel_id);
CREATE INDEX IF NOT EXISTS idx_maintenances_materiel ON maintenances(materiel_id);

INSERT INTO parametres (cle, valeur) VALUES
('organisation', 'Direction de la Comptabilité Publique'),
('service', 'Service de l’Organisation de l’Informatique'),
('prefixe_reference', 'DCP'),
('seuil_alerte', '5')
ON CONFLICT (cle) DO NOTHING;

INSERT INTO roles (nom, description, permissions) VALUES
('Chef de service', 'Supervision du SOI et validation des opérations', '["administration", "validation", "rapports"]'),
('Administrateur système', 'Administration technique de l’application et du parc', '["materiels", "affectations", "maintenance", "employes", "parametres"]'),
('Gestionnaire du parc', 'Gestion quotidienne des équipements et mouvements', '["materiels", "affectations", "maintenance", "rapports"]'),
('Technicien informatique', 'Prise en charge des interventions techniques', '["materiels", "maintenance"]'),
('Consultation', 'Accès en lecture aux informations du parc', '["lecture"]')
ON CONFLICT (nom) DO NOTHING;

INSERT INTO materiels (reference, designation, categorie, marque, modele, numero_serie, statut, localisation, beneficiaire, date_acquisition, valeur)
VALUES
('DCP-INFO-001', 'Ordinateur portable', 'Informatique', 'Lenovo', 'ThinkPad E14', 'PF4A1021', 'Disponible', 'Dépôt SOI', NULL, '2025-03-15', 4200000),
('DCP-IMP-014', 'Imprimante laser', 'Impression', 'HP', 'LaserJet Pro 4003', 'VNBR22041', 'Disponible', 'Dépôt SOI', NULL, '2025-05-02', 1800000),
('DCP-RES-006', 'Switch réseau 24 ports', 'Réseau', 'Cisco', 'CBS250', 'DNI291003', 'Disponible', 'Dépôt SOI', NULL, '2024-11-10', 3100000)
ON CONFLICT (reference) DO NOTHING;
