import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readGame, writeGame } from '../game-saves.mjs'
import { SCENARIOS, SIZE } from '../scenarios.mjs'
import { advanceMonth, createCity } from '../simulation.mjs'

const legacyKey = 'minato-city-v1'
const saveKey = 'minato-city-v2'
const scenarioIds = Object.keys(SCENARIOS)
const otherScenario = scenarioIds.find(id => id !== 'minato')

function memoryStorage(initial = {}) {
  const items = new Map(Object.entries(initial))
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  }
}

function savedCity(scenario, month) {
  return {
    scenario, month, funds: 24800 - month, tax: 9, approval: 72, population: 1280 + month,
    tiles: Array.from({ length: SIZE * SIZE }, () => ({ type: 'grass', level: 0 })),
    departments: {}, publicity: {}, projects: [], events: [], logs: [], lastBalance: 0,
    lastPopulationChange: 0, nextProject: 1, nextEvent: 1, nextReview: 1, nextContract: 1,
  }
}

test('empty or inaccessible browser storage starts in minato', () => {
  const expected = { active: 'minato', slots: {} }
  assert.deepEqual(readGame(memoryStorage()), expected)
  assert.deepEqual(readGame({ getItem() { throw new Error('Read blocked') } }), expected)
})

test('legacy minato progress can be resumed and the legacy record is preserved', () => {
  const city = savedCity('minato', 4)
  delete city.scenario
  const legacy = JSON.stringify({ version: 1, city })
  const storage = memoryStorage({ [legacyKey]: legacy, [saveKey]: '{bad json' })

  const game = readGame(storage)
  assert.deepEqual(game, { active: 'minato', slots: { minato: city } })
  game.slots.minato.month += 1
  writeGame(storage, game)
  assert.equal(storage.getItem(legacyKey), legacy)
  assert.equal(JSON.parse(storage.getItem(saveKey)).version, 2)
  assert.deepEqual(readGame(storage), game)
})

test('each scenario resumes its own progress and active selection', () => {
  const storage = memoryStorage()
  const slots = Object.fromEntries(scenarioIds.map(id => [id, createCity(id)]))
  writeGame(storage, { active: otherScenario, slots })

  const game = readGame(storage)
  assert.deepEqual(game, { active: otherScenario, slots })
  game.active = 'minato'
  advanceMonth(game.slots.minato)
  writeGame(storage, game)

  const resumed = readGame(storage)
  assert.equal(resumed.active, 'minato')
  assert.equal(resumed.slots.minato.month, slots.minato.month + 1)
  assert.deepEqual(resumed.slots[otherScenario], slots[otherScenario])
})

test('corrupted individual slots and unknown keys do not discard valid progress', () => {
  const [damagedId, wrongScenarioId] = scenarioIds.filter(id => !['minato', otherScenario].includes(id))
  const valid = savedCity(otherScenario, 13)
  const damaged = savedCity(damagedId, 2)
  damaged.tiles.pop()
  const legacy = savedCity('minato', 2)
  delete legacy.scenario
  const storage = memoryStorage({
    [legacyKey]: JSON.stringify({ version: 1, city: legacy }),
    [saveKey]: JSON.stringify({
      version: 2,
      active: 'constructor',
      slots: {
        minato: { ...savedCity('minato', 5), projects: null },
        [otherScenario]: valid,
        [damagedId]: damaged,
        [wrongScenarioId]: savedCity(otherScenario, 3),
        constructor: valid,
      },
    }),
  })

  assert.deepEqual(readGame(storage), { active: 'minato', slots: { minato: legacy, [otherScenario]: valid } })
})

test('a selected scenario without a valid slot can start fresh', () => {
  const storage = memoryStorage()
  const minato = savedCity('minato', 2)
  writeGame(storage, { active: otherScenario, slots: { minato } })
  assert.deepEqual(readGame(storage), { active: otherScenario, slots: { minato } })
})

test('write errors are reported to the caller', () => {
  const quota = new Error('Quota exceeded')
  const storage = { setItem() { throw quota } }
  assert.throws(() => writeGame(storage, { active: 'minato', slots: {} }), error => error === quota)
})
