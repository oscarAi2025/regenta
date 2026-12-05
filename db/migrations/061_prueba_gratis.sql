-- 061 · Prueba gratis con la propia droguería (05/12/2026). Aditiva: una columna nueva, no cambia datos.
-- Fecha en que termina la prueba gratis (sin tarjeta). Mientras hay fecha y la droguería no ha pagado, Regenta muestra
-- los días que quedan; al pasar la fecha, la cuenta pasa a modo consulta (suspensión «impago») y se reactiva sola al pagar.
-- El pago aprobado la deja en null.
alter table empresas add column if not exists prueba_hasta date;
