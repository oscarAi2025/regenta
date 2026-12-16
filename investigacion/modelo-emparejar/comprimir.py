import sys, os; sys.path.insert(0, "/tmp/claude-0/modelo/codigo")
from examen import examinar
from model2vec import StaticModel
m = StaticModel.from_pretrained("/tmp/claude-0/modelo/m2v-farmacia-256", quantize_to="int8", force_download=False)
d = "/tmp/claude-0/modelo/m2v-farmacia-int8"; m.save_pretrained(d)
print({f: round(os.path.getsize(os.path.join(d, f))/1e6, 1) for f in os.listdir(d)})
examinar("int8", m.encode, m.encode)
