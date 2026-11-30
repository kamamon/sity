import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advanceMonth, buildTile, cancelEvent, cancelProject, changeStaff, createCity,
  createProject, decideProject, eventCost, eventIssue, getEventTypes, getMetrics, getResourceInfo, migrateCity, negotiate, nextEventOffset, scheduleEvent,
  selectBid, serviceAt, serviceCoverage, setTax, submitReview, tileAt, tileIssue, DEPARTMENTS, PROJECTS, SIZE,
} from '../simulation.mjs'
import { decideCompany, negotiateCompany, setPolicy } from '../civic.mjs'
import { setEconomicPolicy } from '../economy.mjs'
import { cityHall, MAP_SIZES, mapOffset, SCENARIOS } from '../scenarios.mjs'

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
  delete city.size
  delete city.civic
  delete city.economy

  const migrated = migrateCity(JSON.parse(JSON.stringify(city)))
  assert.equal(migrated.scenario, 'minato')
  assert.equal(migrated.size, SIZE)
  assert.equal(migrated.departments.planning, 4)
  assert.equal(migrated.departments.finance, 3)
  assert.equal(migrated.departments.roads, 5)
  assert.equal(migrated.departments.tourism, 5)
  assert.equal(Object.keys(migrated.departments).length, Object.keys(DEPARTMENTS).length)
  assert.deepEqual(migrated.tiles, city.tiles)
  assert.deepEqual(migrated.projects, city.projects)
  assert.ok(migrated.civic)
  assert.deepEqual(migrated.economy.history, [])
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

test('annual events follow local seasons and large events reserve additional operating slots', () => {
  const city = createCity()
  const bay = createCity('harbor')
  assert.equal(nextEventOffset(city, 'sakura'), 11)
  assert.match(eventIssue(city, 'sakura', 1), /3月・4月/)
  assert.equal(nextEventOffset(bay, 'port'), 1)
  assert.ok(!Object.hasOwn(getEventTypes(city), 'port'))
  assert.ok(Object.hasOwn(getEventTypes(bay), 'port'))

  const setting = { channel: 'bulletin', offset: 3, scale: 1 }
  assert.equal(scheduleEvent(city, { ...setting, type: 'fireworks' }), null)
  assert.equal(scheduleEvent(city, { ...setting, type: 'festival' }), null)
  assert.match(eventIssue(city, 'market', 3), /開催枠/)
  assert.equal(changeStaff(city, 'pr', 1), null)
  assert.equal(scheduleEvent(city, { ...setting, type: 'market' }), null)
  for (let i = 0; i < 3; i += 1) advanceMonth(city)
  assert.ok(city.events[0].attendance > city.events[1].attendance)
  assert.ok(city.events[0].result.commercial > city.events[1].result.commercial)
})

test('seasonal disaster preparation improves preparedness for three months', () => {
  const city = createCity()
  const initial = getMetrics(city).preparedness
  assert.equal(nextEventOffset(city, 'drill'), 4)
  assert.equal(scheduleEvent(city, { type: 'drill', channel: 'bulletin', offset: 4, scale: 1 }), null)
  for (let i = 0; i < 4; i += 1) advanceMonth(city)
  assert.equal(getMetrics(city).preparedness, initial + 23)
  for (let i = 0; i < 2; i += 1) advanceMonth(city)
  assert.equal(getMetrics(city).preparedness, initial + 23)
  advanceMonth(city)
  assert.equal(getMetrics(city).preparedness, initial)
})

test('a September preparedness drill reduces repairs in the same monthly settlement', () => {
  const control = createCity()
  const prepared = createCity()
  for (let i = 0; i < 4; i += 1) {
    advanceMonth(control)
    advanceMonth(prepared)
  }
  const forecast = getMetrics(control).balance
  assert.equal(scheduleEvent(prepared, { type: 'drill', channel: 'bulletin', offset: 1, scale: 1 }), null)
  advanceMonth(control)
  advanceMonth(prepared)
  const originalRepairs = forecast - control.lastBalance
  const preparedRepairs = forecast + prepared.events[0].result.receipts - prepared.lastBalance
  assert.ok(originalRepairs > preparedRepairs)
  assert.ok(preparedRepairs > 0)
})

