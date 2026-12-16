# Guarda las 10 mejores candidatas del modelo para cada caso (entreno, examen y trampas) para probar jueces sin recalcular.
import sys, json, numpy as np; sys.path.insert(0, "/tmp/claude-0/modelo/codigo")
from fg_examen import d, limpio, cat_txt, cat_ean, M
from sentence_transformers import SentenceTransformer
mo = SentenceTransformer("/tmp/claude-0/modelo/e5-fg", device="cpu"); mo.max_seq_length = 64
C = mo.encode(["passage: " + x for x in cat_txt], batch_size=32, normalize_embeddings=True)
out = {}
rest = [p for p in json.load(open(M + "datos.json"))["entreno"]]
for nombre, lista, eans in [("examen", d["examen"], [p[3] for p in d["examen"]]), ("ausentes", d["ausentes"], [None]*len(d["ausentes"])), ("entreno", d["entreno"][:1500], [p[3] for p in d["entreno"][:1500]])]:
    q = [limpio(p[1] + " " + (p[2] or "")) for p in lista]
    Q = mo.encode(["query: " + x for x in q], batch_size=32, normalize_embeddings=True)
    S = Q @ C.T; top = np.argsort(-S, axis=1)[:, :10]
    out[nombre] = [{"q": q[i], "ean": eans[i], "c": [[cat_ean[j], cat_txt[j], float(S[i, j])] for j in top[i]]} for i in range(len(q))]
json.dump(out, open(M + "top10.json", "w"), ensure_ascii=False); print("ok", flush=True)
