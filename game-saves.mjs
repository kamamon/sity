import { MAP_SIZES, SCENARIOS, SIZE } from './scenarios.mjs'

const legacyKey = 'minato-city-v1'
const saveKey = 'minato-city-v2'
const defaultScenario = 'minato'
const cityNumbers = [
  'month', 'funds', 'tax', 'approval', 'population', 'lastBalance', 'lastPopulationChange',
  'nextProject', 'nextEvent', 'nextReview', 'nextContract',
]

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isScenario(value) {
  return typeof value === 'string' && Object.hasOwn(SCENARIOS, value)
}

export function mapSlot(scenario, size = SIZE) {
  if (!isScenario(scenario) || !MAP_SIZES.includes(size)) return null
  return size === SIZE ? scenario : `${scenario}:${size}`
}

export function parseMapSlot(slot) {
  if (typeof slot !== 'string') return null
  const [scenario, suffix] = slot.split(':')
  const size = suffix === undefined ? SIZE : Number(suffix)
  return mapSlot(scenario, size) === slot ? { scenario, size } : null
}

function hasRecords(value) {
  if (!Array.isArray(value)) return false
  for (const record of value) {
    if (!isRecord(record)) return false
  }
  return true
}

function isCity(city, { scenario, size }) {
  return isRecord(city) && cityNumbers.every(key => Number.isFinite(city[key])) &&
    (city.scenario === scenario || (scenario === defaultScenario && city.scenario === undefined)) &&
    (city.size === size || (size === SIZE && city.size === undefined)) &&
    hasRecords(city.tiles) && city.tiles.length === size * size &&
    city.tiles.every(tile => typeof tile.type === 'string' && Number.isFinite(tile.level)) &&
    isRecord(city.departments) && isRecord(city.publicity) &&
    hasRecords(city.projects) && hasRecords(city.events) && hasRecords(city.logs)
}

function packTiles(tiles) {
  const palette = []
  const indices = new Map()
  const cells = tiles.map(tile => {
    const key = JSON.stringify(tile)
    if (!indices.has(key)) {
      indices.set(key, palette.length)
      palette.push(tile)
    }
    return indices.get(key)
  })
  return { palette, cells }
}

function unpackCity(city, dimensions) {
  if (!isRecord(city)) return null
  if (Array.isArray(city.tiles)) return isCity(city, dimensions) ? city : null

  const { palette, cells } = city.tiles ?? {}
  const tileCount = dimensions.size * dimensions.size
  if (!hasRecords(palette) || palette.length > tileCount || !Array.isArray(cells) || cells.length !== tileCount ||
      !cells.every(index => Number.isInteger(index) && index >= 0 && index < palette.length)) return null

  const entries = palette.map(tile => JSON.stringify(tile))
  const restored = { ...city, tiles: cells.map(index => JSON.parse(entries[index])) }
  return isCity(restored, dimensions) ? restored : null
}

function readRecord(storage, key) {
  try {
    return JSON.parse(storage.getItem(key))
  } catch {
    return null
  }
}

export function readGame(storage) {
  const saved = readRecord(storage, saveKey)
  const slots = {}
  let active = defaultScenario

  if (saved?.version === 2) {
    if (parseMapSlot(saved.active)) active = saved.active
    if (isRecord(saved.slots)) {
      for (const [id, city] of Object.entries(saved.slots)) {
        const dimensions = parseMapSlot(id)
        if (!dimensions) continue
        const restored = unpackCity(city, dimensions)
        if (restored) slots[id] = restored
      }
    }
  }

  if (!Object.hasOwn(slots, defaultScenario)) {
    const legacy = readRecord(storage, legacyKey)
    if (legacy?.version === 1 && isCity(legacy.city, { scenario: defaultScenario, size: SIZE })) slots[defaultScenario] = legacy.city
  }

  return { active, slots }
}

export function writeGame(storage, { active, slots }) {
  if (!parseMapSlot(active) || !isRecord(slots)) throw new TypeError('Invalid save slots')
  const storedSlots = Object.fromEntries(Object.entries(slots).map(([id, city]) => {
    const dimensions = parseMapSlot(id)
    if (!dimensions || !isCity(city, dimensions)) throw new TypeError(`Invalid campaign: ${id}`)
    return [id, dimensions.size === SIZE ? city : { ...city, tiles: packTiles(city.tiles) }]
  }))
  storage.setItem(saveKey, JSON.stringify({ version: 2, active, slots: storedSlots }))
}