test('public safety, healthcare and childcare facilities contribute only after the works open', () => {
  const facilities = [
    ['policestation', 7, 9, 'safetyScore'],
    ['daycare', 11, 8, 'childcareCapacity'],
    ['hospital', 4, 5, 'medicalCapacity'],
  ]
  for (const [type, x, y, civicMeasure] of facilities) {
    const city = createCity()
    const service = serviceAt(city, x, y)
    assert.equal(createProject(city, type, x, y), null)
    const plan = city.projects.at(-1)
    assert.equal(submitReview(city, plan.id), null)
    advanceMonth(city)
    assert.equal(decideProject(city, plan.id, true), null)
    const beforeOpening = getMetrics(city).civic[civicMeasure]
    assert.equal(serviceAt(city, x, y), service)
    for (let i = 0; i < plan.quote.months; i += 1) advanceMonth(city)
    assert.equal(tileAt(city, x, y).type, type)
    assert.ok(serviceAt(city, x, y) > service)
    assert.ok(getMetrics(city).civic[civicMeasure] > beforeOpening)
  }
})

test('monthly settlement counts civic policy costs and business income once', () => {
  const city = createCity()
  assert.equal(changeStaff(city, 'logistics', 1), null)
  assert.equal(negotiateCompany(city, 'logistics', 0), null)
  advanceMonth(city)

  const withoutAgreement = getMetrics(city)
  const fundsBeforeSigning = city.funds
  assert.equal(decideCompany(city, 'logistics', true), null)
  assert.equal(fundsBeforeSigning - city.funds, 600)
  assert.equal(setPolicy(city, 'patrol', 1), null)

  const forecast = getMetrics(city)
  assert.equal(forecast.expenses - withoutAgreement.expenses, forecast.civic.monthlyCosts)
  assert.equal(forecast.income - withoutAgreement.income, forecast.civic.monthlyRevenue)
  assert.equal(forecast.jobs - withoutAgreement.jobs, forecast.civic.companyJobs)
  const fundsBeforeMonth = city.funds
  advanceMonth(city)
  assert.equal(city.funds - fundsBeforeMonth, forecast.balance)
  assert.equal(city.civic.last.naturalChange, forecast.civic.naturalChange)
})

test('economic measures enter the budget and month-end history includes actual civic counts', () => {
  const city = createCity()
  const before = getMetrics(city)
  assert.equal(setEconomicPolicy(city, 'industryInvestment', 1), null)
  const forecast = getMetrics(city)
  assert.equal(forecast.expenses - before.expenses, forecast.economy.policyCosts)
  assert.equal(forecast.jobs - before.jobs, forecast.economy.addedJobs)
  assert.ok(forecast.economy.annualGDP > 0)
  assert.equal(forecast.taxRevenue, Math.round(forecast.taxBase * city.tax / 100))

  advanceMonth(city)
  const [record] = city.economy.history
  assert.equal(record.month, city.month)
  assert.equal(record.income - record.expenses, city.lastBalance)
  assert.equal(record.funds, city.funds)
  assert.equal(record.civic.incidents, city.civic.last.incidents)
  assert.equal(record.civic.births, city.civic.last.births)
  assert.equal(record.civic.deaths, city.civic.last.deaths)
  assert.equal(record.civic.naturalChange, city.civic.last.naturalChange)
  assert.equal(record.annualGDP, getMetrics(city).economy.annualGDP)

  for (let month = 1; month < 63; month += 1) advanceMonth(city)
  const restored = migrateCity(JSON.parse(JSON.stringify(city)))
  assert.equal(restored.economy.history.length, 60)
  assert.equal(restored.economy.history[0].month, 4)
  assert.deepEqual(restored.economy.history, city.economy.history)
})

test('new public works require suitable land and improve their connected services', () => {
  for (const [type, outcome] of [
    ['library', (city, x, y) => serviceAt(city, x, y)],
    ['vocational', city => getMetrics(city).trainingJobs],
    ['wastewater', city => getMetrics(city).environmentalMitigation],
  ]) {
    const city = createCity()
    if (type === 'wastewater') assert.match(tileIssue(city, 7, 9, type), /水辺/)
    const index = city.tiles.findIndex((_, i) => !tileIssue(city, i % SIZE, Math.floor(i / SIZE), type))
    assert.ok(index >= 0, type)
    const x = index % SIZE
    const y = Math.floor(index / SIZE)
    const initial = outcome(city, x, y)
    assert.equal(createProject(city, type, x, y), null)
    const plan = city.projects.at(-1)
    assert.equal(submitReview(city, plan.id), null)
    advanceMonth(city)
    assert.equal(decideProject(city, plan.id, true), null)
    for (let month = 0; month < plan.quote.months; month += 1) advanceMonth(city)
    assert.equal(tileAt(city, x, y).type, type)
    assert.ok(outcome(city, x, y) > initial, type)
  }
})

