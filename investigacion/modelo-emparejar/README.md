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
