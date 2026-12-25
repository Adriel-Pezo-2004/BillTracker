import { formatNumber } from "@/lib/format"

const STEPS = [1, 2, 2.5, 5, 10]

/** Marcas de eje en números redondos que cubren de `min` a `max`. */
function ticksBetween(low: number, high: number, count: number) {
  if (low === high) return [low, low + 1]
  const rough = (high - low) / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = (STEPS.find((factor) => factor * power >= rough) ?? 10) * power
  const first = Math.floor(low / step)
  const last = Math.ceil(high / step)
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}

/** Con el cero incluido: las barras y las áreas se comparan desde ahí. */
export function niceTicks(min: number, max: number, count = 4) {
  return ticksBetween(Math.min(min, 0), Math.max(max, 0), count)
}

/**
 * Para una línea. Si los valores cambian poco frente a su tamaño, el eje se acerca a ellos
 * en vez de empezar en cero; si no, se vería plana.
 */
export function lineTicks(min: number, max: number, count = 4) {
  const isFar = min > 0 || max < 0
  const isSteady = max - min < 0.3 * Math.max(Math.abs(min), Math.abs(max))
  return isFar && isSteady && max > min ? ticksBetween(min, max, count) : niceTicks(min, max, count)
}

/** Un solo estilo por eje: en miles solo si todas las marcas se leen bien con un decimal. */
export function formatTicks(ticks: number[]) {
  const largest = Math.max(...ticks.map(Math.abs))
  const inThousands = largest >= 10_000 && ticks.every((tick) => tick % 100 === 0)
  const values = inThousands ? ticks.map((tick) => tick / 1000) : ticks
  const decimals = [0, 1].find((count) => values.every((value) => Number(value.toFixed(count)) === value)) ?? 2
  return values.map((value) => (value === 0 ? "0" : `${formatNumber(value, decimals)}${inThousands ? "K" : ""}`))
}
