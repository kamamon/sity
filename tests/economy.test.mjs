import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ECONOMIC_POLICIES, createEconomyState, economyMetrics, migrateEconomyState,
  recordEconomyMonth, setEconomicPolicy,
} from '../economy.mjs'

const startingCivic = {
  companyJobs: 0, birthRate: 8.9, deathRate: 9.2, safetyScore: 58, childcareCoverage: 54, medicalCoverage: 73,
}
const startingEconomy = {
  commercialJobs: 440, industrialJobs: 556, resourceJobs: 0, resourceIncome: 0,
  capacity: 1535, service: 40, civic: startingCivic,
}

function sampleCity() {
  return {
    month: 0, population: 1280, funds: 24800, approval: 72, events: [],
    economy: createEconomyState(), civic: { last: { births: 1, deaths: 2, incidents: 1, naturalChange: -1 } },
  }
}

test('economy separates resident unemployment, occupied jobs, and open local jobs', () => {
  const city = sampleCity()
  const metrics = economyMetrics(city, startingEconomy)
  assert.deepEqual(economyMetrics(city, startingEconomy), metrics)
  assert.equal(metrics.policyCosts, 0)
  assert.equal(metrics.addedJobs, 0)
  assert.equal(metrics.localJobs, 996)
  assert.ok(metrics.laborForce < city.population)
  assert.equal(metrics.employed + metrics.unemployed, metrics.laborForce)
  assert.equal(metrics.employed + metrics.inboundCommuters, metrics.filledJobs)
  assert.equal(metrics.filledJobs + metrics.openJobs, metrics.localJobs)
  assert.equal(metrics.sectors.reduce((sum, sector) => sum + sector.employed, 0), metrics.filledJobs)
  assert.equal(metrics.sectors.reduce((sum, sector) => sum + sector.monthlyGDP, 0), metrics.monthlyGDP)
  assert.equal(metrics.annualGDP, metrics.monthlyGDP * 12)
  assert.ok(metrics.averageSalary > 25 && metrics.averageSalary < 45)
  assert.ok(metrics.gdpPerResident > 200 && metrics.gdpPerResident < 900)
  assert.equal(metrics.housingVacancy, startingEconomy.capacity - city.population)
})

test('economic employment metrics are finite with empty cities and with no connected job sites', () => {
  const city = sampleCity()
  const noJobs = { ...startingEconomy, commercialJobs: 0, industrialJobs: 0, capacity: 0 }
  const unemployed = economyMetrics(city, noJobs)
  assert.equal(unemployed.unemploymentRate, 100)
  assert.equal(unemployed.averageSalary, 0)
  assert.equal(unemployed.monthlyGDP, 0)
  city.population = 0
  const empty = economyMetrics(city, noJobs)
  assert.equal(empty.unemploymentRate, 0)
  assert.equal(empty.gdpPerResident, 0)
  assert.equal(empty.housingVacancyRate, 0)
})

test('industry and employment policies add real seats, and skills and business grants affect output', () => {
  const city = sampleCity()
  const original = economyMetrics(city, startingEconomy)
  for (const id of Object.keys(ECONOMIC_POLICIES)) assert.equal(setEconomicPolicy(city, id, 2), null)
  const expanded = economyMetrics(city, startingEconomy)
  assert.ok(setEconomicPolicy(city, 'constructor', 1))
  assert.ok(setEconomicPolicy(city, 'industryInvestment', 3))
  assert.ok(setEconomicPolicy(city, 'industryInvestment', -1))
  assert.equal(expanded.policyCosts, Object.values(ECONOMIC_POLICIES).reduce((sum, policy) => sum + policy.levels[2].cost, 0))
  assert.equal(expanded.localJobs, original.localJobs + expanded.addedJobs)
  assert.ok(expanded.sectors.find(sector => sector.id === 'industry').jobs > original.sectors.find(sector => sector.id === 'industry').jobs)
  assert.ok(expanded.averageSalary > original.averageSalary)
  assert.ok(expanded.monthlyGDP > original.monthlyGDP)
  assert.ok(expanded.unemploymentRate < original.unemploymentRate)
  for (const id of Object.keys(ECONOMIC_POLICIES)) assert.equal(setEconomicPolicy(city, id, 0), null)
  assert.deepEqual(economyMetrics(city, startingEconomy), original)
})

test('company jobs, local resource operations, childcare and event attendance change the economy', () => {
  const city = sampleCity()
  const original = economyMetrics(city, startingEconomy)
  const connected = {
    ...startingEconomy, resourceJobs: 50, resourceIncome: 180,
    civic: { ...startingCivic, companyJobs: 75, childcareCoverage: 99 },
  }
  const expanded = economyMetrics(city, connected)
  assert.equal(expanded.localJobs - original.localJobs, 125)
  assert.ok(expanded.laborForce > original.laborForce)
  assert.ok(expanded.sectors.find(sector => sector.id === 'resources').monthlyGDP > 0)
  assert.ok(expanded.sectors.find(sector => sector.id === 'companies').monthlyGDP > 0)
  city.events = [{ status: 'complete', month: city.month, attendance: 1200 }]
  assert.ok(economyMetrics(city, connected).monthlyGDP > expanded.monthlyGDP)
  city.month += 1
  assert.deepEqual(economyMetrics(city, connected), expanded)
})

test('monthly records contain the actual settlement and never fabricate missing history', () => {
  const city = sampleCity()
  assert.deepEqual(migrateEconomyState(undefined), createEconomyState())
  assert.equal(city.economy.history.length, 0)
  const economy = economyMetrics(city, startingEconomy)
  const snapshots = { economy, civic: startingCivic, income: 800, expenses: 700, balance: 100 }
  const settlement = { income: 950, expenses: 790, balance: 160 }
  for (let month = 15; month <= 77; month += 1) {
    city.month = month
    city.funds += settlement.balance
    recordEconomyMonth(city, snapshots, settlement)
  }
  recordEconomyMonth(city, snapshots, settlement)
  const { history } = city.economy
  assert.equal(history.length, 60)
  assert.equal(history[0].month, 18)
  const last = history.at(-1)
  assert.equal(last.month, 77)
  assert.equal(last.funds, city.funds)
  assert.equal(last.income, settlement.income)
  assert.equal(last.expenses, settlement.expenses)
  assert.equal(last.balance, settlement.balance)
  assert.equal(last.civic.birthRate, startingCivic.birthRate)
  assert.equal(last.civic.naturalChange, city.civic.last.naturalChange)
  assert.equal(last.civic.incidents, city.civic.last.incidents)
  assert.deepEqual(migrateEconomyState(JSON.parse(JSON.stringify(city.economy))), city.economy)
})
