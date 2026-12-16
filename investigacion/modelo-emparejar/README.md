# Modelo propio para emparejar líneas de factura con el catálogo (prototipo, 16/12/2026)

Decisión de Oscar: solo datos de Farmagenéricos Colombia (CASTHER no se usa sin su autorización) y nada de APIs de pago.
Los datos NO están en el repositorio: se extraen en solo lectura de producción a una carpeta de trabajo local.

- **Examen:** 557 emparejamientos confirmados por personas (`proveedor_productos`, claves `txt:`) contra un catálogo de 1.432 productos.
- **Entrenamiento:** solo variantes «estilo factura» generadas por reglas a partir del catálogo (`entrenar.py`); el examen no se usa para entrenar.

| Método | A la primera | Entre 4 | Casos que hoy van a mano (44): bien a la primera | Tamaño |
|---|---|---|---|---|
| Regla actual (paso 3 de `emparejar`) | 91,7 % automático, 0,4 % mal | 99,2 % | n/a | n/a |
| multilingual-e5-small, sin entrenar | 93,2 % | 99,6 % | 21 | 470 MB |
| potion-multilingual-128M, sin entrenar | 93,9 % | 99,6 % | 23 | ~500 MB |
| e5-small especializado | 96,2 % | 100 % | 26 | 466 MB |
| Destilado estático (Model2Vec, 256 dimensiones) | 95,3 % | 99,8 % | 30 | 255 MB |
| **Destilado estático int8** | **95,5 %** | **100 %** | **31** | **73,5 MB** |

El modelo int8 tarda 0,7 ms por texto en CPU. Con solo los ~1.935 tokens del catálogo se cubre el 98,7 % de los
textos del examen: el siguiente recorte de vocabulario lo deja en pocos MB.

Uso: `node --experimental-strip-types base.ts` (regla actual) y `python examen.py <modelo>`.

## Examen difícil: Farmagenéricos, Pasteur → Axa (16/12/2026)

Catálogos de proveedores (sin datos de clientes), cruzados por código de barras: 2.012 productos que hay que encontrar
entre 15.157 de Axa, 2.012 trampas (código de barras que no está en Axa) y 4.697 parejas reales para entrenar.

| | Regla actual | e5-small especializado (`fg_entrenar.py`) |
|---|---|---|
| Correcto en la 1ª opción | 20,5 % aceptado solo (23 mal) | 88,4 % |
| Correcto entre las 4 primeras | 72,2 % | 97,6 % |

- Lo que el examen marcaba como «error» era casi siempre el mismo producto con otro código de barras en cada proveedor
  (Oscar, 16/12: «losartán Laproff 50 mg x300 = losartán 50 mg caja x300 Laproff, es lo mismo»).
- Juez (`fg_juez.py` + vetos de `fg_recuento.py`): nunca acepta solo si cambia la dosis, el contenido o el número de
  unidades. Con umbral 0,9 decide solo el 59 % de los productos; los fallos que quedan son variantes («Zero», «Forte»,
  «Hidratación» frente a «Fuerza de raíz», 3 x 20 frente a x 20).
- Con el veto de variantes (umbral 0,9): decide solo el 44 % (884 de 2.012); revisión manual de lo aceptado con otro
  código de barras: 37 de 48 son el mismo producto, 11 errores de 920 aceptados (1,2 %).
