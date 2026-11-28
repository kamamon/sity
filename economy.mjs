export const ECONOMIC_POLICIES = {
  industryInvestment: {
    label: '産業設備投資支援',
    description: '市内の工場や資源事業の設備更新を支援し、生産性と産業地区の求人を高めます。',
    levels: [
      { label: '制度の案内', cost: 0, description: '既存の制度や融資窓口を案内します。' },
      { label: '設備更新を助成', cost: 72, description: '工場の求人と、工場・資源事業の付加価値を増やします。' },
      { label: '共同設備も助成', cost: 152, description: '専門設備の共同利用も支援し、求人と生産性を大きく高めます。' },
    ],
  },
  workforceTraining: {
    label: '職業訓練と就職相談',
    description: '訓練と職業相談を支援し、求人への就職を促して賃金と付加価値を高めます。',
    levels: [
      { label: '相談窓口', cost: 0, description: '既存の就職相談窓口を運営します。' },
      { label: '技能講座を実施', cost: 48, description: '仕事に必要な技能を学べる講座を開きます。' },
      { label: '企業実習も支援', cost: 102, description: '講座のほかに、地元企業での実習と職業紹介を支援します。' },
    ],
  },
  employmentSupport: {
    label: '雇用助成と再就職支援',
    description: '求職者を採用する地域の店舗や事業所を支援し、就職までの行き違いを減らします。',
    levels: [
      { label: '求人情報を案内', cost: 0, description: '利用できる求人情報を案内します。' },
      { label: '採用を助成', cost: 52, description: '店舗・事業所の採用と、住民の就職の成立を後押しします。' },
      { label: '対象と相談枠を拡大', cost: 116, description: '対象となる事業所を増やし、仕事を探す住民の相談枠を広げます。' },
    ],
  },
  businessSupport: {
    label: '商業・中小事業者支援',
    description: '販路や共同販売を支援し、地域商業の売上から生み出される付加価値を高めます。',
    levels: [
      { label: '経営相談', cost: 0, description: '既存の経営相談を案内します。' },
      { label: '販路開拓を支援', cost: 42, description: '地元店舗の新しい販路づくりを支援します。' },
      { label: '共同販売も支援', cost: 90, description: '販路開拓に加え、商店や協定企業の共同販売を支援します。' },
    ],
  },
}

const sectorModels = [
  { id: 'commerce', label: '商業・サービス', salary: 29.6, valueAdded: 65.8 },
  { id: 'industry', label: '製造・産業', salary: 36.5, valueAdded: 88.4 },
  { id: 'resources', label: '地域資源事業', salary: 34.8, valueAdded: 82.6 },
  { id: 'companies', label: '協定企業', salary: 35.9, valueAdded: 80.7 },
]
const historyLimit = 60
const historyNumbers = [
  'population', 'approval', 'averageSalary', 'monthlyGDP', 'annualGDP', 'gdpPerResident',
  'laborForce', 'employed', 'unemploymentRate', 'funds', 'income', 'expenses', 'balance',
]
const civicHistoryNumbers = [
  'birthRate', 'deathRate', 'safetyScore', 'childcareCoverage', 'medicalCoverage',
  'births', 'deaths', 'naturalChange', 'incidents',
]

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function roundTenth(value) {
  return Math.round(value * 10) / 10
}

function validLevel(policy, level) {
  return Number.isInteger(level) && Boolean(policy.levels[level])
}

export function createEconomyState() {
  return {
    policies: Object.fromEntries(Object.keys(ECONOMIC_POLICIES).map(id => [id, 0])),
    history: [],
  }
}

export function migrateEconomyState(value) {
  const state = createEconomyState()
  for (const [id, policy] of Object.entries(ECONOMIC_POLICIES)) {
    const level = value?.policies?.[id]
    if (validLevel(policy, level)) state.policies[id] = level
  }
  if (!Array.isArray(value?.history)) return state
  const byMonth = new Map()
  for (const entry of value.history) {
    if (!Number.isInteger(entry?.month) || entry.month < 1 || !historyNumbers.every(key => Number.isFinite(entry[key]))) continue
    if (!entry.civic || !civicHistoryNumbers.every(key => Number.isFinite(entry.civic[key]))) continue
    const month = { month: entry.month }
    for (const key of historyNumbers) month[key] = entry[key]
    month.civic = Object.fromEntries(civicHistoryNumbers.map(key => [key, entry.civic[key]]))
    byMonth.set(entry.month, month)
  }
  state.history = [...byMonth.values()].sort((a, b) => a.month - b.month).slice(-historyLimit)
  return state
}

