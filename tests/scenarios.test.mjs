import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import {
  SCENARIOS, SIZE, MAP_SIZES, citySize, cityHall, mapOffset, createScenarioTiles,
} from '../scenarios.mjs'

const legacyFingerprints = {
  minato: 'f85fa5c9e918faca39d93643f914153fd5815087a0da662782ec72a0c0978a20',
  harbor: '95cd5af325e0d69840a61ebc8db76fda0db1ee3f9e6c08a906968fa220f2f55d',
  mining: '8427ad620167590e73d0719ce2a7ff1024888e332d1255cbc09df2fc9025fc6b',
  tourism: '6e15a9fc3ecd0bff9924e10f30bbadf204fc4ff4a21cef0614730783dbe49f6d',
  farmland: '16b9e3276f5276b39f3dd9d77115b284337f89f319bbafb89f2763f6d772fbd0',
  lake: 'b06d480f89030079e845f603e3ea7e96e1bdcb92624cde188f5da8b6a15c6bdb',
  logistics: 'c5285d21a7df40c776ce599ead4b7af99350930ad5a213ad95d8fa7337f635fb',
  heritage: 'edce428e47cd4f6c390cd1b7a0dee6d4e4a712fc322fb42444b320c787c2bc41',
}

function neighbors(index, size) {
  const x = index % size
  const y = Math.floor(index / size)
  return [
    y > 0 ? index - size : -1,
    x + 1 < size ? index + 1 : -1,
    y + 1 < size ? index + size : -1,
    x > 0 ? index - 1 : -1,
  ].filter((candidate) => candidate >= 0)
}

function roadNetwork(tiles, size, origin) {
  const reachable = new Set([origin])
  for (const tile of reachable) {
    for (const neighbor of neighbors(tile, size)) {
      if (tiles[neighbor].type === 'road') reachable.add(neighbor)
    }
  }
  return reachable
}

test('18-tile scenarios retain their original worlds', () => {
  for (const [scenario, expected] of Object.entries(legacyFingerprints)) {
    const tiles = createScenarioTiles(scenario)
    assert.equal(tiles.length, 324, scenario)
    const signature = createHash('sha256').update(JSON.stringify(tiles)).digest('hex')
    assert.equal(signature, expected, scenario)
  }
  assert.deepEqual(createScenarioTiles('unrecognized', 30), createScenarioTiles())
})

test('size helpers resolve supported sizes and infer older saves by their tile count', () => {
  assert.equal(citySize({ tiles: Array(324) }), SIZE)
  assert.equal(citySize({ tiles: Array(1024) }), 32)
  assert.equal(citySize({ size: 18, tiles: Array(1024) }), 32)
  assert.equal(citySize({ size: 29, tiles: Array(30) }), SIZE)
  assert.deepEqual(cityHall(32), { x: 14, y: 15 })
})

test('larger worlds center the original development and connect their new roads', () => {
  for (const scenario of Object.keys(SCENARIOS)) {
    const original = createScenarioTiles(scenario)
    for (const size of MAP_SIZES.slice(1)) {
      const label = scenario + ' ' + size
      const offset = mapOffset(size)
      const tiles = createScenarioTiles(scenario, size)
      const hall = cityHall(size)
      const hallIndex = hall.y * size + hall.x
      assert.equal(tiles.length, size ** 2, label)
      assert.equal(tiles[hallIndex].type, 'cityhall', label)
      assert.equal(tiles.filter((tile) => tile.type === 'cityhall').length, 1, label)
      const connected = roadNetwork(tiles, size, hallIndex)
      let outsideRoads = 0
      for (let index = 0; index < tiles.length; index++) {
        const x = index % size - offset
        const y = Math.floor(index / size) - offset
        const tile = tiles[index]
        if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) {
          const before = original[y * SIZE + x]
          if (before.resource || (before.type !== 'water' && before.type !== 'grass')) {
            assert.deepEqual(tile, before, label + ' core ' + x + ',' + y)
          }
        } else if (tile.type === 'road') {
          assert.ok(connected.has(index), label + ' outer road ' + x + ',' + y)
          outsideRoads++
        }
      }
      assert.ok(outsideRoads > 0, label)
      for (const [x, y] of [[6, 9], [9, 5]]) {
        const project = (y + offset) * size + x + offset
        assert.equal(tiles[project].type, 'grass', label + ' starter lot')
        assert.ok(neighbors(project, size).some((index) => connected.has(index)), label + ' starter access')
      }
    }
  }
})

test('resource scenarios gain outward parcels on suitable terrain', () => {
  for (const [scenario, { resource }] of Object.entries(SCENARIOS)) {
    if (!resource) continue
    let previousCount = 0
    for (const size of MAP_SIZES) {
      const label = scenario + ' ' + size
      const tiles = createScenarioTiles(scenario, size)
      const offset = mapOffset(size)
      let count = 0
      for (let index = 0; index < tiles.length; index++) {
        const tile = tiles[index]
        if (!tile.resource) continue
        assert.equal(tile.resource, resource, label)
        count++
        const x = index % size - offset
        const y = Math.floor(index / size) - offset
        if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) continue

        assert.equal(tile.type, 'grass', label)
        const adjacent = neighbors(index, size).map((neighbor) => tiles[neighbor])
        assert.ok(adjacent.some((neighbor) => neighbor.type === 'grass' || neighbor.type === 'road'), label)
        if (resource === 'harbor' || resource === 'freshwater') {
          assert.ok(adjacent.some((neighbor) => neighbor.terrain === 'water'), label + ' shoreline')
        }
        if (resource === 'junction') {
          assert.ok(adjacent.some((neighbor) => neighbor.type === 'road'), label + ' trunk road')
        }
      }
      assert.ok(count > previousCount, label)
      previousCount = count
    }
  }
})
