import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMap } from '../city-map.mjs'
import { createCity } from '../simulation.mjs'

function canvasContext() {
  const noop = () => {}
  return new Proxy({
    offset: [0, 0],
    scaleFactor: 1,
    translate(x, y) {
      this.offset = [x, y]
    },
    scale(x) {
      this.scaleFactor = x
    },
    measureText(text) {
      return { width: text.length * 7 }
    },
    createLinearGradient() {
      return { addColorStop: noop }
    },
    createRadialGradient() {
      return { addColorStop: noop }
    },
  }, { get: (target, key) => key in target ? target[key] : noop })
}

class FakeCanvas extends EventTarget {
  context = canvasContext()
  style = {}
  width = 0
  height = 0

  getContext() {
    return this.context
  }

  getBoundingClientRect() {
    return { width: 390, height: 420, left: 17, top: 63 }
  }

  setAttribute() {}

  setPointerCapture() {}

  matches() {
    return false
  }

  pointer(type, point, id = 1, pointerType = 'touch') {
    const { left, top } = this.getBoundingClientRect()
    const event = new Event(type)
    Object.assign(event, { button: 0, pointerId: id, pointerType, clientX: point.x + left, clientY: point.y + top })
    this.dispatchEvent(event)
  }

  key(key) {
    const event = new Event('keydown', { cancelable: true })
    Object.assign(event, { key })
    this.dispatchEvent(event)
  }
}

function setup(t) {
  const callbacks = new Map()
  let nextFrame = 0
  const globals = {
    document: { createElement: () => new FakeCanvas() },
    window: {
      devicePixelRatio: 2,
      matchMedia: query => ({ matches: query === '(pointer: coarse)' }),
      requestAnimationFrame(callback) {
        callbacks.set(++nextFrame, callback)
        return nextFrame
      },
    },
    ResizeObserver: class {
      observe() {}
    },
  }
  const original = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  }
  t.after(() => {
    for (const [key, descriptor] of Object.entries(original)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  const canvas = new FakeCanvas()
  const selections = []
  const map = createMap(canvas, { onSelect: (x, y, meta) => selections.push({ x, y, input: meta.input }) })
  const draw = () => {
    for (const [id, callback] of callbacks) {
      callbacks.delete(id)
      callback()
    }
  }
  function pointForTile(x, y) {
    const { offset: [left, top], scaleFactor: scale } = canvas.context
    return {
      x: left + (x - y) * 23 * scale,
      y: top + (x + y + 1) * 11.5 * scale,
    }
  }
  function tap(point, dx = 0) {
    canvas.pointer('pointerdown', point)
    canvas.pointer('pointerup', { x: point.x + dx, y: point.y })
  }
  return { canvas, selections, map, draw, pointForTile, tap }
}

test('a 1,024-tile map fits the viewport and can focus a comfortably sized touch target near the edge', t => {
  const { canvas, selections, map, draw, pointForTile, tap } = setup(t)
  const city = createCity('minato', 32)
  assert.equal(city.tiles.length, 1024)
  map.render(city, { tool: 'road' })
  draw()
  const touchScale = canvas.context.scaleFactor
  map.fitView()
  draw()
  assert.ok(canvas.context.scaleFactor < touchScale)
  assert.equal(canvas.width, 780)
  assert.equal(canvas.height, 840)
  const edge = pointForTile(31, 31)
  const { width, height } = canvas.getBoundingClientRect()
  assert.ok(edge.x > 0 && edge.x < width && edge.y > 0 && edge.y < height)
  tap(edge)
  assert.deepEqual(selections, [{ x: 31, y: 31, input: 'touch' }])
  map.focusTile(30, 29, { zoom: true })
  draw()
  assert.ok(canvas.context.scaleFactor * 46 >= 64)
  const focused = pointForTile(30, 29)
  assert.ok(focused.x > 0 && focused.x < width && focused.y > 0 && focused.y < height)
  tap(focused, 5)
  assert.deepEqual(selections.at(-1), { x: 30, y: 29, input: 'touch' })
})

test('touch drag, pinch, and cancellation change the camera without selecting extra tiles', t => {
  const { canvas, selections, map, draw, pointForTile, tap } = setup(t)
  const city = createCity('minato', 32)
  map.render(city, { tool: 'road' })
  draw()
  map.focusTile(16, 16, { zoom: true })
  draw()
  const center = pointForTile(16, 16)
  const initialScale = canvas.context.scaleFactor
  const left = { x: center.x - 45, y: center.y }
  const right = { x: center.x + 45, y: center.y }
  const wideLeft = { x: center.x - 80, y: center.y }
  const wideRight = { x: center.x + 80, y: center.y }
  canvas.pointer('pointerdown', left)
  canvas.pointer('pointerdown', right, 2)
  canvas.pointer('pointermove', wideLeft)
  canvas.pointer('pointermove', wideRight, 2)
  canvas.pointer('pointerup', wideLeft)
  canvas.pointer('pointerup', wideRight, 2)
  draw()
  assert.ok(canvas.context.scaleFactor > initialScale)
  const afterPinch = pointForTile(16, 16)
  assert.ok(Math.abs(afterPinch.x - center.x) < 1)
  assert.ok(Math.abs(afterPinch.y - center.y) < 1)
  assert.equal(selections.length, 0)

  const dragged = { x: afterPinch.x + 42, y: afterPinch.y - 38 }
  canvas.pointer('pointerdown', afterPinch)
  canvas.pointer('pointermove', dragged)
  canvas.pointer('pointerup', dragged)
  draw()
  assert.ok(pointForTile(16, 16).x > afterPinch.x)
  assert.equal(selections.length, 0)

  const target = pointForTile(16, 16)
  canvas.pointer('pointerdown', target)
  canvas.pointer('pointercancel', target)
  canvas.pointer('pointerup', target)
  assert.equal(selections.length, 0)
  tap(target)
  assert.deepEqual(selections, [{ x: 16, y: 16, input: 'touch' }])
})

test('changing map sizes resets keyboard selection and drops any unfinished gesture', t => {
  const { canvas, selections, map, draw } = setup(t)
  const large = createCity('minato', 32)
  map.render(large, { tool: 'road', selected: { x: 30, y: 30 } })
  draw()
  canvas.key('ArrowRight')
  canvas.key('ArrowRight')
  canvas.key('ArrowDown')
  canvas.key('Enter')
  assert.deepEqual(selections.at(-1), { x: 31, y: 31, input: 'keyboard' })

  const small = createCity('minato', 18)
  map.render(small, { tool: 'road' })
  draw()
  canvas.key('Enter')
  const { x, y, input } = selections.at(-1)
  assert.equal(input, 'keyboard')
  assert.ok(x >= 0 && x < 18)
  assert.ok(y >= 0 && y < 18)

  const center = { x: 195, y: 210 }
  const count = selections.length
  canvas.pointer('pointerdown', center)
  map.render(large, { tool: 'road' })
  draw()
  canvas.pointer('pointerup', center)
  assert.equal(selections.length, count)
})
