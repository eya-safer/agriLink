# AgriLink — PDF Analyzer

## 1. Où placer ce dossier ?

Copiez le contenu de cette archive dans le dossier racine `projet_TP_Agriculture/`.

L'arborescence attendue :

```text
projet_TP_Agriculture/
├── .env
├── requirements.txt
├── scripts/
│   └── analyze_pdfs.py
└── rag/
    └── documents/
        └── agricultural_knowledge_base/
            ├── PDF/
            └── metadata/
```

Placez tous vos PDF dans `rag/documents/agricultural_knowledge_base/PDF/`.
Les sous-dossiers sont également parcourus.

## 2. Installation

Dans le terminal VS Code, à la racine du projet :

```bash
python -m venv .venv
```

Windows PowerShell :
```powershell
.venv\Scripts\Activate.ps1
```

macOS / Linux :
```bash
source .venv/bin/activate
```

Puis :

```bash
pip install -r requirements.txt
```

## 3. Activer l'analyse IA (facultatif mais recommandé)

Copiez `.env.example` vers `.env`, puis ajoutez votre clé API :

```env
OPENAI_API_KEY=votre_cle_api
OPENAI_MODEL=gpt-4o-mini
```

Ne partagez jamais votre clé API et ne la placez jamais dans Git.
Sans clé, le script fonctionne avec une classification locale par mots-clés, moins précise.

## 4. Tester d'abord sur 5 PDF

```bash
python scripts/analyze_pdfs.py --limit 5
```

Sans utiliser l'IA :
```bash
python scripts/analyze_pdfs.py --limit 5 --no-ai
```

## 5. Analyser tous les PDF

```bash
python scripts/analyze_pdfs.py
```

Pour forcer la réanalyse des documents déjà présents :
```bash
python scripts/analyze_pdfs.py --force
```

## 6. Fichiers générés

- `rag/documents/agricultural_knowledge_base/metadata/documents_catalog.json` : catalogue global des documents.
- `rag/documents/agricultural_knowledge_base/metadata/extracted_text/` : texte extrait de chaque PDF, conservé par page.

## 7. Limites importantes

- Un PDF scanné peut nécessiter un OCR. Le script le signale si presque aucun texte n'est extrait.
- L'IA analyse un échantillon du début, du milieu et de la fin du document : pour un document très long ou très hétérogène, les thèmes peuvent être incomplets. Vérifiez les résultats avant l'indexation.
- Les métadonnées pays/cultures ne sont remplies que si elles sont identifiables dans l'extrait.
- Ce script prépare les documents ; il ne crée pas encore les chunks finaux, les embeddings ni les index MongoDB.
- Le texte extrait est enregistré localement. Respectez les licences et conditions de diffusion des documents.
