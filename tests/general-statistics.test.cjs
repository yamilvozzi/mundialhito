const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const functions = ['esContadorValido', 'interpretarPartidoHistorico', 'fechaCalendarioValida',
  'leerSaldoHistoricoInicial', 'calcularEstadisticasHistoricas'];
const calculate = vm.runInNewContext(functions.map(name => {
  const start = html.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name);
  return html.slice(start, html.indexOf('\n}', start) + 2);
}).join('\n') + '\ncalcularEstadisticasHistoricas');

const win = { res: 'win', draw: false, texto: '03/12/26 · FG · P1 — Victoria' };
const loss = { res: 'loss', texto: 'Semifinal — Derrota' };
const balance = { desde: '2023-01-01', hasta: '2025-12-31', jugados: 7, ganados: 4, empatados: 2, perdidos: 1 };
const totals = (played, won, drawn, lost, incomplete = false) => ({
  totalJugados: played, totalGanados: won, totalEmpatados: drawn, totalPerdidos: lost, incompleto: incomplete
});
const stats = data => ({ ...calculate(data) });

test('un historial vacío de una cuenta nueva da cuatro ceros', () => {
  assert.deepEqual(stats({ historial: [] }), totals(0, 0, 0, 0));
});

test('las versiones antiguas y actuales conservan los empates con cualquier desenlace', () => {
  const historial = [win, { ...win }, loss,
    { res: 'win', draw: true, texto: 'Gran Final — Empate → victoria penales' },
    { res: 'loss', draw: true, texto: 'FG · P2 — Empate → derrota penales' },
    { res: 'draw', draw: true, texto: '03/12/26 · Gran Final — Empate → ganó por penales' },
    { res: 'draw', draw: true, texto: '03/12/26 · Octavos de Final — Empate → perdió por penales' },
    { res: 'draw', draw: true, texto: 'Gran Final — Empate' }];
  assert.deepEqual(stats({ historial }), totals(8, 2, 5, 1));
});

test('respeta el historial conservado tras los reinicios y omite las temporadas archivadas', () => {
  const historial = [win, win, loss];
  const data = { historial, totalJugados: 1, totalGanados: 0, totalPerdidos: 1,
    rachaResetIndex: 2, rachasReales: { desde: 2, hasta: 3 },
    seasons: [{ jugados: 2, ganados: 2 }, { jugados: 3, ganados: 2 }],
    racha_seasons: [{ data: { rachaWinsMax: 2 } }] };
  const before = structuredClone(data);
  assert.deepEqual(stats(data), totals(3, 2, 0, 1));
  assert.deepEqual(data, before);
  assert.deepEqual(stats(data), totals(3, 2, 0, 1));
});

test('descarta registros desconocidos o contradictorios y señala el alcance parcial', () => {
  const historial = [win, null, { res: 'win', draw: true, texto: win.texto },
    { res: 'loss', draw: false, texto: win.texto }, { res: 'unknown', texto: loss.texto }];
  assert.deepEqual(stats({ historial }), totals(1, 1, 0, 0, true));
});

test('señala faltantes detectados por contadores o cortes sin usarlos para sumar', () => {
  for (const metadata of [{ totalJugados: 9 }, { totalEmpatados: 2 },
    { rachaResetIndex: 8 }, { rachasReales: { desde: 0, hasta: 3 } }]) {
    assert.deepEqual(stats({ historial: [win, loss], ...metadata }), totals(2, 1, 0, 1, true));
  }
});

test('suma un único saldo anterior al historial sin mutar partidos, saldo ni archivos', () => {
  const data = { historial: [win], totalJugados: 1, totalGanados: 1,
    saldoHistoricoInicial: balance, seasons: [{ jugados: 7 }, { jugados: 7 }] };
  const before = structuredClone(data);
  assert.deepEqual(stats(data), totals(8, 5, 2, 1));
  assert.deepEqual(stats(data), totals(8, 5, 2, 1));
  assert.deepEqual(data, before);
  assert.deepEqual(stats({ historial: [], saldoHistoricoInicial: balance }), totals(7, 4, 2, 1));
});

test('el saldo no encubre faltantes en los partidos individuales', () => {
  assert.deepEqual(stats({ historial: [win], totalJugados: 4, totalGanados: 3,
    saldoHistoricoInicial: balance }), totals(8, 5, 2, 1, true));
});

test('ignora el saldo si algún partido no puede acreditarse como posterior al corte', () => {
  for (const texto of ['31/12/25 · FG · P1 — Victoria', '03/12/24 · FG · P1 — Victoria',
    '03/12/22 · FG · P1 — Victoria', '31/02/26 · FG · P1 — Victoria', 'FG · P1 — Victoria']) {
    assert.deepEqual(stats({ historial: [win, { ...win, texto }], saldoHistoricoInicial: balance }),
      totals(2, 2, 0, 0, true), texto);
  }
  assert.deepEqual(stats({ historial: [{ ...win, texto: '01/01/26 · FG · P1 — Victoria' }],
    saldoHistoricoInicial: balance }), totals(8, 5, 2, 1));
});

test('rechaza saldos con fechas, totales o sumas inválidas sin modificar el histórico individual', () => {
  for (const saldo of [false, [], {}, { ...balance, desde: '2026-01-01' },
    { ...balance, hasta: '2025-02-29' }, { ...balance, hasta: '31/12/25' },
    { ...balance, jugados: 8 }, { ...balance, jugados: '7' }, { ...balance, jugados: 7.5 },
    { ...balance, ganados: -1, empatados: 7 }, { ...balance, ganados: null, empatados: 6 },
    { ...balance, jugados: Number.MAX_SAFE_INTEGER, ganados: Number.MAX_SAFE_INTEGER, empatados: 0, perdidos: 0 }]) {
    assert.deepEqual(stats({ historial: [win], saldoHistoricoInicial: saldo }), totals(1, 1, 0, 0, true));
  }
  assert.deepEqual(stats({ historial: [win], saldoHistoricoInicial: null }), totals(1, 1, 0, 0));
});
