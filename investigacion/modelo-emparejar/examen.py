# Examen de modelos de significado: texto de factura -> producto del catálogo de Farmagenéricos.
import json, re, sys, unicodedata, random, numpy as np
D = "/tmp/claude-0/modelo/datos/"
pares = json.load(open(D + "pares.json")); cat = json.load(open(D + "catalogo.json"))
base = {f["texto"]: f["res"] for f in json.load(open(D + "base-resultado.json"))}
def limpio(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"(\d)[.,](\d)", r"\1\2", s); s = re.sub(r"(\d+)\s*(mg|ml|g|gr|mcg|ui|%)\b", r"\1\2", s)
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9%ñ ]", " ", s)).strip()
ids = [c[0] for c in cat]; textos_cat = [limpio(c[1] + " " + (c[2] or "")) for c in cat]
idx = {i: k for k, i in enumerate(ids)}
def examinar(nombre, emb_q, emb_c):
    q = emb_q([limpio(p[0]) for p in pares]); C = emb_c(textos_cat)
    q = q / np.linalg.norm(q, axis=1, keepdims=True); C = C / np.linalg.norm(C, axis=1, keepdims=True)
    S = q @ C.T; orden = np.argsort(-S, axis=1)
    ok1 = np.array([ids[orden[i, 0]] == p[1] for i, p in enumerate(pares)])
    ok4 = np.array([p[1] in [ids[j] for j in orden[i, :4]] for i, p in enumerate(pares)])
    margen = np.array([S[i, orden[i, 0]] - S[i, orden[i, 1]] for i in range(len(pares))])
    # Umbral de «acepto solo» calibrado en una mitad y medido en la otra (error ≤ 0,5 %).
    rnd = np.random.RandomState(7); m = rnd.rand(len(pares)) < 0.5; cob = []; err = []
    for a, b in [(m, ~m), (~m, m)]:
        th = next((t for t in np.sort(margen[a]) if (~ok1[a & (margen >= t)]).mean() <= 0.005), 9)
        sel = b & (margen >= th); cob.append(sel.sum() / b.sum()); err.append((~ok1[sel]).sum() / max(1, sel.sum()))
    # Combinado: la regla actual decide lo que ya acepta sola; el modelo propone en el resto.
    resto = np.array([base[p[0]] in ("sugerido", "nada") for p in pares])
    print(f"{nombre:38s} top1 {ok1.mean():.1%}  top4 {ok4.mean():.1%}  solo-sin-revisar {np.mean(cob):.1%} (error {np.mean(err):.2%})  "
          f"| casos que hoy van a mano: {resto.sum()}, el modelo acierta a la primera {ok1[resto].sum()} y entre 4 {ok4[resto].sum()}")
    return S
if __name__ == "__main__":
    for nombre in sys.argv[1:]:
        if nombre.startswith("m2v:"):
            from model2vec import StaticModel; m = StaticModel.from_pretrained(nombre[4:])
            examinar(nombre, m.encode, m.encode)
        else:
            from sentence_transformers import SentenceTransformer; m = SentenceTransformer(nombre, device="cpu")
            pq, pc = ("query: ", "passage: ") if "e5" in nombre else ("", "")
            examinar(nombre, lambda t: m.encode([pq + x for x in t], batch_size=64), lambda t: m.encode([pc + x for x in t], batch_size=64))
