# Recuento con el criterio de Oscar (16/12): mismas cifras (concentración, contenido y unidades) + mismo nombre = mismo producto.
exec(open("codigo/fg_juez.py").read().split("for meta in")[0])
import re
def cifras(s):
    s = re.sub(r"\bx\s*(\d+)", r"x\1", s); s = re.sub(r"(\d+)\s*(unds|und|unidades|tabletas|capsulas|comprimidos|sobres)\b", r"x\1", s)
    s = re.sub(r"(\d+)(gr)\b", r"\1g", s)
    return set(re.findall(r"x?\d+(?:mg|ml|g|mcg|ui|%)?", s))
casos = T["examen"] + [a for a, s in zip(aus, k) if not s]
for t in (0.9, 0.95, 0.99):
    acc = pt >= t; mismo = dudoso = bien = 0; dud = []
    for i, c in enumerate(casos):
        if not acc[i]: continue
        if yte[i]: bien += 1; continue
        if cifras(c["q"]) == cifras(c["c"][0][1]): mismo += 1
        else: dudoso += 1; dud.append((c["q"], c["c"][0][1]))
    n = len(casos)
    print(f"umbral {t}: decide solo {acc.sum()} de {n} ({acc.sum()/n:.0%}) · mismo código {bien} · mismo producto con otro código {mismo} · con alguna cifra distinta {dudoso} ({dudoso/max(1,acc.sum()):.1%} de lo aceptado)")
    if t == 0.9: dud90 = dud
import json; json.dump(dud90, open(M + "dudosos.json", "w"), ensure_ascii=False)
for q, c in dud90[:15]: print("  ", q[:68], " ==> ", c[:72])
# Veto: nunca acepta solo si cambia una concentración o dosis (mg, mcg, ui, %, mg/ml): ahí un error es de seguridad, no de precio.
def dosis(s): return set(re.findall(r"\d+(?:mg|mcg|ui|%)", re.sub(r"(\d+)\s*(mg|mcg|ui|%)", r"\1\2", s)))
print()
for t in (0.9, 0.95):
    acc = (pt >= t) & np.array([dosis(c["q"]) == dosis(c["c"][0][1]) or not dosis(c["q"]) for c in casos])
    presm = np.array([c["ean"] is not None for c in casos])
    dud = [(c["q"], c["c"][0][1]) for i, c in enumerate(casos) if acc[i] and not yte[i] and cifras(c["q"]) != cifras(c["c"][0][1])]
    print(f"umbral {t} + veto de dosis: decide solo {acc.sum()} · de los {presm.sum()} productos que sí están: {(acc & presm).sum()} ({(acc & presm).sum()/presm.sum():.0%}) · con alguna cifra distinta {len(dud)} ({len(dud)/acc.sum():.1%})")
    json.dump(dud, open(M + f"dudosos-{t}.json", "w"), ensure_ascii=False)
# Veto 2: contenido (ml, g) o número de unidades distinto (950 ml frente a 415 ml, «2 x 150 ml» frente a 150 ml).
def cont(s):
    s = re.sub(r"(\d+)\s*(ml|g|gr|mt|metros)\b", lambda m: m.group(1) + ("g" if m.group(2) == "gr" else "m" if m.group(2) in ("mt", "metros") else m.group(2)), s)
    return set(re.findall(r"\d+(?:ml|g|m)\b", s)) | set(re.findall(r"\b(\d+)\s*x\s*\d", s))
print()
for t in (0.85, 0.9):
    v = np.array([(dosis(c["q"]) == dosis(c["c"][0][1]) or not dosis(c["q"])) and (not cont(c["q"]) or not cont(c["c"][0][1]) or cont(c["q"]) == cont(c["c"][0][1])) for c in casos])
    acc = (pt >= t) & v; presm = np.array([c["ean"] is not None for c in casos])
    dud = [(c["q"], c["c"][0][1]) for i, c in enumerate(casos) if acc[i] and not yte[i] and cifras(c["q"]) != cifras(c["c"][0][1])]
    print(f"umbral {t} + vetos: decide solo {(acc & presm).sum()} de {presm.sum()} productos ({(acc & presm).sum()/presm.sum():.0%}) · trampas aceptadas {(acc & ~presm).sum()} · por revisar con cifra distinta {len(dud)} ({len(dud)/acc.sum():.1%})")
    json.dump(dud, open(M + f"dudosos-v-{t}.json", "w"), ensure_ascii=False)
# Veto 3: variantes. Si una palabra que distingue variante está en un nombre y no en el otro, no acepta solo.
VAR = set("""zero forte plus kids kid nino ninos ninas infantil pediatrico junior baby bebe adulto adultos men hombre mujer women
mini max extra ultra sport sin light lite original clasico clasica intense intensive fresh cool menta mint fresa uva naranja limon
mandarina cereza chocolate vainilla coco miel cafe tropical frutos frutal sandia manzana durazno hidratacion hidratante reparacion
repair control caspa grasa seca mixta sensible sensitive aclarante antiacne nocturna noche dia solucion suspension bucofaringeo
oral otica oftalmica topica jarabe gotas spray crema gel locion polvo talco tabletas capsulas grageas inyectable refill refills
recarga repuesto interdental ortodoncia dental clean flem duo compuesto compositum nf retard xr lp""".split())
def variantes(s): return set(s.split()) & VAR
def pack(s): return set(re.findall(r"\b(\d+)\s*x\s*\d+", s)) | set(re.findall(r"\bx\s*(\d+)\s*unidades\b|\b(\d+)\s*unidades\b", s) and ["u"])
print()
res = {}
for t in (0.85, 0.9):
    def ok(c):
        q, k_ = c["q"], c["c"][0][1]
        if dosis(q) and dosis(q) != dosis(k_): return False
        if cont(q) and cont(k_) and cont(q) != cont(k_): return False
        if set(re.findall(r"\b\d+\s*x\s*\d+", q)) != set(re.findall(r"\b\d+\s*x\s*\d+", k_)): return False
        if variantes(q) ^ variantes(k_): return False
        return True
    v = np.array([ok(c) for c in casos]); acc = (pt >= t) & v; presm = np.array([c["ean"] is not None for c in casos])
    otros = [(c["q"], c["c"][0][1], c["ean"] is None) for i, c in enumerate(casos) if acc[i] and not yte[i]]
    print(f"umbral {t} + vetos de dosis, contenido, unidades y variante: decide solo {(acc & presm).sum()} de {presm.sum()} ({(acc & presm).sum()/presm.sum():.0%}) · "
          f"mismo código de barras {(acc & yte).sum()} · otro código (para revisar a mano) {len(otros)} · trampas aceptadas {(acc & ~presm).sum()}")
    json.dump(otros, open(M + f"revisar-{t}.json", "w"), ensure_ascii=False)
