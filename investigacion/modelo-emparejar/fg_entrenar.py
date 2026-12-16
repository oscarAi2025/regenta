# e5-small especializado con parejas reales Pasteur↔Axa (sin el examen) y negativos difíciles («casi iguales»).
import json, sys, random, numpy as np
sys.path.insert(0, "/tmp/claude-0/modelo/codigo")
from fg_examen import d, limpio, cat_txt, cat_ean
from model2vec import StaticModel
from sentence_transformers import SentenceTransformer, losses, InputExample
from torch.utils.data import DataLoader
random.seed(5)
ix = {e: i for i, e in enumerate(cat_ean)}
tr = [(limpio(p[1] + " " + (p[2] or "")), ix[p[3]]) for p in d["entreno"]]
st = StaticModel.from_pretrained("minishlab/potion-multilingual-128M", force_download=False)
C = st.encode(cat_txt); C /= np.linalg.norm(C, axis=1, keepdims=True)
Q = st.encode([t for t, _ in tr]); Q /= np.linalg.norm(Q, axis=1, keepdims=True)
top = np.argsort(-(Q @ C.T), axis=1)[:, :10]
ej = []
for (t, j), cand in zip(tr, top):
    negs = [k for k in cand if k != j][:3]
    for k in negs[:2]: ej.append(InputExample(texts=["query: " + t, "passage: " + cat_txt[j], "passage: " + cat_txt[k]]))
del st, C, Q; import gc; gc.collect()
m = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu"); m.max_seq_length = 64
m.fit(train_objectives=[(DataLoader(ej, shuffle=True, batch_size=16), losses.MultipleNegativesRankingLoss(m))], epochs=1, warmup_steps=30, show_progress_bar=False)
m.save("/tmp/claude-0/modelo/e5-fg"); print("listo", len(ej), "ejemplos", flush=True)
