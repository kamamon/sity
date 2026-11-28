import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  COMPANIES, POLICIES, advanceCivicMonth, civicMetrics, companyIssue, createCivicState,
  decideCompany, endCompany, migrateCivicState, negotiateCompany, setPolicy,
} from '../civic.mjs'

const baseMetrics = { service: 68, jobs: 700, capacity: 1480 }

function sampleCity() {
  return {
    month: 0, population: 1280, funds: 24800, approval: 72, logs: [],
    departments: { logistics: 2, industry: 2, health: 2, safety: 1, families: 2 },
    civic: createCivicState(),
  }
}

test('expanding civic policies changes safety, birth and health projections and budget', () => {
  const city = sampleCity()
  const before = civicMetrics(city, baseMetrics)
  const expansions = ['patrol', 'lighting', 'fraud', 'childcare', 'postpartum', 'familyHousing', 'afterHours', 'checkups', 'homeCare']
  for (const id of expansions) assert.equal(setPolicy(city, id, 1), null)
  assert.ok(setPolicy(city, 'patrol', -1))
  assert.ok(setPolicy(city, 'patrol', 3))
  assert.ok(setPolicy(city, 'constructor', 1))

  const after = civicMetrics(city, baseMetrics)
  assert.equal(before.monthlyCosts, 0)
  assert.equal(after.monthlyCosts, expansions.reduce((sum, id) => sum + POLICIES[id].levels[1].cost, 0))
  assert.ok(after.safetyScore > before.safetyScore)
  assert.ok(after.crimeRate < before.crimeRate)
  assert.ok(after.childcareCoverage > before.childcareCoverage)
  assert.ok(after.birthRate > before.birthRate)
  assert.ok(after.medicalCoverage > before.medicalCoverage)
  assert.ok(after.deathRate < before.deathRate)
})

test('connected civic buildings contribute additional capacity and safety', () => {
  const city = sampleCity()
  const before = civicMetrics(city, baseMetrics)
  const after = civicMetrics(city, baseMetrics, { clinics: 1, hospitals: 1, daycares: 1, policeStations: 1 })
  assert.equal(after.childcareCapacity, before.childcareCapacity + 48)
  assert.equal(after.medicalCapacity, before.medicalCapacity + 54 + 142)
  assert.ok(after.safetyScore > before.safetyScore)
})

test('corporate negotiations need staff, review reopens on revision and costs are paid once', () => {
  const city = sampleCity()
  const funds = city.funds
  city.departments.logistics = 1
  assert.ok(companyIssue(city, 'logistics'))
  assert.ok(negotiateCompany(city, 'logistics', 0))
  city.departments.logistics = 2
  assert.equal(negotiateCompany(city, 'logistics', 0), null)
  assert.equal(city.civic.companies.logistics.status, 'review')
  assert.equal(civicMetrics(city, baseMetrics).companyJobs, 0)
  assert.ok(decideCompany(city, 'logistics', true))
  city.month += 1
  assert.equal(negotiateCompany(city, 'logistics', 1), null)
  assert.ok(decideCompany(city, 'logistics', true))
  city.month += 1
  const chosen = COMPANIES.logistics.offers[1]
  city.funds = chosen.signingCost - 1
  assert.ok(decideCompany(city, 'logistics', true))
  city.funds = funds
  assert.equal(decideCompany(city, 'logistics', true), null)
  assert.equal(city.funds, funds - chosen.signingCost)
  assert.match(city.logs[0].text, /協定を締結/)
  assert.ok(decideCompany(city, 'logistics', true))
  assert.equal(city.funds, funds - chosen.signingCost)
  assert.ok(negotiateCompany(city, 'logistics', 2))

  const metrics = civicMetrics(city, baseMetrics)
  assert.equal(metrics.companyCosts, chosen.monthlyCost)
  assert.equal(metrics.monthlyRevenue, chosen.monthlyRevenue)
  assert.equal(metrics.companyJobs, chosen.jobs)
  city.month += 1
  const result = advanceCivicMonth(city, metrics)
  assert.equal(result.fundsDelta, chosen.monthlyRevenue - chosen.monthlyCost)
  assert.ok(city.civic.companies.logistics.trust > chosen.trust)
  assert.equal(endCompany(city, 'logistics'), null)
  assert.match(city.logs[0].text, /協定を終了/)
  assert.equal(civicMetrics(city, baseMetrics).companyJobs, 0)
})

test('company proposals can be returned or withdrawn and active companies can leave', () => {
  const city = sampleCity()
  assert.equal(negotiateCompany(city, 'healthcare', 0), null)
  assert.equal(decideCompany(city, 'healthcare', false), null)
  assert.equal(city.civic.companies.healthcare.status, 'available')
  assert.equal(negotiateCompany(city, 'healthcare', 1), null)
  assert.equal(endCompany(city, 'healthcare'), null)
  assert.equal(city.civic.companies.healthcare.status, 'withdrawn')
  assert.equal(negotiateCompany(city, 'healthcare', 2), null)
  city.month += 1
  assert.equal(decideCompany(city, 'healthcare', true), null)

  const withCompany = civicMetrics(city, baseMetrics)
  const company = city.civic.companies.healthcare
  city.departments.health = 1
  const rounds = Math.ceil(company.trust / 11)
  let lastLog
  for (let i = 0; i < rounds; i += 1) {
    city.month += 1
    lastLog = advanceCivicMonth(city, civicMetrics(city, baseMetrics)).logs.at(-1)
  }
  assert.equal(company.status, 'terminated')
  assert.equal(company.trust, 0)
  assert.ok(lastLog.text.includes(COMPANIES.healthcare.label))
  assert.ok(civicMetrics(city, baseMetrics).medicalCapacity < withCompany.medicalCapacity)
})

test('fractional monthly forecasts accumulate consistently and survive migration', () => {
  const city = sampleCity()
  city.population = 100
  const first = civicMetrics(city, baseMetrics)
  let birthCount = 0
  let incidentCount = 0
  for (let i = 0; i < 24; i += 1) {
    city.month += 1
    const metrics = civicMetrics(city, baseMetrics)
    const result = advanceCivicMonth(city, metrics)
    assert.equal(result.populationDelta, city.civic.last.births - city.civic.last.deaths)
    birthCount += city.civic.last.births
    incidentCount += city.civic.last.incidents
    city.civic = migrateCivicState(JSON.parse(JSON.stringify(city.civic)))
  }
  assert.equal(birthCount, Math.floor(24 * first.monthlyBirths))
  assert.equal(incidentCount, Math.floor(24 * first.monthlyIncidents))
  assert.equal(city.civic.last.month, 24)
})

test('old cities get standard civic state and malformed policy and company entries are reset', () => {
  assert.deepEqual(migrateCivicState(undefined), createCivicState())
  const state = migrateCivicState({
    policies: { childcare: 1, patrol: '2', fraud: 9, ignored: 1 },
    companies: { logistics: { status: 'active', offerIndex: 22 }, retail: { status: 'review', offerIndex: 0 } },
  })
  assert.equal(state.policies.childcare, 1)
  assert.equal(state.policies.patrol, 0)
  assert.equal(state.policies.fraud, 0)
  assert.equal(Object.hasOwn(state.policies, 'ignored'), false)
  assert.equal(state.companies.logistics.status, 'available')
  assert.equal(state.companies.retail.status, 'review')
})
