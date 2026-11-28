
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from dotenv import load_dotenv
from google import genai

load_dotenv(PROJECT_ROOT / ".env", override=True)

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise RuntimeError("GEMINI_API_KEY introuvable dans .env")

client = genai.Client(api_key=api_key)

print("=" * 65)
print("MODELES GEMINI DISPONIBLES")
print("=" * 65)

count = 0

for model in client.models.list():
    name = model.name or ""
    actions = model.supported_actions or []

    if "gemini-3" in name.lower():
        print(f"\nModèle : {name}")
        print(f"Actions : {actions}")

        if "generateContent" in actions:
            print("Statut : COMPATIBLE avec generateContent")
        else:
            print("Statut : NON COMPATIBLE avec generateContent")

        count += 1

print("\n" + "=" * 65)
print(f"Nombre de modèles Gemini 3 trouvés : {count}")
print("=" * 65)
