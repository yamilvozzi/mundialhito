# Saldo inicial histórico de Mundialhito

El saldo opcional `game_state.state.saldoHistoricoInicial` representa partidos de
un período anterior al historial individual. Solo se suma en Histórico de
Estadísticas generales. Se conserva en la misma fila del usuario y usa el
aislamiento RLS existente. La aplicación conserva el bloque al cargar y al
guardar, incluso si sus datos no son válidos para el cálculo.

El bloque lleva `desde` y `hasta` en formato `AAAA-MM-DD`, y cuatro enteros no
negativos `jugados`, `ganados`, `empatados` y `perdidos`. `jugados` debe ser la
suma de los otros tres. `temporadasOrigen` registra los UUID de las fuentes para
trazabilidad. El cálculo no lee esas tarjetas y borrarlas no cambia el saldo.
El saldo se omite si algún partido individual carece de una fecha de registro
válida posterior a `hasta`. En ese caso se siguen contando los resultados
individuales verificables.

## Ventana de mantenimiento

El cliente guarda el JSON completo. Una pestaña o dispositivo que cargó antes de
la edición manual puede borrar el saldo al guardar, o reponerlo después de la
reversión. La prueba simulada reproduce ambos casos. La cola de guardado ordena
escrituras de una sesión y no coordina distintos dispositivos.

Para una carga o reversión futura y autorizada, confirmar que terminaron todos
los guardados y cerrar la sesión de la cuenta en todos los dispositivos, incluida
la app instalada. Mantenerla sin sesiones activas durante el respaldo, la escritura
y su verificación en Supabase. Reabrir después con una carga fresca del servidor.
Si no se puede garantizar esta ventana, aplazar la carga. Una alternativa sería
una tabla con una fila por `user_id`, escritura administrativa y `SELECT` propio
mediante RLS. El guardado de `game_state` quedaría fuera de esa tabla. Esa variante
requeriría una migración pequeña y una lectura adicional, o una ampliación de la
consulta de carga.

## Carga inicial de 2023, 2024 y 2025

1. Identificar los tres registros de `public.seasons` de la cuenta por UUID.
   Cotejar con Excel el año y los cuatro totales de cada uno. `name` y `created_at`
   por sí solos no acreditan el origen. Confirmar que cubren años separados y que
   los partidos individuales corresponden al período de Mundialhito. El SQL
   comprueba que todas las fechas guardadas son posteriores al 31/12/2025.
2. Respaldar la fila vigente de `public.game_state` y las tres filas de `seasons`
   en un lugar privado. Conservar también los totales esperados de cada período.
   Confirmar que existe una sola fila `game_state` de la cuenta y que la clave
   `saldoHistoricoInicial` está ausente.
3. En una futura operación autorizada, sustituir los cuatro `NULL::uuid` del
   siguiente bloque por los UUID cotejados, en el orden indicado. Ejecutar como
   administrador. Es una sola sentencia y modifica únicamente la clave del saldo
   en la fila vigente. Con los parámetros de ejemplo no escribe ninguna fila.

```sql
WITH parametros (usuario, archivo_2023, archivo_2024, archivo_2025) AS (
  VALUES (NULL::uuid, NULL::uuid, NULL::uuid, NULL::uuid)
), fuentes AS (
  SELECT origen.anio, s.id, s.jugados, s.ganados, s.empatados, s.perdidos
  FROM parametros p
  CROSS JOIN LATERAL (VALUES
    (2023, p.archivo_2023), (2024, p.archivo_2024), (2025, p.archivo_2025)
  ) AS origen(anio, id)
  JOIN public.seasons s ON s.id = origen.id AND s.user_id = p.usuario
), saldo AS (
  SELECT jsonb_build_object(
    'desde', '2023-01-01', 'hasta', '2025-12-31',
    'jugados', sum(jugados), 'ganados', sum(ganados),
    'empatados', sum(empatados), 'perdidos', sum(perdidos),
    'temporadasOrigen', jsonb_object_agg(anio::text, id)
  ) AS valor
  FROM fuentes
  HAVING count(*) = 3 AND count(DISTINCT id) = 3
    AND bool_and(coalesce(
      jugados >= 0 AND ganados >= 0 AND empatados >= 0 AND perdidos >= 0
      AND jugados = ganados::bigint + empatados + perdidos, false
    ))
)
UPDATE public.game_state g
SET state = jsonb_set(g.state, '{saldoHistoricoInicial}', saldo.valor)
FROM parametros p CROSS JOIN saldo
WHERE g.user_id = p.usuario
  AND NOT (g.state ? 'saldoHistoricoInicial')
  AND jsonb_typeof(g.state->'historial') = 'array'
  AND NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(g.state->'historial') AS h(partido)
    CROSS JOIN LATERAL (
      SELECT regexp_match(h.partido->>'texto', '^([0-9]{2})/([0-9]{2})/([0-9]{2}) · ') AS partes
    ) AS fecha
    WHERE CASE WHEN fecha.partes IS NULL THEN true
      ELSE make_date(2000 + fecha.partes[3]::integer, fecha.partes[2]::integer,
                     fecha.partes[1]::integer) <= DATE '2025-12-31'
    END
  )
RETURNING g.user_id, g.state->'saldoHistoricoInicial' AS saldo_cargado;
```

4. Confirmar que el resultado es la fila esperada y guardar el JSON exacto
   `saldo_cargado` en el respaldo privado. Si devuelve cero filas, revisar la
   clave existente, las fuentes y las fechas. Una repetición después de cargar
   afecta cero filas, aunque cambien los parámetros. Una fecha imposible puede
   producir un error de PostgreSQL y abortar la escritura. Investigar fechas
   dudosas en los registros originales antes de revisar la carga.
5. Comparar la fila resultante con el respaldo excluyendo la clave agregada.
   Volver a iniciar sesión y comparar Actual e Histórico con los valores
   esperados. Revisar Histórico con cantidades y porcentajes y recargar. Los
   porcentajes usan el total combinado de jugados. Verificar que las tres
   tarjetas archivadas e historial de Actividad coincidan con el respaldo.

## Reversión

Repetir la ventana de mantenimiento y respaldar el estado **vigente**. Sustituir
el UUID y el JSON por los valores guardados al cargar. Retirar la clave solo si
coincide con el saldo documentado. El ejemplo sin parámetros no escribe.

```sql
WITH parametros (usuario, saldo_cargado) AS (
  VALUES (NULL::uuid, NULL::jsonb)
)
UPDATE public.game_state g
SET state = g.state - 'saldoHistoricoInicial'
FROM parametros p
WHERE g.user_id = p.usuario
  AND g.state->'saldoHistoricoInicial' = p.saldo_cargado
RETURNING g.user_id, jsonb_array_length(g.state->'historial') AS partidos_individuales;
```

Si devuelve cero filas, comprobar si el saldo ya está ausente o si cambió. Cuando
se retire, comparar el estado de la fila con el respaldo de la reversión, salvo
por la clave retirada. Iniciar sesión de nuevo y comprobar que Histórico vuelve
a mostrar los partidos individuales y que los partidos registrados después de
la carga siguen en Actividad. Restaurar el JSON completo de un respaldo anterior
a la carga eliminaría cambios posteriores.

[Operaciones JSON de PostgreSQL](https://www.postgresql.org/docs/current/functions-json.html) ·
[Seguridad a nivel de fila en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
