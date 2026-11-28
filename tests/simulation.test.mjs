import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advanceMonth, buildTile, cancelEvent, cancelProject, changeStaff, createCity,
  createProject, decideProject, eventCost, getMetrics, getResourceInfo, migrateCity, negotiate, scheduleEvent,
  selectBid, setTax, submitReview, tileAt, tileIssue, DEPARTMENTS, SIZE,
} from '../simulation.mjs'
import { SCENARIOS } from '../scenarios.mjs'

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

  assert.equal(changeStaff(city, 'roads', 1), null)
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

test('older city saves keep their progress and map while staff transfers into expanded departments', () => {
  const city = createCity()
  submitReview(city, city.projects[0].id)
  advanceMonth(city)
  decideProject(city, city.projects[0].id, true)
  city.departments = { planning: 4, finance: 3, publicworks: 5, community: 6 }
  delete city.scenario

  const migrated = migrateCity(JSON.parse(JSON.stringify(city)))
  assert.equal(migrated.scenario, 'minato')
  assert.equal(migrated.departments.planning, 4)
  assert.equal(migrated.departments.finance, 3)
  assert.equal(migrated.departments.roads, 5)
  assert.equal(migrated.departments.tourism, 5)
  assert.equal(Object.keys(migrated.departments).length, Object.keys(DEPARTMENTS).length)
  assert.deepEqual(migrated.tiles, city.tiles)
  assert.deepEqual(migrated.projects, city.projects)
  assert.equal(migrated.funds, city.funds)
  assert.equal(migrated.month, city.month)
  advanceMonth(migrated)
  assert.equal(migrated.projects[0].remaining, city.projects[0].remaining - 1)
})

test('each specialized city can develop and staff its resource without altering its terrain', () => {
  for (const [id, scenario] of Object.entries(SCENARIOS)) {
    if (!scenario.resource) continue
    const city = createCity(id)
    const siteIndex = city.tiles.findIndex((tile, index) => tile.resource === scenario.resource &&
      !tileIssue(city, index % SIZE, Math.floor(index / SIZE), 'resource'))
    assert.ok(siteIndex >= 0, id)
    const x = siteIndex % SIZE
    const y = Math.floor(siteIndex / SIZE)
    const opportunity = getResourceInfo(city, x, y)
    assert.ok(opportunity.facility, id)
    const before = getMetrics(city)
    const funds = city.funds
    assert.equal(buildTile(city, x, y, 'resource'), null)
    assert.equal(city.funds, funds - opportunity.cost)
    assert.equal(getMetrics(city).resourceSites, before.resourceSites + 1)
    assert.equal(getMetrics(city).resourceIncome, before.resourceIncome + opportunity.income)
    assert.equal(getMetrics(city).resourceJobs, before.resourceJobs + opportunity.jobs)
    assert.equal(changeStaff(city, opportunity.department, 1), null)
    assert.ok(getResourceInfo(city, x, y).income > opportunity.income)
    assert.equal(buildTile(city, x, y, 'bulldoze'), null)
    assert.equal(tileAt(city, x, y).resource, scenario.resource)
    assert.equal(getMetrics(city).resourceSites, before.resourceSites)
  }
})

test('department assignments affect roads, services, approvals, and public outreach', () => {
  const city = createCity()
  const initial = getMetrics(city)
  assert.equal(initial.balance, 293)
  changeStaff(city, 'roads', 1)
  changeStaff(city, 'health', 1)
  changeStaff(city, 'finance', 1)
  changeStaff(city, 'contracts', 1)
  changeStaff(city, 'pr', 1)
  const next = getMetrics(city)
  assert.ok(next.roadUpkeep < initial.roadUpkeep)
  assert.ok(next.service > initial.service)
  assert.equal(next.reviewCapacity, initial.reviewCapacity + 1)
  assert.equal(next.eventCapacity, initial.eventCapacity + 1)
  assert.ok(next.prReach > initial.prReach)
})
