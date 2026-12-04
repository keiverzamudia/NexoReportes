// ============================================================
// Notas de entrega pendientes de facturar (regla única del sistema).
//
// `not_ent.status` en este Profit:
//   · '0' → pendiente de facturar.
//   · '1' → facturada parcialmente (tiene factura vinculada).
//   · '2' → facturada.
//
// El estado manda; además se exige que no exista factura vinculada
// (`reng_fac.tipo_doc = 'E'`) por si Profit no actualizó el estado. Una nota
// ya facturada vive en `docum_cc` como FACT: contarla otra vez duplicaría la
// deuda.
//
// `not_ent.fec_venc` viene igual a `fec_emis` en esta base, así que el
// vencimiento real se calcula con los días de crédito del cliente
// (`clientes.plaz_pag`), igual que Profit hace al facturar.
// ============================================================

/** Predicado SQL de notas pendientes. Recibe el alias de `dbo.not_ent`. */
export function pendingNoteFilter(note = 'n'): string {
  return `${note}.anulada = 0
    AND RTRIM(${note}.status) = '0'
    AND NOT EXISTS (
      SELECT 1
      FROM dbo.factura AS f
      INNER JOIN dbo.reng_fac AS rf ON rf.fact_num = f.fact_num
      WHERE f.anulada = 0
        AND rf.tipo_doc = 'E'
        AND rf.num_doc = ${note}.fact_num
    )`;
}

/** Fecha de vencimiento de una nota: emisión + días de crédito del cliente. */
export function noteDueDate(note = 'n', client = 'c'): string {
  return `DATEADD(DAY, CASE WHEN ${client}.plaz_pag > 0 THEN ${client}.plaz_pag ELSE 0 END, ${note}.fec_emis)`;
}