test('prepaid maintenance cuts upkeep only for the first twelve months after opening', () => {
  const city = createCity()
  const [park] = city.projects
  assert.equal(negotiate(city, park.id, 'warranty'), null)
  assert.equal(park.quote.cost, Math.round(PROJECTS.civicpark.cost * 1.06))
  assert.equal(submitReview(city, park.id), null)
  advanceMonth(city)
  assert.equal(decideProject(city, park.id, true), null)
  for (let month = 0; month < park.quote.months; month += 1) advanceMonth(city)
  const reducedExpenses = getMetrics(city).expenses
  for (let month = 0; month < 11; month += 1) advanceMonth(city)
  assert.equal(getMetrics(city).expenses, reducedExpenses)
  advanceMonth(city)
  const upkeep = PROJECTS.civicpark.upkeep
  assert.equal(getMetrics(city).expenses - reducedExpenses, upkeep - Math.round(upkeep * 0.75))
})

test('a skills fair changes industrial demand and outreach methods target other effects', () => {
  const city = createCity()
  for (const channel of ['bulletin', 'fm', 'posters']) {
    assert.equal(scheduleEvent(city, { type: 'skills', channel, offset: 1, scale: 1 }), null)
  }
  advanceMonth(city)
  const [bulletin, fm, posters] = city.events.map(event => event.result)
  assert.ok(city.publicity.industrial > 0)
  assert.equal(fm.approval - bulletin.approval, 2)
  assert.ok(posters.residential > bulletin.residential)
  assert.ok(fm.industrial > bulletin.industrial)
})

test('all supported map sizes start with a city hall, connected works and square service coverage', () => {
  for (const size of MAP_SIZES) {
    const city = createCity('minato', size)
    const hall = cityHall(size)
    const offset = mapOffset(size)
    assert.equal(city.size, size)
    assert.equal(city.tiles.length, size * size)
    assert.equal(tileAt(city, hall.x, hall.y).type, 'cityhall')
    assert.equal(tileAt(city, size - 1, size - 1), city.tiles.at(-1))
    assert.equal(tileAt(city, size, size - 1), undefined)
    assert.deepEqual(city.projects.map(({ x, y }) => [x, y]), [[6 + offset, 9 + offset], [9 + offset, 5 + offset]])
    assert.equal(submitReview(city, city.projects[0].id), null)
    const coverage = serviceCoverage(city)
    assert.equal(coverage.length, size * size)
    assert.equal(coverage.at(-1), serviceAt(city, size - 1, size - 1))
    assert.equal(coverage[hall.y * size + hall.x], serviceAt(city, hall.x, hall.y))
    assert.ok(getMetrics(city).capacity > 0)
  }
})

test('access, construction, public services and monthly settlement work at a 64×64 map edge', () => {
  const size = 64
  const city = createCity('minato', size)
  const hall = cityHall(size)
  const edge = size - 1
  city.tiles = Array.from({ length: size * size }, () => ({ type: 'grass', level: 0 }))
  city.tiles[hall.y * size + hall.x] = { type: 'cityhall', level: 0 }
  city.projects = []
  city.population = 0

  assert.equal(buildTile(city, edge, hall.y, 'road'), null)
  assert.match(tileIssue(city, edge, hall.y + 1, 'residential'), /道路/)
  for (let x = hall.x + 1; x < edge; x += 1) {
    assert.equal(buildTile(city, x, hall.y, 'road'), null)
  }
  assert.equal(buildTile(city, edge, hall.y + 1, 'residential'), null)
  assert.equal(tileAt(city, 0, hall.y + 2).type, 'grass')
  assert.ok(getMetrics(city).capacity > 0)
  const baselineService = serviceAt(city, edge, hall.y + 1)
  assert.equal(createProject(city, 'clinic', edge - 1, hall.y + 1), null)
  const [project] = city.projects
  assert.equal(submitReview(city, project.id), null)
  advanceMonth(city)
  assert.equal(decideProject(city, project.id, true), null)
  for (let months = 0; months < project.quote.months; months += 1) advanceMonth(city)
  assert.equal(tileAt(city, edge - 1, hall.y + 1).type, 'clinic')
  const service = serviceAt(city, edge, hall.y + 1)
  assert.ok(service > baselineService)
  assert.equal(serviceCoverage(city)[(hall.y + 1) * size + edge], service)
  assert.equal(city.economy.history.at(-1).month, city.month)

  assert.equal(buildTile(city, edge - 1, hall.y, 'bulldoze'), null)
  assert.equal(getMetrics(city).capacity, 0)
  assert.equal(serviceAt(city, edge, hall.y + 1), baselineService)
})
