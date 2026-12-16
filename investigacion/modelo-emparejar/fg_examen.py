# Examen Pasteur → Axa (15.157 candidatos) con casos trampa (productos que no están en Axa).
import json, re, sys, unicodedata, numpy as np
M = "/tmp/claude-0/modelo/fg/"
d = json.load(open(M + "datos.json"))
def limpio(s):
    s = unicodedata.normalize("NFD", (s or "").lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"(\d)[.,](\d)", r"\1\2", s); s = re.sub(r"(\d+)\s*(mg|ml|g|gr|mcg|ui|%)\b", r"\1\2", s)
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9%ñ ]", " ", s)).strip()
cat_ean = [c[0] for c in d["cat"]]; cat_txt = [limpio(c[1] + " " + (c[2] or "")) for c in d["cat"]]
q_txt = [limpio(p[1] + " " + (p[2] or "")) for p in d["examen"] + d["ausentes"]]
q_ean = [p[3] for p in d["examen"]] + [None] * len(d["ausentes"])
def examinar(nombre, enc_q, enc_c, C=None):
    if C is None: C = enc_c(cat_txt)
    Q = enc_q(q_txt)
    Q = Q / np.linalg.norm(Q, axis=1, keepdims=True); C = C / np.linalg.norm(C, axis=1, keepdims=True)
    S = Q @ C.T; top = np.argsort(-S, axis=1)[:, :4]
    s1 = S[np.arange(len(Q)), top[:, 0]]; s2 = S[np.arange(len(Q)), top[:, 1]]
    pres = np.array([e is not None for e in q_ean])
    ok1 = np.array([e is not None and cat_ean[top[i, 0]] == e for i, e in enumerate(q_ean)])
    ok4 = np.array([e is not None and e in [cat_ean[j] for j in top[i]] for i, e in enumerate(q_ean)])
    # Acepta solo si s1 ≥ a y s1 − s2 ≥ b; (a, b) calibrados en una mitad para ≤ 1 % de aceptados mal, medidos en la otra.
    rnd = np.random.RandomState(7); m = rnd.rand(len(Q)) < 0.5
    rejilla = [(a, b) for a in np.quantile(s1, np.linspace(0, 0.995, 80)) for b in (0, 0.005, 0.01, 0.02, 0.04, 0.06, 0.1)]
    txt = []
    for meta in (0.01, 0.02):
        res = []
        for A, B in [(m, ~m), (~m, m)]:
            mejor = None
            for a, b in rejilla:
                acc = A & (s1 >= a) & (s1 - s2 >= b)
                if acc.sum() >= 5 and (~ok1[acc]).mean() <= meta:
                    cob = (acc & ok1).sum() / (A & pres).sum()
                    if not mejor or cob > mejor[0]: mejor = (cob, a, b)
            if not mejor: res.append((0, 0, 0)); continue
            _, a, b = mejor; acc = B & (s1 >= a) & (s1 - s2 >= b)
            res.append(((acc & ok1 & pres).sum() / (B & pres).sum(), (acc & pres & ~ok1).sum() / (B & pres).sum(), (acc & ~pres).sum() / (B & ~pres).sum()))
        r = np.mean(res, axis=0); txt.append(f"[meta {meta:.0%}] solo y bien {r[0]:.1%}, mal {r[1]:.1%}, trampas {r[2]:.1%}")
    print(f"{nombre:34s} top1 {ok1[pres].mean():.1%} top4 {ok4[pres].mean():.1%} | " + " | ".join(txt), flush=True)
    np.save(M + "S_" + re.sub(r"\W", "_", nombre)[-20:] + ".npy", np.stack([s1, s2, ok1, ok4, pres]))
    return C
if __name__ == "__main__":
    for nombre in sys.argv[1:]:
        if nombre.startswith("m2v:"):
            from model2vec import StaticModel; mo = StaticModel.from_pretrained(nombre[4:], force_download=False)
            examinar(nombre, mo.encode, mo.encode)
        else:
            from sentence_transformers import SentenceTransformer; mo = SentenceTransformer(nombre, device="cpu"); mo.max_seq_length = 64
            examinar(nombre, lambda t: mo.encode(["query: " + x for x in t], batch_size=32), lambda t: mo.encode(["passage: " + x for x in t], batch_size=32))
