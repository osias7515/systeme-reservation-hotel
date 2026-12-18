# ReHo — Hôtel boutique à Cotonou

Système de réservation complet pour un hôtel boutique : site public, espace
d’administration et envoi automatique d’un ticket de séjour par e-mail après
chaque réservation.

- **Adresse** : Boulevard de la Marina, Cotonou, Bénin
- **Téléphone** : +229 21 30 12 40
- **E-mail** : bonjour@reho.bj
- **Fuseau** : GMT+1

## Organisation

```text
maison-alize/
├── README.md     ce fichier
├── code/         tout le code du site
│   ├── api/      API NestJS — http://localhost:3001/api
│   └── web/      site React + Vite — http://localhost:5173
└── documents/    ce qui n’est pas du code
    ├── Dossier-ReHo-Presentation.docx   dossier de soutenance (30 pages)
    ├── Inventaire-ReHo.docx             inventaire dossier par dossier
    ├── Documentation-ReHo.html / .pdf   documentation technique
    ├── captures-interface/              8 captures d’écran
    ├── captures-code/                   8 captures de code
    └── outils/                          scripts de production des documents
```

## Stack

| Partie        | Technologies                                                        |
| ------------- | ------------------------------------------------------------------- |
| API           | NestJS 11, TypeORM, SQLite (better-sqlite3) ou PostgreSQL, JWT       |
| Site & admin  | React 19, Vite, TypeScript, Tailwind CSS, Motion, react-day-picker   |
| E-mail        | Nodemailer (SMTP réel ou mode aperçu local)                         |

## Démarrage

```bash
# API
cd code\api
npm install
Copy-Item .env.example .env # PowerShell ; bash : cp .env.example .env
npm run start:dev           # http://localhost:3001/api

# Site (second terminal)
cd code\web
npm install
npm run dev                 # http://localhost:5173
```

La base SQLite est créée dans `code/api/data/hotel.sqlite` au premier lancement.
Un jeu de démonstration est inséré si la base est vide.

## Comptes

| Rôle          | E-mail               | Mot de passe    |
| ------------- | -------------------- | --------------- |
| Administration | `admin@reho.bj`      | `admin1234`     |
| Réception      | `reception@reho.bj`  | `reception1234` |

Ces comptes ne sont plus affichés sur la page de connexion publique. Changez les
mots de passe avant toute mise en production.

## Envoi du ticket par e-mail

Après chaque réservation (site public ou admin), l’API :

1. crée la réservation dans une transaction ;
2. génère un ticket HTML et un fichier calendrier `.ics` ;
3. l’envoie au client par SMTP ;
4. renvoie le statut d’envoi dans le champ `ticket` de la réponse.

La réservation reste créée même si l’e-mail échoue.

### Mode aperçu (sans SMTP)

Si `SMTP_HOST` est vide, aucun e-mail n’est réellement expédié : le ticket est
écrit dans `code/api/data/outbox` (`<référence>-<horodatage>.html` et `.ics`). Ouvrez
le fichier `.html` dans un navigateur pour le prévisualiser ou l’imprimer.

### Envoi réel

Renseignez `code/api/.env` :

```env
SMTP_HOST=smtp.exemple.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=reservation@reho.bj
SMTP_PASS=mot-de-passe-application
MAIL_FROM="ReHo <reservation@reho.bj>"
PUBLIC_WEB_URL=https://reho.bj
PUBLIC_API_URL=https://api.reho.bj/api
```

Exemples de fournisseurs :

- **Brevo** : `smtp-relay.brevo.com`, port `587`
- **Gmail** : `smtp.gmail.com`, port `465` (`SMTP_SECURE=true`) avec un mot de
  passe d’application
- **OVH** : `ssl0.ovh.net`, port `465` (`SMTP_SECURE=true`)

Redémarrez l’API après modification du fichier `.env`.

Le ticket est aussi accessible en ligne et imprimable :
`GET /api/bookings/:id/ticket?email=<email-du-client>`.

## API

| Méthode | Route                              | Accès      | Rôle                          |
| ------- | ---------------------------------- | ---------- | ----------------------------- |
| `POST`  | `/api/auth/login`                  | public     | Connexion, renvoie un JWT     |
| `GET`   | `/api/rooms`                       | public     | Chambres visibles             |
| `GET`   | `/api/availability`                | public     | Disponibilités par dates      |
| `POST`  | `/api/bookings/public`             | public     | Créer une réservation         |
| `GET`   | `/api/bookings/:id/ticket`         | public*    | Ticket HTML imprimable        |
| `POST`  | `/api/bookings/:id/ticket`         | JWT        | Renvoyer le ticket            |
| `GET`   | `/api/bookings`                    | JWT        | Lister les réservations       |
| `POST`  | `/api/bookings`                    | JWT        | Créer une réservation (admin) |
| `PATCH` | `/api/bookings/:id`                | JWT        | Modifier une réservation      |
| `GET`   | `/api/bookings/planning`           | JWT        | Planning sur une période      |
| `GET`   | `/api/dashboard/stats`             | JWT        | Indicateurs du tableau de bord|

\* Le ticket public exige l’e-mail du client en paramètre `email`.

### Anti-double-réservation

Côté serveur, deux séjours entrent en conflit si :

```text
nouvelle arrivée < départ existant  ET  nouveau départ > arrivée existante
```

Les réservations annulées sont ignorées. Un départ et une arrivée le même jour
sont autorisés (la chambre peut être relouée le soir même).

## Arborescence

```text
code/
  api/
    src/
      auth/          JWT, rôles, garde
      bookings/      réservations, conflits, ticket
      clients/       fiches clients
      rooms/         chambres et catégories
      availability/  disponibilités
      dashboard/     indicateurs
      mail/          transport SMTP, template HTML, ICS
      seed/          jeu de démonstration
    data/            base SQLite et outbox des tickets
  web/
    src/
      pages/         site public et écrans admin
      components/    mise en page, UI, animations
      lib/           client API, types, formats
documents/
  outils/            make-docx.py, make-inventory-docx.py,
                     code-shots.mjs, shot.mjs, print-pdf.mjs
```

## Documents

Le dossier `documents/` rassemble tout ce qui n’est pas du code : les documents
livrables, les captures d’écran et les scripts qui les produisent.

```bash
python documents\outils\make-docx.py            # dossier de soutenance
python documents\outils\make-inventory-docx.py  # inventaire du projet
node documents\outils\code-shots.mjs            # captures de code
node documents\outils\print-pdf.mjs documents/Documentation-ReHo.html documents/Documentation-ReHo.pdf
```

`documents/Inventaire-ReHo.docx` décrit chaque dossier et chaque fichier du
dépôt, images comprises.

## Migration de marque

Le script `code/api/migrate-reho.cjs` renomme les comptes, les catégories, les
chambres, les visuels et les références `ALZ-` → `RHO-` sans supprimer les
réservations existantes. Il crée une sauvegarde
`code/api/data/hotel.backup-<horodatage>.sqlite` avant modification.

```bash
cd code\api
node migrate-reho.cjs
```

## Production

```bash
cd code\api && npm run build && npm run start:prod
cd code\web && npm run build        # fichiers statiques dans code/web/dist
```

Servez `code/web/dist` derrière un reverse proxy et faites pointer `/api` vers l’API
NestJS. Pensez à définir un `JWT_SECRET` fort, un SMTP réel et des sauvegardes
régulières de `code/api/data/hotel.sqlite`.
