// Pruebas del historial completo, porcentajes y períodos con Supabase simulado.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const historicalState = require('./fixtures/historical-state.cjs');

const root = path.join(__dirname, '..');
const origin = 'http://mundialhito.test';

function stateWithHistory(count, year = 2020) {
  const state = historicalState();
  state.historial = Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(year, 0, i + 1)).toISOString().slice(2, 10).split('-').reverse().join('/');
    return { res: 'win', draw: false, texto: date + ' · FG · P1 — Victoria' };
  });
  state.rachaResetIndex = count;
  return state;
}

async function verifyStatsLayout(page, stats, width) {
  await page.evaluate(() => document.fonts.ready.then(() => null));
  const height = page.viewportSize().height;
  const format = stats.locator('.stats-format');
  const layout = () => stats.evaluate(card => {
    function textRect(element) {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect();
    }
    const cardRect = card.getBoundingClientRect();
    const segments = [...card.querySelectorAll('.stats-period span')];
    const cells = [...card.querySelectorAll('.stat-card')];
    const values = cells.map(cell => cell.querySelector('.stat-num'));
    const labels = cells.map(cell => cell.querySelector('.stat-label'));
    return {
      height: cardRect.height,
      row: values.map(value => value.getBoundingClientRect().top - cardRect.top),
      weight: values.map(value => getComputedStyle(value).fontWeight),
      numbersFit: values.every((value, i) => {
        const bounds = cells[i].getBoundingClientRect();
        const text = textRect(value);
        return text.left >= bounds.left && text.right <= bounds.right;
      }),
      labelsFit: [...labels, ...segments].every(element => element.scrollWidth <= element.clientWidth),
      equalSegments: Math.abs(segments[0].offsetWidth - segments[1].offsetWidth) <= 1
    };
  });
  for (const viewport of width < 900 ? [320, width, 430] : [900, width]) {
    await page.setViewportSize({ width: viewport, height });
    for (const locale of ['es', 'ca', 'en', 'fr', 'pt', 'it', 'de', 'zh', 'ja', 'ko']) {
      await page.evaluate(code => I18N.setLocale(code), locale);
      const schema = await page.evaluate(() => ({
        percent: new Intl.NumberFormat(I18N.getLocale(), { minimumFractionDigits: 1 }).format(100) + '%',
        button: I18N.t('stats.showCounts')
      }));
      const context = `${viewport}px / ${locale}`;
      assert.equal(await stats.locator('.stat-num').nth(1).textContent(), schema.percent, context);
      assert.equal(await format.getAttribute('aria-label'), schema.button, context);
      assert.equal(await format.locator('[data-stats-symbol="count"]').isVisible(), true, context);
      const percentageLayout = await layout();
      assert.ok(percentageLayout.numbersFit && percentageLayout.labelsFit && percentageLayout.equalSegments, context);
      assert.equal(new Set(percentageLayout.row).size, 1, context);
      assert.deepEqual(percentageLayout.weight, ['700', '700', '700', '700'], context);
      await format.click();
      assert.deepEqual(await layout(), percentageLayout, context + ' al alternar cantidades');
      await stats.locator('input[value="actual"]').check();
      assert.deepEqual(await layout(), percentageLayout, context + ' al alternar período');
      await stats.locator('input[value="historico"]').check();
      await format.click();
    }
  }
  await page.setViewportSize({ width, height });
  await page.evaluate(() => I18N.setLocale('es'));
  if (process.env.QA_OUTPUT_DIR) {
    await stats.screenshot({ path: path.join(process.env.QA_OUTPUT_DIR, 'estadisticas-historico-' + width + '.png') });
  }
}

