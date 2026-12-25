import { describe, expect, it } from 'vitest';
import { cycleKey } from '@/lib/ciclo';
import {
  buildStatements,
  daysUntilDue,
  isClosed,
  paidFromSavings,
  parseStatementKey,
  pendingStatements,
  statementOf,
  statementRange,
  totalDebt,
  type Payment,
} from '@/lib/tarjeta';

/** Hora de Perú */
const peru = (text: string) => new Date(`${text}-05:00`);
const cargo = (fecha: string, monto: number) => ({ monto, fecha: peru(fecha).toISOString() });
const pago = (ciclo: string, monto: number, descontado = true): Payment => ({ ciclo, monto, descontado, fecha: peru('2027-01-03T10:00').toISOString() });

describe('corte del día 11', () => {
  it.each([
    ['2026-12-11T00:00', '2026-12'],
    ['2026-12-11T23:59', '2026-12'], // en UTC ya es día 12
    ['2026-12-12T00:00', '2027-01'],
    ['2026-12-25T12:00', '2027-01'],
    ['2027-01-11T23:59', '2027-01'],
    ['2026-01-31T12:00', '2026-02'],
    ['2028-02-29T12:00', '2028-03'],
  ])('%s entra en el corte %s', (fecha, corte) => {
    const cycle = statementOf(peru(fecha));
    expect(cycleKey(cycle)).toBe(corte);
    const { gte, lt } = statementRange(cycle);
    expect(peru(fecha) >= gte && peru(fecha) < lt).toBe(true);
  });

  it('cierra al terminar el 11 y vence el 5 del mes siguiente, inclusive', () => {
    const diciembre = { year: 2026, month: 12 };
    expect(isClosed(diciembre, peru('2026-12-11T23:59'))).toBe(false);
    expect(isClosed(diciembre, peru('2026-12-12T00:00'))).toBe(true);
    expect(daysUntilDue(diciembre, peru('2026-12-25T09:00'))).toBe(11);
    expect(daysUntilDue(diciembre, peru('2027-01-05T23:59'))).toBe(0);
    expect(daysUntilDue(diciembre, peru('2027-01-06T00:00'))).toBe(-1);
  });

  it('valida la clave del corte', () => {
    expect(parseStatementKey('2026-12')).toEqual({ year: 2026, month: 12 });
    for (const bad of ['2026-13', '2026-1', '2026-00', '', null, 202612, { year: 2026 }]) expect(parseStatementKey(bad)).toBeNull();
  });
});

describe('estado de cada corte', () => {
  const cargos = [
    cargo('2026-10-20T10:00', 1000), // corte de noviembre: anterior al botón de pago
    cargo('2026-11-15T10:00', 100.1),
    cargo('2026-12-11T22:00', 200.2),
    cargo('2026-12-20T10:00', 50),
  ];
  const estados = (now: string, pagos: Payment[] = []) =>
    Object.fromEntries(buildStatements(cargos, pagos, peru(now)).map((s) => [s.key, s.status]));

  it('separa lo que se acumula, lo que toca pagar y lo anterior', () => {
    const statements = buildStatements(cargos, [], peru('2026-12-25T10:00'));
    expect(statements.map((s) => [s.key, s.total, s.status])).toEqual([
      ['2027-01', 50, 'acumulando'],
      ['2026-12', 300.3, 'por-pagar'],
      ['2026-11', 1000, 'sin-registro'],
    ]);
    expect(pendingStatements(statements).map((s) => s.key)).toEqual(['2026-12']);
    expect(totalDebt(statements)).toBe(350.3); // el corte anterior no es deuda
  });

  it('vence después del 5 y deja de ser deuda al pagarse', () => {
    expect(estados('2027-01-05T23:00')['2026-12']).toBe('por-pagar');
    expect(estados('2027-01-06T00:30')['2026-12']).toBe('vencido');
    expect(estados('2027-01-06T00:30', [pago('2026-12', 300.3)])['2026-12']).toBe('pagado');
    expect(totalDebt(buildStatements(cargos, [pago('2026-12', 300.3)], peru('2026-12-25T10:00')))).toBe(50);
  });

  it('muestra el corte actual aunque no tenga cargos', () => {
    expect(buildStatements([], [], peru('2026-12-25T10:00'))).toMatchObject([{ key: '2027-01', total: 0, status: 'acumulando' }]);
  });

  it('solo resta de los ahorros los pagos descontados', () => {
    expect(paidFromSavings([pago('2026-12', 300.3), pago('2026-11', 1000, false)])).toBe(300.3);
  });
});
