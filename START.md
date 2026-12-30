# 🚀 Exam Builder — Démarrage rapide

## Étape 1 — Clé API IA (obligatoire)

Ajoutez votre clé dans le fichier `.env` à la racine. Elle reste sur le serveur et n'est jamais envoyée au navigateur :

1. Allez sur https://console.groq.com
2. Créez un compte gratuit (pas de CB requise)
3. Cliquez sur **API Keys** → **Create API Key**
4. Copiez la clé et collez-la dans `.env`

```
GROQ_API_KEY=gsk_votre_vraie_cle_ici
```

---

## Étape 2 — SQL (si base déjà existante)

Si vous avez déjà une base de données exam_builder avec des données,
exécutez ce SQL pour ajouter les nouvelles colonnes :

```sql
ALTER TABLE exams ADD COLUMN IF NOT EXISTS share_token VARCHAR(36) NULL;

CREATE TABLE IF NOT EXISTS exam_versions (
  id CHAR(36) NOT NULL,
  exam_id CHAR(36) NOT NULL,
  label VARCHAR(200) NOT NULL,
  components LONGTEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);
```

Si c'est une nouvelle installation, ignorez cette étape — les tables sont créées automatiquement.

---

## Étape 3 — Démarrer

```bash
npm run dev
```

L'application sera disponible sur http://localhost:5173

---

## Ce qui est inclus

✅ Dashboard avec recherche, tags/dossiers, duplication d'examens
✅ Éditeur avec Annuler/Rétablir (Ctrl+Z / Ctrl+Y)
✅ Prévisualisation A4 côte à côte en temps réel
✅ Marqueurs de rupture de page A4 dans l'éditeur
✅ Pieds de page automatiques dans le PDF (titre + page X/Y + date)
✅ Export Word (.doc)
✅ Assistant IA (Groq + Llama 4) — Chat, Génération, Validation, Corrigé, Variantes
✅ Partage par lien (lecture seule, sans compte)
✅ Versioning (instantanés nommés, restauration)
✅ Refresh token automatique (plus de déconnexions)
✅ Éditeur d'équations LaTeX visuel avec palette de symboles

---

## Mise en ligne

Un seul service Node suffit : le serveur sert aussi l'interface.

- Installation et build : `npm run install:all && npm run build`
- Démarrage : `npm start`
- Variables : `NODE_ENV=production`, `JWT_SECRET`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true` (MySQL hébergé), `GROQ_API_KEY`

Sur Vercel, `vercel.json` publie l'interface et l'API (`api/index.ts`) ensemble : laissez « Root Directory » vide et ajoutez les mêmes variables au projet.
