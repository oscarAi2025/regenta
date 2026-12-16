# Especializa multilingual-e5-small con textos «estilo factura» generados por reglas a partir del catálogo (sin usar el examen).
import json, random, re, sys
sys.path.insert(0, "/tmp/claude-0/modelo/codigo")
from examen import limpio, textos_cat
from sentence_transformers import SentenceTransformer, losses, InputExample
from torch.utils.data import DataLoader
random.seed(1)
QUITA = {"caja", "frasco", "und", "unds", "unidades", "unidad", "x", "de", "con", "por", "sobre", "sobres", "tubo", "blister"}
ABREV = {"tableta": "tab", "tabletas": "tab", "capsula": "cap", "capsulas": "cap", "suspension": "susp", "jarabe": "jbe",
         "crema": "crem", "solucion": "sol", "inyectable": "iny", "gotas": "gts", "ampolla": "amp", "unguento": "ung"}
def variante(t):
    w = t.split()
    w = [x for x in w if x not in QUITA or random.random() < 0.3]
    w = [ABREV.get(x, x) if random.random() < 0.4 else x for x in w]
    s = " ".join(w); s = re.sub(r"\bx (\d+)", r"x\1", s)
    if random.random() < 0.3 and len(w) > 3: w = s.split(); i = random.randrange(1, len(w)); w.insert(0, w.pop(i)); s = " ".join(w)
    if random.random() < 0.3: s = re.sub(r"\b(\d+)(mg|ml|g)\b", lambda m: m.group(1) + " " + m.group(2), s)
    if random.random() < 0.2 and len(s.split()) > 4: s = " ".join(s.split()[:-1])
    return s
ej = [InputExample(texts=["query: " + variante(t), "passage: " + t]) for t in textos_cat for _ in range(4)]
m = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu")
dl = DataLoader(ej, shuffle=True, batch_size=32)
m.fit(train_objectives=[(dl, losses.MultipleNegativesRankingLoss(m))], epochs=1, warmup_steps=20, show_progress_bar=False)
m.save("/tmp/claude-0/modelo/e5-farmacia")
print("listo", len(ej), "ejemplos")
