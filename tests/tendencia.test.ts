import { describe, expect, it } from 'vitest';
import { formatTicks, lineTicks, niceTicks } from '@/lib/escala';
import { EMPTY_PERIOD, type Period } from '@/lib/periodo';
import { buildTrend } from '@/lib/tendencia';

const en = (fecha: string, monto: number) => ({ fecha: new Date(`${fecha}-05:00`).toISOString(), monto });
const now = new Date('2026-12-25T10:00-05:00');

const records = {
  ingresos: [en('2026-09-15T10:00', 1000), en('2026-12-10T23:30', 500), en('2026-12-13T10:00', 200), { fecha: null, monto: 7 }],
  gastos: [en('2026-09-20T10:00', 300), en('2026-12-11T00:00', 50.1)],
  pagos: [en('2026-12-15T10:00', 120.2)],
};
const period = (change: Partial<Period>): Period => ({ ...EMPTY_PERIOD, ...change });

describe('tendencia del dashboard', () => {
  it('agrupa por mes contable sin saltarse los meses vacíos y termina en el saldo de ahorros', () => {
    const trend = buildTrend(records, EMPTY_PERIOD, now);
    expect(trend.map((b) => [b.key, b.ingreso, b.gasto, b.pago, b.ahorros])).toEqual([
      ['2026-09', 1000, 300, 0, 707],
      ['2026-10', 0, 0, 0, 707],
      ['2026-11', 500, 0, 0, 1207], // el 10 de diciembre todavía es del mes de noviembre
      ['2026-12', 200, 50.1, 120.2, 1236.7],
    ]);
    expect(trend.map((b) => b.subtick)).toEqual(['2026', undefined, undefined, undefined]);
  });

  it('un mes se ve por día y arrastra los ahorros anteriores', () => {
    const trend = buildTrend(records, period({ month: '2026-12' }), now);
    expect(trend.map((b) => [b.key, b.ahorros])).toEqual([
      ['2026-12-11', 1156.9],
      ['2026-12-12', 1156.9],
      ['2026-12-13', 1356.9],
      ['2026-12-14', 1356.9],
      ['2026-12-15', 1236.7],
    ]);
  });

  it('un rango corto va por día y uno largo por mes', () => {
    const rango = (start: string, end: string) => buildTrend(records, period({ type: 'rango', start, end }), now)[0].key;
    expect(rango('2026-12-01', '2026-12-31')).toBe('2026-12-10');
    expect(rango('2026-09-01', '2026-12-31')).toBe('2026-09');
  });

  it('el tipo de gasto cambia los gastos mostrados pero no los ahorros', () => {
    const last = buildTrend(records, EMPTY_PERIOD, now, []).at(-1);
    expect(last).toMatchObject({ gasto: 0, ahorros: 1236.7 });
  });

  it('sin registros en el período no hay nada que dibujar', () => {
    expect(buildTrend({ ingresos: [], gastos: [], pagos: [] }, EMPTY_PERIOD, now)).toEqual([]);
    expect(buildTrend(records, period({ type: 'dia', day: '2020-01-01' }), now)).toEqual([]);
  });
});

describe('escala de los gráficos', () => {
  it.each([
    [0, 0],
    [0, 0.5],
    [0, 7],
    [0, 1234.5],
    [-350, 9800],
    [-20, -5],
    [0, 1_250_000],
  ])('de %d a %d cubre todos los valores e incluye el cero', (min, max) => {
    const ticks = niceTicks(min, max);
    expect(ticks[0]).toBeLessThanOrEqual(Math.min(min, 0));
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(Math.max(max, 0));
    expect(ticks).toContain(0);
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.length).toBeLessThanOrEqual(7);
  });

  it.each([
    [32000, 33100],
    [-1200, -1100],
    [500, 500],
    [0, 900],
    [-300, 400],
  ])('la línea de %d a %d queda dentro del eje', (min, max) => {
    const ticks = lineTicks(min, max);
    expect(ticks[0]).toBeLessThanOrEqual(min);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
  });

  it('una línea que cambia poco se acerca; una que cambia mucho parte de cero', () => {
    expect(lineTicks(32000, 33100)[0]).toBe(32000);
    expect(lineTicks(1000, 33000)[0]).toBe(0);
  });

  it.each([
    [[0, 500, 1000], ['0', '500', '1,000']],
    [[0, 2.5, 5], ['0', '2.5', '5.0']],
    [[0, 0.25, 0.5], ['0', '0.25', '0.50']],
    [[0, 10000, 20000], ['0', '10K', '20K']],
    [[0, 2500, 5000, 10000], ['0', '2.5K', '5.0K', '10.0K']],
    [[32000, 32250, 32500], ['32,000', '32,250', '32,500']],
  ])('rotula %j sin repetir ni redondear marcas', (ticks, labels) => {
    expect(formatTicks(ticks)).toEqual(labels);
  });
});
