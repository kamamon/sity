import { SCENARIOS, SIZE } from './scenarios.mjs'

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

function hasRecords(value) {
  return Array.isArray(value) && value.every(isRecord)
}

function isCity(city, scenario) {
  return isRecord(city) && cityNumbers.every(key => Number.isFinite(city[key])) &&
    (city.scenario === scenario || (scenario === defaultScenario && city.scenario === undefined)) &&
    hasRecords(city.tiles) && city.tiles.length === SIZE * SIZE &&
    city.tiles.every(tile => typeof tile.type === 'string' && Number.isFinite(tile.level)) &&
    isRecord(city.departments) && isRecord(city.publicity) &&
    hasRecords(city.projects) && hasRecords(city.events) && hasRecords(city.logs)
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
    if (isScenario(saved.active)) active = saved.active
    if (isRecord(saved.slots)) {
      for (const [id, city] of Object.entries(saved.slots)) {
        if (isScenario(id) && isCity(city, id)) slots[id] = city
      }
    }
  }

  if (!Object.hasOwn(slots, defaultScenario)) {
    const legacy = readRecord(storage, legacyKey)
    if (legacy?.version === 1 && isCity(legacy.city, defaultScenario)) slots[defaultScenario] = legacy.city
  }

  return { active, slots }
}

export function writeGame(storage, { active, slots }) {
  if (!isScenario(active) || !isRecord(slots)) throw new TypeError('Invalid save slots')
  storage.setItem(saveKey, JSON.stringify({ version: 2, active, slots }))
}
