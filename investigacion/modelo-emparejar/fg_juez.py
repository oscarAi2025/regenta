# Juez: ¿la candidata nº1 es el mismo producto? Rasgos simples (similitud, margen, cifras, presentación) + regresión logística.
import json, re, numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
M = "/tmp/claude-0/modelo/fg/"; T = json.load(open(M + "top10.json"))
num = lambda s: set(re.findall(r"\d+(?:mg|ml|g|gr|mcg|ui|%)?", s))
pres = lambda s: set(re.findall(r"\bx ?\d+\b", s.replace("x ", "x")))
pal = lambda s: {w for w in s.split() if len(w) > 2 and not w[0].isdigit()}
def rasgos(caso):
    c = caso["c"]; q = caso["q"]; t1, t2 = c[0][1], c[1][1]
    nq, n1 = num(q), num(t1); pq, p1 = pres(q), pres(t1); wq, w1 = pal(q), pal(t1)
    return [c[0][2], c[0][2] - c[1][2], c[0][2] - c[3][2],
            len(nq & n1) / max(1, len(nq)), len(nq - n1), len(n1 - nq), len(nq & n1) / max(1, len(nq | n1)),
            float(bool(pq) and bool(p1) and not (pq & p1)), len(wq & w1) / max(1, len(wq)), len(wq & w1) / max(1, len(w1)),
            float(len(nq & num(t2)) / max(1, len(nq)) >= len(nq & n1) / max(1, len(nq)))]
def conjunto(casos): 
    X = np.array([rasgos(c) for c in casos]); y = np.array([c["ean"] is not None and c["c"][0][0] == c["ean"] for c in casos]); p = np.array([c["ean"] is not None for c in casos])
    return X, y, p
rnd = np.random.RandomState(11); aus = T["ausentes"]; k = rnd.rand(len(aus)) < 0.5
Xtr, ytr, _ = conjunto(T["entreno"] + [a for a, s in zip(aus, k) if s])
Xte, yte, pte = conjunto(T["examen"] + [a for a, s in zip(aus, k) if not s])
juez = HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05).fit(Xtr, ytr)
ptr = juez.predict_proba(Xtr)[:, 1]; pt = juez.predict_proba(Xte)[:, 1]
# Umbral elegido en ENTRENO (validación cruzada sencilla): el menor que deja ≤ 1 % de aceptados mal.
from sklearn.model_selection import cross_val_predict
pcv = cross_val_predict(HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05), Xtr, ytr, cv=5, method="predict_proba")[:, 1]
for meta in (0.005, 0.01, 0.02):
    th = min((t for t in np.linspace(0.3, 0.999, 300) if ((pcv >= t) & ~ytr).sum() <= meta * max(1, (pcv >= t).sum())), default=1)
    acc = pt >= th
    print(f"meta {meta:.1%} (umbral {th:.2f}): acepta solo y bien {(acc & yte).sum()/pte.sum():.1%} de los productos, "
          f"mal {(acc & pte & ~yte).sum()/pte.sum():.1%}, trampas aceptadas {(acc & ~pte).sum()/(~pte).sum():.1%}, "
          f"error real entre lo aceptado {(acc & ~yte).sum()/max(1,acc.sum()):.2%}")
ok4 = np.array([c["ean"] in [x[0] for x in c["c"][:4]] for c in T["examen"]]); print(f"top4 en examen {ok4.mean():.1%}")
import pickle; pickle.dump(juez, open(M + "juez.pkl", "wb"))
print("entreno: positivos", ytr.sum(), "negativos", (~ytr).sum())
for t in (0.5, 0.8, 0.9, 0.95, 0.99):
    a = pcv >= t; print(f"t={t}: aceptados {a.sum()}, mal {(a & ~ytr).sum()} | examen: aceptados {(pt>=t).sum()}, bien {((pt>=t)&yte).sum()}, mal {((pt>=t)&~yte).sum()}")
casos_te = T["examen"] + [a for a, s in zip(aus, k) if not s]
mal = [(pt[i], c) for i, c in enumerate(casos_te) if pt[i] >= 0.99 and not yte[i]]
import random; random.seed(2)
for p, c in random.sample(mal, 14): print(("TRAMPA " if c["ean"] is None else "OTRO   "), c["q"][:70], " ==> ", c["c"][0][1][:80])
