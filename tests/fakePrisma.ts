// Doble en memoria de PrismaClient con la semántica que importa para el control de acceso:
// - los filtros `undefined` se ignoran (igual que en Prisma)
// - update/delete sin coincidencias lanzan P2025, y repetir un id al crear, P2002
// - `data` puede cambiar userId o la relación `usuario` si la ruta lo permite

type Row = Record<string, unknown> & { usuario?: { connect: { id: string } } };
type Args = { where?: Row; data?: Row };

// Igualdad o rango de fechas { gte, lt }
function matchesValue(actual: unknown, expected: unknown) {
  if (typeof expected !== 'object' || expected === null || !('gte' in expected)) return actual === expected;
  const { gte, lt } = expected as { gte: Date; lt: Date };
  return (actual as Date) >= gte && (actual as Date) < lt;
}

const matches = (row: Row, where: Row = {}) =>
  Object.entries(where).every(([key, value]) => value === undefined || matchesValue(row[key], value));

function toColumns({ usuario, ...data }: Row): Row {
  const columns = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
  return usuario ? { ...columns, userId: usuario.connect.id } : columns;
}

class FakeModel {
  rows: Row[] = [];
  private nextId = 1;

  private find(where?: Row) {
    return this.rows.find((row) => matches(row, where));
  }

  private findOrThrow(where?: Row) {
    const row = this.find(where);
    if (!row) throw Object.assign(new Error('Record not found'), { code: 'P2025' });
    return row;
  }

  findMany = async ({ where }: Args = {}) => this.rows.filter((row) => matches(row, where));
  findFirst = async ({ where }: Args = {}) => this.find(where) ?? null;
  findUnique = async ({ where }: Args) => this.find(where) ?? null;

  create = async ({ data = {} }: Args) => {
    const row = { id: `new-${this.nextId++}`, fecha: new Date(), ...toColumns(data) };
    if (this.rows.some(({ id }) => id === row.id)) throw Object.assign(new Error('Duplicate'), { code: 'P2002' });
    this.rows.push(row);
    return row;
  };

  update = async ({ where, data = {} }: Args) => Object.assign(this.findOrThrow(where), toColumns(data));

  delete = async ({ where }: Args) => {
    const row = this.findOrThrow(where);
    this.rows = this.rows.filter((other) => other !== row);
    return row;
  };
}

/** Contadores de lib/rate-limit.ts, por _id */
export const counters = new Map<string, number>();

type RawCommand = {
  findAndModify?: string;
  query?: { _id: string };
  delete?: string;
  deletes?: { q: { _id: string } }[];
};

export const db = {
  user: new FakeModel(),
  gastos: new FakeModel(),
  ingresos: new FakeModel(),
  tarjetaCredito: new FakeModel(),
  pagoTarjeta: new FakeModel(),
  // Solo los comandos que usa lib/rate-limit.ts
  $runCommandRaw: async ({ query, deletes }: RawCommand) => {
    deletes?.forEach(({ q }) => counters.delete(q._id));
    if (!query) return { ok: 1 };
    const count = (counters.get(query._id) ?? 0) + 1;
    counters.set(query._id, count);
    return { ok: 1, value: { _id: query._id, count } };
  },
};

// `new PrismaClient()` devuelve siempre la misma base en memoria
export class PrismaClient {
  constructor() {
    return db as unknown as PrismaClient;
  }
}
