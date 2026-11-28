import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advanceMonth, buildTile, cancelEvent, cancelProject, changeStaff, createCity,
  createProject, decideProject, eventCost, getMetrics, negotiate, scheduleEvent,
  selectBid, setTax, submitReview, tileAt,
} from '../simulation.mjs'

test('contract revisions restart review and an accepted contract is paid once', () => {
  const city = createCity()
  const [park] = city.projects
  assert.equal(selectBid(city, park.id, 0), null)
  assert.equal(negotiate(city, park.id, 'speed'), null)
  assert.equal(park.quote.months, park.bids[0].months - 1)
  assert.equal(submitReview(city, park.id), null)
  advanceMonth(city)
  assert.equal(park.status, 'decision')

  assert.equal(negotiate(city, park.id, 'quality'), null)
  assert.equal(park.status, 'estimate')
  assert.ok(decideProject(city, park.id, true))
  assert.equal(submitReview(city, park.id), null)
  advanceMonth(city)
  const before = city.funds
  assert.equal(decideProject(city, park.id, true), null)
  assert.equal(city.funds, before - park.quote.cost)
  assert.ok(decideProject(city, park.id, true))
  assert.equal(city.funds, before - park.quote.cost)

  const months = park.remaining
  for (let i = 0; i < months; i += 1) advanceMonth(city)
  assert.equal(park.status, 'complete')
  assert.deepEqual(tileAt(city, park.x, park.y), { type: 'civicpark', level: 1, quality: park.quote.quality })
})

test('funded works follow contract order and can advance in parallel with more supervisors', () => {
  const city = createCity()
  const [park, clinic] = city.projects
  submitReview(city, park.id)
  submitReview(city, clinic.id)
  advanceMonth(city)
  decideProject(city, clinic.id, true)
  decideProject(city, park.id, true)
  advanceMonth(city)
  assert.equal(clinic.remaining, clinic.quote.months - 1)
  assert.equal(park.remaining, park.quote.months)

  assert.equal(changeStaff(city, 'publicworks', 1), null)
  advanceMonth(city)
  assert.equal(clinic.remaining, clinic.quote.months - 2)
  assert.equal(park.remaining, park.quote.months - 1)
})

test('roads connect development and reserved public sites cannot be built over', () => {
  const city = createCity()
  const [park] = city.projects
  assert.ok(buildTile(city, park.x, park.y, 'park'))
  assert.equal(cancelProject(city, park.id), null)
  assert.equal(createProject(city, 'transit', park.x, park.y), null)
  assert.ok(buildTile(city, 0, 1, 'residential'))
  assert.equal(buildTile(city, 0, 7, 'road'), null)
  assert.equal(buildTile(city, 0, 6, 'residential'), null)

  const bridge = tileAt(city, 12, 7)
  assert.equal(bridge.terrain, 'water')
  assert.equal(bridge.type, 'road')
  assert.equal(buildTile(city, 12, 7, 'bulldoze'), null)
  assert.equal(tileAt(city, 12, 7).type, 'water')
  assert.equal(buildTile(city, 12, 7, 'road'), null)
  assert.equal(tileAt(city, 12, 7).type, 'road')
})

test('events make one booking charge and survive saving and resuming', () => {
  const city = createCity()
  const input = { type: 'campaign', channel: 'transitads', offset: 2, scale: 2 }
  const cost = eventCost(input.type, input.channel, input.scale)
  assert.equal(scheduleEvent(city, input), null)
  assert.equal(city.funds, 24800 - cost)
  const resumedCity = JSON.parse(JSON.stringify(city))
  advanceMonth(resumedCity)
  assert.equal(resumedCity.events[0].status, 'scheduled')
  advanceMonth(resumedCity)
  assert.equal(resumedCity.events[0].status, 'complete')
  assert.ok(resumedCity.events[0].attendance > 0)
  assert.ok(resumedCity.publicity.residential > resumedCity.publicity.commercial)
  assert.ok(cancelEvent(resumedCity, resumedCity.events[0].id))
})

test('tax changes yield more revenue and affect later approval', () => {
  const city = createCity()
  const comparison = createCity()
  assert.ok(setTax(city, 17))
  assert.equal(setTax(city, 14), null)
  assert.ok(getMetrics(city).income > getMetrics(comparison).income)
  advanceMonth(city)
  advanceMonth(comparison)
  assert.ok(city.approval < comparison.approval)
})
