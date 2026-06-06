OCULARA est une plateforme full‑stack conçue pour moderniser les cabinets d’ophtalmologie. Elle combine une API FastAPI robuste, une base de données PostgreSQL (et un fallback SQLite pour les tests) ainsi qu’une interface React/Vite réactive. Le projet est structuré en sprints incrémentaux, chaque sprint livrant une fonctionnalité métier prête à l’emploi.

📦 Stack Technique
Layer	Technologie	Pourquoi ?
Backend	FastAPI, Pydantic, SQLAlchemy	API ultra‑rapide, validation forte, ORM performant
Base de données	PostgreSQL (SQLite en mémoire pour les tests)	Fiabilité en production, légèreté pour les tests
Frontend	React + Vite, Tailwind‑CSS (ou CSS vanilla)	SPA moderne, temps de chargement ultra‑rapide
PDF Generation	ReportLab (service pdf_service.py)	Génération de documents médicaux (ordonnances, rapports)
Testing	pytest, FastAPI TestClient	Couverture complète du backend et du flux d’intégration
DevOps	uv (gestion de dépendances), Docker (facultatif)	Environnements reproductibles et légers
🚀 Fonctionnalités (Sprints 1‑5)
Sprint	Fonctionnalité principale	Détails clés
1	Authentification & rôles	Inscription, login JWT, gestion des rôles (ophtalmologue, secrétaire)
2	Agenda patient	Calendrier partagé, réservation en ligne, notifications
3	Gestion patients & dossiers	CRUD patients, historiques de consultations, file d’attente
4	Examens médicaux & appareils	Enregistrement d’examens, import d’appareils, visualisation des résultats
5	Consultation médicale complète	
• Modèles Consultation, Ordonnance, RapportMedical
• Routes FastAPI (/consultations, /documents/ordonnance, /documents/rapport)
• Génération PDF (ReportLab)
• Facturation (Facture, LigneFacture) avec suivi de paiement
• Dashboard séparé pour l’ophtalmologue et le secrétaire
• Tests d’intégration couvrant le flux complet (consultation → ordonnance → facturation)
🛠️ Installation et Démarrage Rapide
⚠️ Prérequis : Python 3.10+, Git, Node ≥ 18

bash
# 1️⃣ Cloner le repo
git clone https://github.com/Marouanebakrim/OCULARA.git
cd OCULARA
# 2️⃣ Backend (venv + dépendances)
python -m venv .venv
.\.venv\Scripts\activate          # ./.venv/bin/activate on macOS/Linux
pip install uv
uv pip install -r requirements.txt
# 3️⃣ Frontend
cd frontend
npm install
npm run dev      # Vite dev server (http://localhost:5173)
# 4️⃣ DB (development)
cp .env.example .env
# Ajustez DATABASE_URL dans .env → postgresql://user:pwd@localhost/oculara
alembic upgrade head   # crée les tables
# 5️⃣ Lancez l'API
cd ../backend
uvicorn app.main:app --reload   # http://localhost:8000
# 6️⃣ Tests
pytest -q
Le projet supporte aussi un Docker Compose (dans le dossier docker/) pour le lancer en un seul docker compose up --build.

📚 Utilisation
Secrétaire :

Accéder au tableau de bord SecretaireDashboard → créer factures, enregistrer paiements, consulter l’historique.
Générer les PDF des factures via le bouton « Télécharger ».
Ophtalmologue :

Tableau de bord OphthalmologistDashboard → créer consultations, prescriptions, rapports médicaux.
Tous les documents sont automatiquement convertis en PDF et stockés côté serveur.
Patient (portail) :

Visualiser son agenda, télécharger ses ordonnances et factures, payer en ligne (future intégration paiement).
🤝 Contribuer
Fork le projet.
Créez une branche feature (git checkout -b feature/nom).
Commit vos changements avec un message clair.
Push la branche et ouvrez une Pull Request.
Assurez‑vous que le CI passe (pytest + linting) avant le merge.
Guide de contribution – voir CONTRIBUTING.md pour les conventions de code, les tests et le format des commits.

📄 Licence
Ce projet est distribué sous licence MIT – vous êtes libre de modifier, redistribuer et utiliser le code, même à des fins commerciales, tant que le texte de licence est conservé.

🔗 Liens Utiles
Documentation API : http://localhost:8000/docs (Swagger UI)
Roadmap : Issues & Milestones du repo GitHub
Demo (optionnel) : un Docker compose incluant une DB PostgreSQL pré‑remplie avec des données de démonstration
Ready to modernize your eye‑clinic workflow? Clone, run, and start delivering next‑level patient care with OCULARA.
