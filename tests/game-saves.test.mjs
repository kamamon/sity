import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mapSlot, parseMapSlot, readGame, writeGame } from '../game-saves.mjs'
import { MAP_SIZES, SCENARIOS, SIZE } from '../scenarios.mjs'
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

function savedCity(scenario, month, size = SIZE) {
  return {
    ...(size === SIZE ? {} : { size }),
    scenario, month, funds: 24800 - month, tax: 9, approval: 72, population: 1280 + month,
    tiles: Array.from({ length: size * size }, () => ({ type: 'grass', level: 0 })),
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

test('map slots retain base identifiers and reject ambiguous or invalid dimensions', () => {
  assert.equal(mapSlot('minato'), 'minato')
  for (const scenario of scenarioIds) {
    for (const size of MAP_SIZES) {
      const slot = mapSlot(scenario, size)
      assert.equal(slot, size === SIZE ? scenario : `${scenario}:${size}`)
      assert.deepEqual(parseMapSlot(slot), { scenario, size })
    }
  }
  for (const invalid of [null, 'constructor', 'minato:18', 'minato:032', 'minato:32:24', 'minato:23']) {
    assert.equal(parseMapSlot(invalid), null)
  }
  assert.equal(mapSlot('minato', '32'), null)
})

test('several sizes for the same map have independent save history and active selection', () => {
  const storage = memoryStorage()
  const slots = Object.fromEntries(MAP_SIZES.map(size => [mapSlot('minato', size), createCity('minato', size)]))
  const selected = mapSlot('minato', 40)
  writeGame(storage, { active: selected, slots })

  const game = readGame(storage)
  assert.deepEqual(game, { active: selected, slots })
  advanceMonth(game.slots[selected])
  game.active = mapSlot('minato', 64)
  writeGame(storage, game)
  const resumed = readGame(storage)
  assert.equal(resumed.active, 'minato:64')
  assert.equal(resumed.slots[selected].month, slots[selected].month + 1)
  for (const id of Object.keys(slots)) {
    if (id !== selected) assert.deepEqual(resumed.slots[id], slots[id])
  }
})

test('expanded slots accept raw saves and reject wrong city metadata, tile lengths and packed indexes', () => {
  const valid = savedCity('minato', 2, 32)
  const absentSize = savedCity('minato', 2, 24)
  delete absentSize.size
  const slots = {
    'minato:24': absentSize,
    'minato:32': valid,
    'minato:40': { ...savedCity('minato', 2, 40), scenario: otherScenario },
    'minato:48': { ...savedCity('minato', 2, 48), size: 32 },
    'minato:64': { ...savedCity('minato', 2, 64), tiles: [] },
    [`${otherScenario}:24`]: { ...savedCity(otherScenario, 2, 24), tiles: { palette: [{ type: 'grass', level: 0 }], cells: Array(576).fill(1) } },
  }
  const storage = memoryStorage({ [saveKey]: JSON.stringify({ version: 2, active: 'minato:48', slots }) })
  assert.deepEqual(readGame(storage), { active: 'minato:48', slots: { 'minato:32': valid } })
})

test('packed expanded tiles preserve metadata and shrink the saved footprint', () => {
  const storage = memoryStorage()
  const slot = mapSlot('minato', 64)
  const city = savedCity('minato', 5, 64)
  city.tiles[0] = { type: 'road', terrain: 'water', level: 0 }
  city.tiles[3000] = { type: 'resource', resource: 'ore', landscape: 'rock', quality: 89, level: 1 }
  const game = { active: slot, slots: { [slot]: city } }
  writeGame(storage, game)

  assert.ok(storage.getItem(saveKey).length < JSON.stringify({ version: 2, ...game }).length / 5)
  const resumed = readGame(storage)
  assert.deepEqual(resumed, game)
  assert.notEqual(resumed.slots[slot].tiles[1], resumed.slots[slot].tiles[2])
})

test('write errors are reported to the caller and earlier campaign saves stay intact', () => {
  const storage = memoryStorage()
  const initial = { active: 'minato', slots: { minato: savedCity('minato', 2) } }
  writeGame(storage, initial)
  const quota = new Error('Quota exceeded')
  storage.setItem = () => { throw quota }
  const updated = { ...initial, active: 'minato:64', slots: { ...initial.slots, 'minato:64': savedCity('minato', 0, 64) } }
  assert.throws(() => writeGame(storage, updated), error => error === quota)
  assert.deepEqual(readGame(storage), initial)
})