async function testLayout(browser, width) {
  const mobile = width < 900;
  const suffix = mobile ? 'Mob' : 'Dt';
  const page = await browser.newPage({
    ...(mobile ? devices['iPhone 13 Mini'] : { viewport: { width, height: 900 } }), serviceWorkers: 'block'
  });
  let stored = null;
  let writes = 0;
  const previousArchives = {
    seasons: [{ name: '2023', jugados: 21 }],
    racha_seasons: [{ name: 'Etapa anterior', data: { rachaWinsMax: 4, finalesJugadas: 2 } }]
  };
  const archives = structuredClone(previousArchives);
  const errors = [];

  try {
    page.on('pageerror', error => errors.push(error.message));
    await page.exposeFunction('readGame', () => stored);
    await page.exposeFunction('saveGame', row => { stored = row.state; writes++; return { error: null }; });
    await page.exposeFunction('saveArchive', (table, row) => { archives[table].push(row); return { error: null }; });
    await page.addInitScript(() => {
      window.supabase = { createClient: () => ({
        auth: {
          getSession: async () => ({ data: { session: { user: { id: 'fixture-only' } } } }),
          onAuthStateChange() {}
        },
        from: table => ({
          select: () => ({ eq: async () => {
            const saved = await window.readGame();
            return { data: saved ? [{ state: saved }] : [], error: null };
          } }),
          upsert: row => window.saveGame(row),
          insert: row => window.saveArchive(table, row)
        })
      }) };
    });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (process.env.QA_OUTPUT_DIR && ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
      if (url.origin !== origin) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
      const file = path.join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).slice(1));
      if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
      const contentType = file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
      return route.fulfill({ body: fs.readFileSync(file), contentType });
    });

    const app = page.locator('#appScreen');
    const history = page.locator('#historial' + suffix);
    const rows = history.locator('.hist-item span');
    const more = history.getByRole('button', { name: 'Ver más' });
    const card = page.locator('#rachasContenido' + suffix + ' .racha-resultados');
    const percentages = card.locator('.racha-num');
    const zeros = ['0%', '0%', '0%'];
    const stats = app.locator('.stats-section:visible');
    const statsValues = () => stats.locator('.stat-num').allTextContents();
    const format = stats.locator('.stats-format');
    const current = stats.locator('input[value="actual"]');
    const historical = stats.locator('input[value="historico"]');
    async function useMenu(selector) {
      if (mobile) await page.locator('[data-panel-toggle]:visible').tap();
      await page.locator((mobile ? '#panelLateral' : '.dt-sidebar:visible') + ' ' + selector).click();
    }
    const go = screen => useMenu('[data-screen="' + screen + '"]');
    const saved = () => page.waitForFunction(() => !hayCambiosSinGuardar());
    const scrollPosition = () => history.evaluate(el => [el.scrollTop, window.scrollY]);

    await page.goto(origin + '/');
    await app.waitFor({ state: 'visible' });
    assert.equal(await current.isChecked(), true);
    assert.deepEqual(await statsValues(), ['0', '0', '0', '0']);
    await stats.getByRole('button', { name: 'Mostrar porcentajes' }).click();
    assert.deepEqual(await statsValues(), ['0', ...zeros]);
    await current.focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await historical.isChecked(), true);
    assert.deepEqual(await statsValues(), ['0', ...zeros]);
    await stats.getByRole('button', { name: 'Mostrar cantidades' }).click();
    assert.equal(await historical.isChecked(), true);
    assert.deepEqual(await statsValues(), ['0', '0', '0', '0']);
    assert.equal(writes, 0);

    stored = stateWithHistory(52);
    const drawnMatch = { res: 'win', draw: true, texto: 'Gran Final — Empate → victoria penales' };
    const lostMatch = { res: 'loss', draw: false, texto: 'FG · P2 — Derrota' };
    stored.historial.splice(31, 21, ...Array(8).fill(drawnMatch), ...Array(13).fill(lostMatch));
    Object.assign(stored, { totalJugados: 52, totalGanados: 31, totalEmpatados: 8, totalPerdidos: 13, rachaResetIndex: 0 });
    await page.reload();
    await app.waitFor({ state: 'visible' });
    assert.equal(await current.isChecked(), true);
    assert.deepEqual(await statsValues(), ['52', '31', '8', '13']);
    await format.click();
    const samplePercentages = ['52', '59,6%', '15,4%', '25,0%'];
    assert.deepEqual(await statsValues(), samplePercentages);
    await historical.check();
    assert.deepEqual(await statsValues(), samplePercentages);
    await format.click();
    assert.deepEqual(await statsValues(), ['52', '31', '8', '13']);
    assert.equal(writes, 0);

    stored = { ...stateWithHistory(2), totalJugados: 9, totalGanados: 5, totalEmpatados: 1, totalPerdidos: 3 };
    stored.historial.push({ res: 'loss', texto: 'FG · P1 — Victoria' });
    await page.reload();
    await app.waitFor({ state: 'visible' });
    assert.deepEqual(await statsValues(), ['9', '5', '1', '3']);
    await historical.check();
    assert.deepEqual(await statsValues(), ['2', '2', '0', '0']);
    assert.equal(await stats.locator(':scope > :not(.stats-heading, .stats-row, .stats-period)').count(), 0);
    assert.equal(await historical.getAttribute('aria-describedby'), null);
    await format.click();
    assert.deepEqual(await statsValues(), ['2', '100,0%', '0,0%', '0,0%']);
    await verifyStatsLayout(page, stats, width);
    assert.equal(writes, 0);

    for (const count of [0, 20, 21, 90, 1500]) {
      stored = count ? stateWithHistory(count) : null;
      await page.reload();
      await app.waitFor({ state: 'visible' });
      await go('rachas');
      assert.deepEqual(await percentages.allTextContents(), zeros);
      assert.equal(await card.locator('.racha-block-title').textContent(), 'Porcentajes de resultados');
      assert.equal(await card.locator('.racha-block-title svg').count(), 1);
      await go('actividad');
      assert.equal(await page.locator('#actividadScreen [data-i18n="plan.matchHistory"]:visible').textContent(), 'Historial de partidos');
      assert.equal(await rows.count(), Math.min(20, count));
      const expected = stored?.historial.map(match => match.texto).reverse() ?? [];
      assert.deepEqual(await rows.allTextContents(), expected.slice(0, 20));

      if (count > 20) {
        await more.scrollIntoViewIfNeeded();
        await more.evaluate(button => button.focus({ preventScroll: true }));
        const scrollBefore = await scrollPosition();
        const firstRow = await rows.first().elementHandle();
        await page.keyboard.press('Enter');
        assert.deepEqual(await scrollPosition(), scrollBefore, 'se conserva el desplazamiento');
        assert.equal(await firstRow.evaluate(el => el === el.closest('.historial').querySelector('.hist-item span')), true);
        assert.equal(await history.evaluate(el => document.activeElement === el.querySelectorAll('.hist-item')[20]), true);
        let visible = Math.min(40, count);
        assert.equal(await rows.count(), visible);

        while (visible < count) {
          await more.evaluate(button => button.click());
          visible = Math.min(visible + 20, count);
          assert.equal(await rows.count(), visible);
        }
      }
      assert.equal(await more.count(), 0);
      assert.deepEqual(await rows.allTextContents(), expected);
      assert.equal(await page.locator('#historial' + (mobile ? 'Dt' : 'Mob') + ' .hist-item').count(), count);
      assert.equal(writes, 0, 'consultar y paginar no escribe');
    }

    // Un historial realista con un corte previo no aporta partidos a los totales activos.
    const balance = { desde: '2023-01-01', hasta: '2025-12-31', jugados: 7, ganados: 4, empatados: 2, perdidos: 1 };
    stored = { ...stateWithHistory(90, 2026), saldoHistoricoInicial: structuredClone(balance) };
    const oldMatches = structuredClone(stored.historial);
    const preferences = { nombrePerfil: 'Perfil de prueba', nacionalidad: 'AR', volumenSonido: 100 };
    const keptPreferences = () => Object.fromEntries(Object.keys(preferences).map(key => [key, stored[key]]));
    await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
    await page.reload();
    await app.waitFor({ state: 'visible' });

    async function addDraw() {
      await app.locator('.btn-draw:visible').click();
      await page.locator('.modal-btn-cara').click();
      await page.locator('#moneda').click();
      await page.locator('#btnConfirmar').click();
      await saved();
    }
    async function addResult(result) {
      await app.locator('.btn-' + result + ':visible').click();
      await saved();
    }
    async function reset(trigger, bodyText, destructive) {
      await trigger.click();
      assert.match(await page.locator('#confirmBody').textContent(), bodyText);
      const confirm = page.locator('#confirmOk');
      assert.equal(await confirm.evaluate(button => button.classList.contains('neutral')), !destructive);
      await confirm.click();
      await saved();
    }
    const undo = () => page.locator('#btnUndo' + suffix).click();
    const leagueStats = () => [stored.totalJugados, stored.totalGanados, stored.totalEmpatados, stored.totalPerdidos, stored.copas];

    await addResult('win');
    await addDraw();
    assert.equal(stored.rachaWinsActual, 0);
    assert.equal(stored.rachaLossActual, 0);
    await addResult('loss');
    const activeHistory = structuredClone(stored.historial);
    assert.deepEqual(activeHistory.slice(0, 90), oldMatches);
    assert.deepEqual(activeHistory.slice(-3).map(match => match.res), ['win', 'draw', 'loss']);
    assert.deepEqual(leagueStats(), [3, 1, 1, 1, 0]);
    await go('rachas');
    const thirds = ['33,3%', '33,3%', '33,3%'];
    assert.deepEqual(await percentages.allTextContents(), thirds);
    const grid = await percentages.evaluateAll(cells => cells.map(cell => Math.round(cell.getBoundingClientRect().top)));
    assert.equal(new Set(grid).size, 1, 'tres celdas en la misma fila');

    for (const [kind, table, name] of [['Temporada', 'seasons', 'Torneo de prueba'], ['Rachas', 'racha_seasons', 'Etapa de prueba']]) {
      const before = structuredClone(stored);
      const count = writes;
      await useMenu('[data-nav-action="archivar"]');
      await page.locator('#archTipo' + kind).click();
      await page.locator('#archivarNombre').fill(name);
      await page.locator('#btnArchivarGuardar').click();
      await page.locator('#archivarOverlay').waitFor({ state: 'hidden' });
      assert.match(await page.locator('#flash').textContent(), new RegExp(name));
      assert.deepEqual(archives[table].slice(0, 1), previousArchives[table]);
      assert.equal(archives[table][1].name, name);
      assert.equal(writes, count);
      assert.deepEqual(stored, before);
      assert.deepEqual(await percentages.allTextContents(), thirds);
    }
    assert.deepEqual(archives.seasons[1], {
      user_id: 'fixture-only', name: 'Torneo de prueba', jugados: 3, ganados: 1, perdidos: 1, empatados: 1, copas: 0
    });
    assert.equal(archives.racha_seasons[1].data.rachaWinsMax, 1);
    const savedArchives = structuredClone(archives);

    await go('app');
    assert.deepEqual(await statsValues(), ['3', '1', '1', '1']);
    await historical.check();
    assert.deepEqual(await statsValues(), ['100', '95', '3', '2']);
    await format.click();
    assert.deepEqual(await statsValues(), ['100', '95,0%', '3,0%', '2,0%']);
    await reset(page.locator('#btnReiniciar' + suffix), /historial de partidos/, false);
    assert.equal(stored.fase, 'FG');
    assert.deepEqual(stored.historial, activeHistory);
    await undo();
    assert.deepEqual(stored.historial, activeHistory);
    await go('rachas');
    assert.deepEqual(await percentages.allTextContents(), thirds);
    await reset(page.locator('#rachasScreen .btn-footer:visible'), /estadísticas generales/, true);
    assert.deepEqual(stored.historial, activeHistory);
    assert.equal(stored.rachaResetIndex, activeHistory.length);
    assert.equal(stored.rachaLossMax, 0);
    assert.deepEqual(await percentages.allTextContents(), thirds);

    await go('app');
    assert.equal(await historical.isChecked(), true);
    assert.deepEqual(await statsValues(), ['100', '95,0%', '3,0%', '2,0%']);
    await addResult('win');
    assert.equal(stored.rachaWinsActual, 1);
    assert.equal(stored.copaCampañaActual, 1);
    const beforeResetAll = structuredClone(stored.historial);
    await reset(page.locator('#btnResetStats' + suffix), /historial de partidos/, true);
    assert.deepEqual(await statsValues(), ['101', '95,0%', '3,0%', '2,0%']);
    await current.check();
    assert.deepEqual(await statsValues(), ['0', ...zeros]);
    await historical.check();
    await format.click();
    assert.deepEqual(await statsValues(), ['101', '96', '3', '2']);
    assert.deepEqual(leagueStats(), [0, 0, 0, 0, 0]);
    assert.deepEqual(stored.historial, beforeResetAll);
    assert.deepEqual(stored.saldoHistoricoInicial, balance);
    assert.equal(stored.rachaWinsActual, 1);
    assert.equal(stored.contadorRenov, 5);
    assert.deepEqual(keptPreferences(), preferences);
    assert.deepEqual(archives, savedArchives);
    const count = writes;
    await undo();
    assert.equal(writes, count);
    assert.deepEqual(stored.historial, beforeResetAll);
    await go('rachas');
    assert.deepEqual(await percentages.allTextContents(), zeros);

    // Tras el reinicio, Deshacer revierte solo lo que se acaba de registrar.
    await go('app');
    await addResult('loss');
    assert.deepEqual(await statsValues(), ['102', '96', '3', '3']);
    await go('rachas');
    assert.deepEqual(await percentages.allTextContents(), ['0,0%', '0,0%', '100,0%']);
    await go('app');
    await undo();
    await saved();
    assert.deepEqual(await statsValues(), ['101', '96', '3', '2']);
    assert.deepEqual(stored.historial, beforeResetAll);
    assert.deepEqual(leagueStats(), [0, 0, 0, 0, 0]);
    assert.equal(stored.rachaWinsActual, 1);
    await addDraw();
    assert.deepEqual(await statsValues(), ['102', '96', '4', '2']);
    assert.deepEqual(stored.historial.slice(0, -1), beforeResetAll);
    assert.deepEqual(leagueStats(), [1, 0, 1, 0, 0]);
    assert.equal(Object.hasOwn(stored, 'snapshot'), false);
    assert.deepEqual(stored.saldoHistoricoInicial, balance);

    await go('config');
    await page.locator('#configIdioma' + suffix).selectOption('en');
    await saved();
    await page.reload();
    await app.waitFor({ state: 'visible' });
    assert.equal(await current.isChecked(), true);
    assert.deepEqual(await statsValues(), ['1', '0', '1', '0']);
    await stats.getByRole('button', { name: 'Show percentages' }).click();
    assert.deepEqual(await statsValues(), ['1', '0.0%', '100.0%', '0.0%']);
    await historical.check();
    assert.deepEqual(await statsValues(), ['102', '94.1%', '3.9%', '2.0%']);
    await undo();
    assert.deepEqual(leagueStats(), [1, 0, 1, 0, 0]);
    await go('rachas');
    assert.equal(await card.locator('.racha-block-title').textContent(), 'Result percentages');
    assert.deepEqual(await percentages.allTextContents(), ['0.0%', '100.0%', '0.0%']);
    if (process.env.QA_OUTPUT_DIR) {
      await page.screenshot({ path: path.join(process.env.QA_OUTPUT_DIR, 'porcentajes-' + width + '.png') });
    }
    await go('actividad');
    assert.equal(await page.locator('#actividadScreen [data-i18n="plan.matchHistory"]:visible').textContent(), 'Match history');
    assert.equal(await history.getByRole('button', { name: 'Show more' }).isVisible(), true);
    assert.deepEqual(await rows.allTextContents(), stored.historial.slice(-20).reverse().map(match => match.texto));

    // Reversión administrativa simulada sobre el JSON vigente, seguida de una recarga.
    const beforeRemoval = structuredClone(stored);
    const writesBeforeRemoval = writes;
    delete stored.saldoHistoricoInicial;
    await page.reload();
    await app.waitFor({ state: 'visible' });
    assert.deepEqual(await statsValues(), ['1', '0', '1', '0']);
    await historical.check();
    assert.deepEqual(await statsValues(), ['95', '92', '2', '1']);
    delete beforeRemoval.saldoHistoricoInicial;
    assert.deepEqual(stored, beforeRemoval);
    assert.equal(writes, writesBeforeRemoval);
    assert.deepEqual(archives, savedArchives);
    assert.deepEqual(errors, []);
    console.log('OK ' + width + 'px: historial de 0 a 1500 partidos, saldo inicial, archivos, reinicios, Deshacer, idioma, recarga y reversión');
  } finally {
    await page.close();
  }
}

(async () => {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  try {
    for (const width of [1440, devices['iPhone 13 Mini'].viewport.width]) await testLayout(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
