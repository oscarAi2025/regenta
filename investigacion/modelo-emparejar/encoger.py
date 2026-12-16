# Destila el modelo especializado a un modelo estático (Model2Vec) con vocabulario de farmacia: pocos MB, solo CPU.
import sys, re; sys.path.insert(0, "/tmp/claude-0/modelo/codigo")
from examen import textos_cat
from model2vec.distill import distill
vocab = sorted({w for t in textos_cat for w in t.split()})
for dims in (256, 128):
    m = distill(model_name="/tmp/claude-0/modelo/e5-farmacia", vocabulary=vocab, pca_dims=dims)
    m.save_pretrained(f"/tmp/claude-0/modelo/m2v-farmacia-{dims}")
print("vocabulario propio:", len(vocab))