export function setEconomicPolicy(city, id, level) {
  if (!Object.hasOwn(ECONOMIC_POLICIES, id) || !validLevel(ECONOMIC_POLICIES[id], level)) return '経済施策と実施水準を選んでください。'
  if (city.economy.policies[id] === level) return null
  city.economy.policies[id] = level
  const policy = ECONOMIC_POLICIES[id]
  const choice = policy.levels[level]
  if (Array.isArray(city.logs)) {
    city.logs.unshift({ month: city.month, text: `${policy.label}を「${choice.label}」に変更しました。月額 ${choice.cost}万円。`, kind: 'finance' })
    city.logs.length = Math.min(city.logs.length, 80)
  }
  return null
}

function allocateWorkers(jobs, workers, totalJobs) {
  if (!totalJobs) return jobs.map(() => 0)
  const slots = jobs.map((capacity, index) => {
    const quota = capacity * workers / totalJobs
    const filled = Math.floor(quota)
    return { index, filled, remainder: quota - filled }
  })
  const allocated = slots.map(slot => slot.filled)
  const remaining = workers - allocated.reduce((total, filled) => total + filled, 0)
  slots.sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (const { index } of slots.slice(0, remaining)) allocated[index] += 1
  return allocated
}

export function economyMetrics(city, base) {
  const state = city.economy ?? createEconomyState()
  const levels = state.policies
  const population = city.population
  const civic = base.civic ?? {}
  const industryJobs = Math.round(base.industrialJobs * levels.industryInvestment * 0.032)
  const supportedJobs = Math.round(base.commercialJobs * levels.employmentSupport * 0.022)
  const addedJobs = industryJobs + supportedJobs
  const jobs = [base.commercialJobs + supportedJobs, base.industrialJobs + industryJobs, base.resourceJobs, base.companyJobs ?? civic.companyJobs ?? 0]
  const localJobs = jobs.reduce((sum, capacity) => sum + capacity, 0)

  const childcareCoverage = civic.childcareCoverage ?? 50
  const medicalCoverage = civic.medicalCoverage ?? 70
  const safetyScore = civic.safetyScore ?? 55
  const workingAgePopulation = Math.round(population * 0.65)
  const participation = 0.728 + childcareCoverage * 0.00042 + levels.workforceTraining * 0.004
  const laborForce = Math.round(workingAgePopulation * participation)
  const matching = clamp(0.906 + base.service * 0.00043 + safetyScore * 0.00027 + medicalCoverage * 0.00017 +
    levels.workforceTraining * 0.009 + levels.employmentSupport * 0.01, 0.87, 0.988)
  const employed = Math.min(localJobs, Math.round(laborForce * matching))
  const unemployed = laborForce - employed
  const unemploymentRate = laborForce ? roundTenth(unemployed / laborForce * 100) : 0
  const unmatchedJobs = localJobs - employed
  const inboundShare = clamp(0.12 + base.service * 0.0016 + (base.transit ?? 0) * 0.0008, 0.12, 0.38)
  const inboundCommuters = Math.round(unmatchedJobs * inboundShare)
  const filledJobs = employed + inboundCommuters
  const openJobs = localJobs - filledJobs

  const residentWorkersBySector = allocateWorkers(jobs, employed, localJobs)
  const jobsForCommuters = jobs.map((capacity, index) => capacity - residentWorkersBySector[index])
  const commutersBySector = allocateWorkers(jobsForCommuters, inboundCommuters, unmatchedJobs)
  const wagePressure = localJobs ? clamp((openJobs / localJobs - 0.15) * 0.10, -0.02, 0.055) : 0
  const wageFactors = [levels.businessSupport * 0.011, levels.industryInvestment * 0.015, levels.industryInvestment * 0.009, levels.businessSupport * 0.007]
  const attendance = (city.events ?? []).reduce((sum, event) =>
    sum + (event.status === 'complete' && event.month === city.month ? event.attendance ?? 0 : 0), 0)
  const visitorDemand = Math.min(0.12, attendance / Math.max(population, 1) * 0.085)
  const retailSeason = city.month % 12 === 8 ? 0.045 : city.month % 12 === 10 ? -0.025 : 0
  const productivity = 0.96 + medicalCoverage * 0.00036 + levels.workforceTraining * 0.025
  const productivityFactors = [
    levels.businessSupport * 0.035 + retailSeason + visitorDemand,
    levels.industryInvestment * 0.045,
    levels.industryInvestment * 0.032 + Math.min(0.07, (base.resourceIncome ?? 0) / Math.max(base.resourceJobs, 1) * 0.008),
    levels.businessSupport * 0.018,
  ]
  const sectors = sectorModels.map((model, index) => {
    const sectorJobs = jobs[index]
    const sectorWorkers = residentWorkersBySector[index] + commutersBySector[index]
    const averageSalary = sectorWorkers ? roundTenth(model.salary * (1 + wagePressure + levels.workforceTraining * 0.024 + wageFactors[index])) : 0
    return {
      id: model.id,
      label: model.label,
      jobs: sectorJobs,
      employed: sectorWorkers,
      openJobs: sectorJobs - sectorWorkers,
      averageSalary,
      monthlyGDP: Math.round(sectorWorkers * model.valueAdded * (productivity + productivityFactors[index])),
    }
  })
  const laborIncome = sectors.reduce((sum, sector, index) => sum + sector.averageSalary * residentWorkersBySector[index], 0)
  const averageSalary = employed ? roundTenth(laborIncome / employed) : 0
  const monthlyGDP = sectors.reduce((sum, sector) => sum + sector.monthlyGDP, 0)
  const annualGDP = monthlyGDP * 12
  const gdpPerResident = population ? roundTenth(annualGDP / population) : 0
  const housingVacancy = Math.max(0, base.capacity - population)
  const housingVacancyRate = base.capacity ? roundTenth(housingVacancy / base.capacity * 100) : 0
  const demands = {
    labor: localJobs ? clamp(Math.round(openJobs / localJobs * 140), 0, 100) : 0,
    housing: clamp(Math.round(42 + (city.approval - 55) * 0.7 + (employed - population * 0.43) * 0.13 - housingVacancy * 0.08), 0, 100),
    commerce: clamp(Math.round(57 + (population * 0.38 - jobs[0]) * 0.15 + visitorDemand * 120 + levels.businessSupport * 4), 0, 100),
  }
  const policyCosts = Object.entries(ECONOMIC_POLICIES).reduce((sum, [id, policy]) => sum + policy.levels[levels[id]].cost, 0)
  return {
    averageSalary, monthlyGDP, annualGDP, gdpPerResident,
    workingAgePopulation, laborForce, employed, unemployed, unemploymentRate,
    localJobs, openJobs, filledJobs, inboundCommuters, housingVacancy, housingVacancyRate,
    sectors, demands, policyCosts, addedJobs,
  }
}

export function recordEconomyMonth(city, snapshots, settlement = snapshots) {
  const { civic, economy } = snapshots
  const lastCivic = city.civic.last
  const history = city.economy.history
  const { month, population, approval, funds } = city
  const { income, expenses, balance } = settlement
  const { averageSalary, monthlyGDP, annualGDP, gdpPerResident, laborForce, employed, unemploymentRate } = economy
  const { birthRate, deathRate, safetyScore, childcareCoverage, medicalCoverage } = civic
  const { births, deaths, naturalChange, incidents } = lastCivic
  const entry = {
    month, population, approval, averageSalary, monthlyGDP, annualGDP, gdpPerResident,
    laborForce, employed, unemploymentRate, funds, income, expenses, balance,
    civic: { birthRate, deathRate, safetyScore, childcareCoverage, medicalCoverage, births, deaths, naturalChange, incidents },
  }
  if (history.at(-1)?.month === month) history[history.length - 1] = entry
  else history.push(entry)
  if (history.length > historyLimit) history.shift()
}
