import { cityHall, citySize, createScenarioTiles, mapOffset, normalizeMapSize, RESOURCES, SCENARIOS, SIZE } from './scenarios.mjs'
import { createCivicState, migrateCivicState, civicMetrics, advanceCivicMonth } from './civic.mjs'
import { createEconomyState, migrateEconomyState, economyMetrics, recordEconomyMonth } from './economy.mjs'

export { citySize, SIZE }

export const ZONES = {
  road: { label: '道路', cost: 180, description: '市役所から道路をつなぎ、街区へ交通を届けます。' },
  residential: { label: '住宅地区', cost: 520, description: '市民の住まいを増やします。交通と生活サービスの充実で発展します。' },
  commercial: { label: '商業地区', cost: 640, description: '人口に応じて店舗が発展し、雇用と税収を生みます。' },
  industrial: { label: '産業地区', cost: 760, description: '雇用を増やします。住宅地区の近くでは住環境に影響します。' },
  park: { label: '街区公園', cost: 440, description: '周辺の生活サービスと市民満足度を改善します。' },
  resource: { label: '地域資源の活用', cost: 0, description: '地域資源の区画に、その土地の特色を活かす施設を整備します。' },
  bulldoze: { label: '撤去', cost: 90, description: '選んだ街区を更地に戻します。' },
}

export const PROJECTS = {
  civicpark: { label: '市民公園', cost: 3400, upkeep: 102, category: '暮らし・文化', months: 3, department: 'parks', description: '周辺の住環境を改善し、イベントの集客を後押しします。' },
  clinic: { label: '地域診療所', cost: 5200, upkeep: 164, category: '医療・子育て', months: 4, department: 'health', description: '周辺地区の医療サービスを充実させ、市民満足度を高めます。' },
  transit: { label: '交通結節点', cost: 6800, upkeep: 178, category: '都市基盤', months: 5, department: 'transport', description: '交通の利便性を高め、通勤と商業の需要を伸ばします。' },
  resilience: { label: '防災拠点', cost: 4200, upkeep: 118, category: '安全・防災', months: 3, department: 'crisis', description: '周辺地区の防災サービスを強化し、市民満足度を高めます。' },
  policestation: { label: '防犯活動拠点', cost: 3900, upkeep: 126, category: '安全・防災', months: 3, department: 'safety', description: '自治会・防犯ボランティアと都道府県警察の連携を支え、見守り活動の拠点を整備します。' },
  daycare: { label: '認定こども園', cost: 4600, upkeep: 148, category: '医療・子育て', months: 4, department: 'families', description: '子育て支援の受け皿を広げ、働きながら育児を続けやすくします。' },
  hospital: { label: '地域医療センター', cost: 7900, upkeep: 270, category: '医療・子育て', months: 5, department: 'health', description: '診療と救急の受け皿を広げ、医療のひっ迫と住民の市外への通院負担を軽減します。' },
  vocational: { label: '産業人材育成センター', cost: 5800, upkeep: 147, category: '産業・雇用', months: 4, department: 'industry', description: '地元企業と技能研修を行い、道路でつながった産業地区の雇用枠を広げます。' },
  library: { label: '市立図書館', cost: 4450, upkeep: 112, category: '暮らし・文化', months: 3, department: 'publicbuildings', description: '近隣の生活サービスと住宅需要を高め、読書週間の集客を伸ばします。' },
  wastewater: { label: '下水処理場', cost: 6200, upkeep: 169, category: '都市基盤', months: 4, department: 'environment', placement: '水辺に接する空き地', description: '市内の産業地区・採掘場による住環境への負荷を軽減します。水辺に隣接する道路沿いに整備します。' },
}

export const DEPARTMENTS = {
  finance: { label: '財政課', group: '行政運営', description: '契約前の予算審査を担当し、庁内経費を節減します。', salary: 61, staff: 2 },
  contracts: { label: '契約検査課', group: '行政運営', description: '入札・契約条件と成果物を確認し、月々の審査件数を支えます。', salary: 55, staff: 2 },
  personnel: { label: '人事課', group: '行政運営', description: '人員配置を見直し、職員の月給総額を抑えます。', salary: 42, staff: 1 },
  planning: { label: '都市計画課', group: '都市整備', description: '土地利用を調整します。配置が手厚いほど発展する街区が増えます。', salary: 66, staff: 2 },
  roads: { label: '道路課', group: '都市整備', description: '道路の補修費を抑え、公共工事の現場を管理します。', salary: 37, staff: 3 },
  publicbuildings: { label: '公共建築課', group: '都市整備', description: '施工を監督し、道路課と合わせて同時に進められる公共工事の数を増やします。', salary: 40, staff: 1 },
  parks: { label: '公園緑地課', group: '都市整備', description: '公園整備の審査を担い、既存の公園から受ける生活サービスを高めます。', salary: 29, staff: 1 },
  transport: { label: '交通政策課', group: '都市整備', description: '公共交通事業の審査を担い、交通結節点から受ける住宅・商業への効果を高めます。', salary: 32, staff: 1 },
  environment: { label: '環境課', group: '暮らし・安全', description: '産業地区や採掘場による住環境の悪化を抑え、水源の保全費を活かします。', salary: 35, staff: 1 },
  health: { label: '医療政策課', group: '暮らし・安全', description: '地域診療所の事業を審査し、各街区の生活サービスを高めます。', salary: 47, staff: 1 },
  crisis: { label: '防災政策課', group: '暮らし・安全', description: '防災拠点の整備を進め、拠点周辺の防災サービスと災害への備えを改善します。', salary: 35, staff: 1 },
  safety: { label: 'くらし安全課', group: '暮らし・安全', description: '都道府県警察や自治会と連携し、防犯啓発と地域の見守りを進めます。', salary: 36, staff: 1 },
  families: { label: '子育て支援課', group: '暮らし・安全', description: '保育施設と子育て支援を担当し、出生や子育て世帯の定住を後押しします。', salary: 36, staff: 1 },
  pr: { label: '広報課', group: '広報・産業', description: '市報や広告が届く範囲を広げ、催しの集客・周知の効果を高めます。', salary: 42, staff: 1 },
  tourism: { label: '観光振興課', group: '広報・産業', description: '開催できる催しの数を増やし、集客や景勝地の収益を伸ばします。', salary: 41, staff: 2 },
  industry: { label: '産業振興課', group: '広報・産業', description: '工場の雇用を増やし、鉱産資源の活用収入を伸ばします。', salary: 39, staff: 1 },
  agriculture: { label: '農政課', group: '広報・産業', description: '農地の生産性を上げ、産地市場の収益を伸ばします。', salary: 36, staff: 1 },
  heritage: { label: '世界遺産課', group: '広報・産業', description: '遺構の保存・公開を支援し、遺産施設の収益を伸ばします。', salary: 31, staff: 1 },
  port: { label: '港湾計画課', group: '広報・産業', description: '港湾地区の活用を支援し、埠頭の収益を伸ばします。', salary: 33, staff: 1 },
  logistics: { label: '物流戦略課', group: '広報・産業', description: '貨物輸送を誘致し、物流拠点の収益を伸ばします。', salary: 30, staff: 1 },
}

const resourceEconomy = {
  harbor: { department: 'port', upkeep: 43, jobs: 43, income: 135 },
  ore: { department: 'industry', upkeep: 62, jobs: 50, income: 178 },
  scenic: { department: 'tourism', upkeep: 35, jobs: 26, income: 99 },
  fertile: { department: 'agriculture', upkeep: 24, jobs: 29, income: 78 },
  freshwater: { department: 'environment', upkeep: 35, jobs: 18, income: 76 },
  junction: { department: 'logistics', upkeep: 55, jobs: 49, income: 144 },
  heritage: { department: 'heritage', upkeep: 40, jobs: 25, income: 96 },
}

export const RESOURCE_OPERATIONS = Object.fromEntries(
  Object.entries(resourceEconomy).map(([key, economy]) => [key, { ...RESOURCES[key], ...economy }]),
)

export const EVENTS = {
  festival: { label: '市民まつり', category: '地域交流', cost: 1400, description: '市民同士の交流を促し、満足度と来訪者を増やします。', approval: 6, attendance: 430 },
  market: { label: '地産マルシェ', category: '産業振興', cost: 940, description: '地域の店舗を支援し、商業需要と来訪者を増やします。農業拠点があると収入が増えます。', approval: 4, attendance: 310, commercial: 18, market: true },
  campaign: { label: '移住・定住キャンペーン', category: '広報', cost: 780, description: 'まちの魅力を伝え、住宅への入居を促します。', approval: 2, attendance: 180, residential: 29 },
  sakura: { label: '桜まつり', category: '観光・地域交流', months: [3, 4], cost: 1260, description: '桜の季節に公園を会場に催します。市民公園があると参加者が増えます。', approval: 6, attendance: 510, commercial: 13, venue: 'park' },
  bondance: { label: '盆踊り大会', category: '地域交流', months: [7, 8], cost: 1120, description: '夏の地域交流行事です。参加を通じて市民満足度が上がります。', approval: 8, attendance: 460, residential: 10 },
  fireworks: { label: '水辺の花火大会', category: '観光', months: [7, 8, 9], scenarios: ['minato', 'harbor', 'tourism', 'lake'], slots: 2, cost: 3250, description: '水辺に多くの観光客を迎えます。商業需要が大きく伸び、開催枠を2件分使います。', approval: 8, attendance: 1400, commercial: 30 },
  harvest: { label: '秋の収穫祭', category: '産業振興', months: [9, 10, 11], cost: 1280, description: '地域の農産物や飲食店を紹介します。農業拠点があると出店収入が増えます。', approval: 5, attendance: 430, commercial: 19, market: true },
  drill: { label: '総合防災訓練', category: '防災', months: [8, 9], cost: 850, description: '避難所の開設と地域の連携を確認します。当月から3か月間、大雨の補修費を抑えます。', approval: 3, attendance: 240, preparedness: 23 },
  heritage: { label: '文化財の特別公開', category: '文化', months: [4, 10, 11], scenarios: ['heritage'], cost: 1180, description: '保存した史跡を公開し、文化施設と商店への来訪を促します。', approval: 5, attendance: 530, commercial: 25, venue: 'heritage' },
  port: { label: '港まつり・埠頭見学', category: '産業振興', months: [5, 7], scenarios: ['harbor'], cost: 1370, description: '埠頭を見学し、港と地域産業を知る催しです。稼働中の埠頭が多いほど集客できます。', approval: 5, attendance: 490, commercial: 20, venue: 'port' },
  family: { label: '子育て支援フェア', category: '子育て', months: [3, 5, 11], cost: 930, description: '保育や相談窓口を紹介し、子育て世帯の定住を後押しします。こども園があると来場が伸びます。', approval: 4, attendance: 210, residential: 25, venue: 'family' },
  healthfair: { label: '市民健康フェア', category: '医療・健康', months: [6, 10], cost: 1020, description: '保健相談や健診を案内する催しです。地域診療所や医療センターと連携すると参加者が増えます。', approval: 5, attendance: 260, residential: 13, venue: 'health' },
  jobfair: { label: '地元企業の合同説明会', category: '産業振興', cost: 960, description: '企業と地元の求職者をつなぎ、住宅・商業需要を同時に伸ばします。', approval: 2, attendance: 240, residential: 15, commercial: 14 },
  rivercleanup: { label: '水辺の一斉清掃', category: '環境', months: [6, 9], cost: 430, description: '住民と水辺を手入れし、当月から3か月間、大雨への備えを高めます。', approval: 4, attendance: 155, preparedness: 9 },
  wintermarket: { label: '冬の商店街イルミネーション', category: '商業・地域交流', months: [1, 12], cost: 1560, description: '冬の夜に商店街へ来訪者を呼び込み、商業需要を押し上げます。', approval: 5, attendance: 650, residential: 3, commercial: 26 },
  reading: { label: '図書館・読書週間', category: '文化・教育', months: [10, 11], cost: 620, description: '選書会や読み聞かせを開きます。市立図書館があると集客が伸び、住宅への関心も高まります。', approval: 5, attendance: 190, residential: 15, venue: 'library' },
  skills: { label: 'ものづくり技能フェア', category: '産業振興', months: [5, 10], cost: 1170, description: '地元企業の仕事と技能研修を紹介し、産業地区の開発需要を高めます。育成センターがあると参加者が増えます。', approval: 4, attendance: 335, commercial: 15, industrial: 23, venue: 'training' },
}

export const CHANNELS = {
  bulletin: { label: '市報', cost: 90, description: '予算を抑え、市内の世帯を中心に告知します。', reach: 1 },
  social: { label: 'SNS広告', cost: 290, description: '近隣の市へも告知し、来訪者を増やします。', reach: 1.3 },
  transitads: { label: '交通広告', cost: 560, description: '通勤・通学客へ広く告知し、域外の来訪者を呼び込みます。', reach: 1.65 },
  fm: { label: 'コミュニティFM', cost: 190, description: '地域番組を使い、地元の参加と市民満足度を高めます。', reach: 1.12, approval: 2 },
  posters: { label: '町内掲示板・回覧', cost: 120, description: '町内会を通じて告知し、周辺世帯への住宅広報の効果を高めます。', reach: 0.96, residential: 1.35 },
}

export const TERMS = {
  standard: { label: '当初条件', description: '業者が提示した元の見積条件です。' },
  savings: { label: '価格優先', description: '費用を8%抑え、工期を1か月延長します。品質は6点下がります。' },
  speed: { label: '工期優先', description: '費用を12%増やし、工期を1か月短縮します。' },
  quality: { label: '品質優先', description: '費用を10%増やし、工期を1か月延長します。品質は最大7点上がります。' },
  warranty: { label: '点検・保守付き', description: '工事費を6%増やし、供用から12か月間の施設維持費を25%抑えます。' },
}

const neighbors = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const developedZones = ['residential', 'commercial', 'industrial']
const openStatuses = ['estimate', 'review', 'decision']
const serviceSources = {
  cityhall: { radius: 7, strength: 23 },
  park: { radius: 3, strength: 15 },
  civicpark: { radius: 6, strength: 26 },
  clinic: { radius: 7, strength: 31 },
  transit: { radius: 6, strength: 23 },
  resilience: { radius: 6, strength: 21 },
  policestation: { radius: 5, strength: 18 },
  daycare: { radius: 5, strength: 22 },
  hospital: { radius: 8, strength: 34 },
  library: { radius: 6, strength: 24 },
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function inBounds(size, x, y) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size && y < size
}

function indexAt(size, x, y) {
  return y * size + x
}

function coordinates(size, index) {
  return [index % size, Math.floor(index / size)]
}

export function tileAt(city, x, y) {
  const size = citySize(city)
  return inBounds(size, x, y) ? city.tiles[indexAt(size, x, y)] : undefined
}

function setTile(city, x, y, type, level = 0, quality) {
  const index = indexAt(citySize(city), x, y)
  const original = city.tiles[index]
  city.tiles[index] = {
    type,
    level,
    ...(original.terrain ? { terrain: original.terrain } : {}),
    ...(original.resource ? { resource: original.resource } : {}),
    ...(original.landscape ? { landscape: original.landscape } : {}),
    ...(quality === undefined ? {} : { quality }),
  }
}

function log(city, text, kind) {
  city.logs.unshift({ month: city.month, text, kind })
  city.logs.length = Math.min(city.logs.length, 80)
}

function history(city, record, text) {
  const year = 2026 + Math.floor((city.month + 3) / 12)
  const month = (city.month + 3) % 12 + 1
  record.history.push(`${year}年${month}月  ${text}`)
}

function defaultDepartments() {
  return Object.fromEntries(Object.entries(DEPARTMENTS).map(([key, item]) => [key, item.staff]))
}

export function migrateCity(city) {
  const old = city.departments ?? {}
  const departments = defaultDepartments()
  for (const [key, count] of Object.entries(old)) {
    if (Object.hasOwn(DEPARTMENTS, key) && Number.isInteger(count)) departments[key] = clamp(count, 1, 12)
  }
  if (Number.isInteger(old.publicworks) && !Object.hasOwn(old, 'roads')) departments.roads = clamp(old.publicworks, 1, 12)
  if (Number.isInteger(old.community) && !Object.hasOwn(old, 'tourism')) {
    departments.tourism = clamp(old.community - 1, 1, 12)
    departments.health = clamp(old.community - 2, 1, 12)
  }
  return {
    ...city,
    size: citySize(city),
    scenario: Object.hasOwn(SCENARIOS, city.scenario) ? city.scenario : 'minato',
    departments,
    civic: migrateCivicState(city.civic),
    economy: migrateEconomyState(city.economy),
    publicity: { residential: 0, commercial: 0, industrial: 0, ...city.publicity },
  }
}

export function createCity(scenario = 'minato', size = SIZE) {
  if (!Object.hasOwn(SCENARIOS, scenario)) scenario = 'minato'
  size = normalizeMapSize(size)
  const offset = mapOffset(size)
  const settings = SCENARIOS[scenario]
  const city = {
    scenario,
    size,
    month: 0,
    funds: settings.funds ?? 24800,
    tax: 9,
    approval: settings.approval ?? 72,
    population: settings.population ?? 1280,
    tiles: createScenarioTiles(scenario, size),
    projects: [],
    departments: defaultDepartments(),
    civic: createCivicState(),
    economy: createEconomyState(),
    events: [],
    logs: [],
    lastBalance: 0,
    lastPopulationChange: 0,
    nextProject: 1,
    nextEvent: 1,
    nextReview: 1,
    nextContract: 1,
    publicity: { residential: 0, commercial: 0, industrial: 0 },
  }
  if (scenario !== 'minato' && settings.population === undefined) {
    const { capacity } = getMetrics(city)
    city.population = Math.round(capacity * 0.83)
  }
  createProject(city, 'civicpark', 6 + offset, 9 + offset)
  createProject(city, 'clinic', 9 + offset, 5 + offset)
  city.logs = []
  const briefing = city.projects.length === 2 ? '市民公園と地域診療所の見積書が届いています。' : ''
  log(city, `新年度の市政が始まりました。${briefing}`, 'city')
  city.lastBalance = getMetrics(city).balance
  return city
}

function roadNetwork(city) {
  const size = citySize(city)
  const hall = cityHall(size)
  const length = size * size
  const visited = new Uint8Array(length)
  const access = new Uint8Array(length)
  const queue = new Uint16Array(length)
  let tail = 0
  for (const [dx, dy] of neighbors) {
    const index = indexAt(size, hall.x + dx, hall.y + dy)
    if (city.tiles[index]?.type !== 'road') continue
    visited[index] = 1
    queue[tail++] = index
  }
  for (let head = 0; head < tail; head += 1) {
    const [x, y] = coordinates(size, queue[head])
    for (const [dx, dy] of neighbors) {
      const tx = x + dx
      const ty = y + dy
      if (!inBounds(size, tx, ty)) continue
      const index = indexAt(size, tx, ty)
      access[index] = 1
      if (visited[index] || city.tiles[index]?.type !== 'road') continue
      visited[index] = 1
      queue[tail++] = index
    }
  }
  return { size, access }
}

function hasAccess(network, x, y) {
  const { size, access } = network
  return inBounds(size, x, y) && Boolean(access[indexAt(size, x, y)])
}

function departmentBoost(city, department, step) {
  return 1 + (city.departments[department] - DEPARTMENTS[department].staff) * step
}

function departmentBenefits(city) {
  const { finance, contracts, personnel, planning, roads, publicbuildings, pr, tourism } = city.departments
  return {
    reviewCapacity: Math.min(finance, contracts),
    constructionCapacity: Math.max(1, Math.floor((roads + publicbuildings - 1) / 2)),
    developmentCapacity: 1 + Math.floor(planning / 4),
    eventCapacity: pr + tourism,
    roadSavings: clamp((roads - 3) * 0.06, 0, 0.48),
    payrollSavings: Math.min(0.2, (personnel - 1) * 0.02),
    adminSavings: clamp((finance - 2) * 0.07, 0, 0.56),
    prReach: departmentBoost(city, 'pr', 0.09),
  }
}

function resourceOutput(city, type) {
  const operation = RESOURCE_OPERATIONS[type]
  const multiplier = departmentBoost(city, operation.department, 0.1)
  return {
    jobs: Math.round(operation.jobs * multiplier),
    income: Math.round(operation.income * multiplier),
  }
}

export function getResourceInfo(city, x, y) {
  const tile = tileAt(city, x, y)
  if (!tile || !Object.hasOwn(RESOURCE_OPERATIONS, tile.resource)) return undefined
  return {
    ...RESOURCE_OPERATIONS[tile.resource],
    ...resourceOutput(city, tile.resource),
    built: tile.type === 'resource',
    connected: hasAccess(roadNetwork(city), x, y),
  }
}

const serviceDepartments = {
  park: 'parks', civicpark: 'parks', clinic: 'health', transit: 'transport', resilience: 'crisis',
  policestation: 'safety', daycare: 'families', hospital: 'health', library: 'publicbuildings',
}

function pollutionMitigation(city, network) {
  const treatmentQuality = city.tiles.reduce((quality, tile, index) => {
    if (tile.type !== 'wastewater' || !network.access[index]) return quality
    return quality + (tile.quality ?? 100)
  }, 0)
  return Math.min(0.8, (city.departments.environment - 1) * 0.09 + treatmentQuality * 0.0035)
}

function serviceSourcesFor(city, network, mitigation = pollutionMitigation(city, network)) {
  const sources = []
  city.tiles.forEach((tile, index) => {
    const service = serviceSources[tile.type]
    if (!service && tile.type !== 'resource') return
    if (tile.type !== 'cityhall' && !network.access[index]) return
    const [x, y] = coordinates(network.size, index)
    if (service) {
      const department = serviceDepartments[tile.type]
      const staffing = department ? departmentBoost(city, department, 0.1) : 1
      sources.push({ x, y, ...service, multiplier: staffing * (tile.quality ?? 100) / 100 })
    }
    if (tile.type !== 'resource') return
    if (tile.resource === 'freshwater') {
      sources.push({ x, y, radius: 7, strength: 24, multiplier: departmentBoost(city, 'environment', 0.1) })
    }
    if (tile.resource === 'heritage') {
      sources.push({ x, y, radius: 4, strength: 15, multiplier: departmentBoost(city, 'heritage', 0.1) })
    }
    if (tile.resource === 'ore') {
      sources.push({ x, y, radius: 4, strength: -15, multiplier: 1 - mitigation })
    }
  })
  return sources
}

function serviceContribution(source, distance) {
  const coverageAtDistance = Math.max(0, 1 - distance / source.radius) * source.multiplier
  return source.strength * coverageAtDistance
}

function coverageGrid(city, size, sources) {
  const coverage = new Float64Array(size * size)
  for (const source of sources) {
    const firstY = Math.max(0, source.y - source.radius + 1)
    const lastY = Math.min(size - 1, source.y + source.radius - 1)
    for (let y = firstY; y <= lastY; y += 1) {
      const vertical = Math.abs(y - source.y)
      const width = source.radius - vertical - 1
      const firstX = Math.max(0, source.x - width)
      const lastX = Math.min(size - 1, source.x + width)
      for (let x = firstX; x <= lastX; x += 1) {
        const distance = vertical + Math.abs(x - source.x)
        coverage[indexAt(size, x, y)] += serviceContribution(source, distance)
      }
    }
  }
  const office = 31 + city.departments.health * 4
  for (let index = 0; index < coverage.length; index += 1) {
    coverage[index] = clamp(Math.round(office + coverage[index]), 0, 100)
  }
  return coverage
}

export function serviceAt(city, x, y) {
  if (!inBounds(citySize(city), x, y)) return 0
  const network = roadNetwork(city)
  const sources = serviceSourcesFor(city, network)
  const coverage = sources.reduce((total, source) => {
    const distance = Math.abs(x - source.x) + Math.abs(y - source.y)
    return total + serviceContribution(source, distance)
  }, 0)
  const office = 31 + city.departments.health * 4
  return clamp(Math.round(office + coverage), 0, 100)
}

export function serviceCoverage(city) {
  const network = roadNetwork(city)
  return Array.from(coverageGrid(city, network.size, serviceSourcesFor(city, network)))
}

function activeTileCounts(city, network, coverage) {
  const counts = {
    residential: [], commercial: [], industrial: [],
    serviceTotal: 0, industrialExposure: 0, capacity: 0,
    commercialJobs: 0, industrialJobs: 0, infrastructure: 0,
    roadUpkeep: 0, bridges: 0, resilience: 0,
    clinics: 0, hospitals: 0, policeStations: 0, daycares: 0,
    libraries: 0, libraryQuality: 0, trainingQuality: 0,
    festivalsBonus: 0, transitBonus: 0,
    resources: {}, resourceIncome: 0, resourceJobs: 0, resourceSites: 0,
  }
  city.tiles.forEach((tile, index) => {
    const { type, level, resource } = tile
    const operation = type === 'resource' ? RESOURCE_OPERATIONS[resource] : undefined
    if (type === 'road') {
      counts.roadUpkeep += tile.terrain === 'water' ? 9 : 4
      if (tile.terrain === 'water') counts.bridges += 1
    }
    if (type === 'park') counts.infrastructure += 16
    if (Object.hasOwn(PROJECTS, type)) {
      const maintenanceFactor = tile.warrantyUntil > city.month ? 0.75 : 1
      counts.infrastructure += Math.round(PROJECTS[type].upkeep * maintenanceFactor)
    }
    if (operation) counts.infrastructure += operation.upkeep
    if (!network.access[index]) return
    if (developedZones.includes(type)) counts[type].push(index)
    if (type === 'residential') {
      const [x, y] = coordinates(network.size, index)
      counts.capacity += 61 + level * 19
      counts.serviceTotal += coverage[index]
      if (neighbors.some(([dx, dy]) => tileAt(city, x + dx, y + dy)?.type === 'industrial')) {
        counts.industrialExposure += 1
      }
    }
    if (type === 'commercial') counts.commercialJobs += 28 + level * 16
    if (type === 'industrial') counts.industrialJobs += 38 + level * 22 + (city.departments.industry - 1) * 4
    if (type === 'civicpark') counts.festivalsBonus += tile.quality ?? 100
    if (type === 'transit') counts.transitBonus += tile.quality ?? 100
    if (type === 'resilience') counts.resilience += tile.quality ?? 100
    if (type === 'clinic') counts.clinics += 1
    if (type === 'hospital') counts.hospitals += 1
    if (type === 'policestation') counts.policeStations += 1
    if (type === 'daycare') counts.daycares += 1
    if (type === 'library') {
      counts.libraries += 1
      counts.libraryQuality += tile.quality ?? 100
    }
    if (type === 'vocational') counts.trainingQuality += tile.quality ?? 100
    if (operation) {
      const output = resourceOutput(city, resource)
      counts.resources[resource] = (counts.resources[resource] ?? 0) + 1
      counts.resourceIncome += output.income
      counts.resourceJobs += output.jobs
      counts.resourceSites += 1
    }
  })
  counts.trainingJobs = Math.min(counts.industrial.length * 6, Math.round(counts.trainingQuality * 0.38))
  counts.industrialJobs += counts.trainingJobs
  return counts
}

function citySnapshot(city) {
  const network = roadNetwork(city)
  const environmentalMitigation = pollutionMitigation(city, network)
  const sources = serviceSourcesFor(city, network, environmentalMitigation)
  const coverage = coverageGrid(city, network.size, sources)
  const counts = activeTileCounts(city, network, coverage)
  const { population, approval, departments, tax, publicity } = city
  const benefits = departmentBenefits(city)
  const localJobs = counts.commercialJobs + counts.industrialJobs + counts.resourceJobs
  const service = Math.round(counts.serviceTotal / Math.max(counts.residential.length, 1))
  const civic = civicMetrics(city, { jobs: localJobs, service, capacity: counts.capacity }, {
    clinics: counts.clinics,
    hospitals: counts.hospitals,
    policeStations: counts.policeStations,
    daycares: counts.daycares,
  })
  const grossPayroll = Object.entries(DEPARTMENTS).reduce((sum, [key, option]) => sum + departments[key] * option.salary, 0)
  const payroll = Math.round(grossPayroll * (1 - benefits.payrollSavings))
  const filledJobs = Math.min(localJobs, Math.round(population * 0.6))
  const transit = counts.transitBonus * departmentBoost(city, 'transport', 0.12)
  const taxBase = (population * 0.132 + filledJobs * 0.066) * 100
  const taxRevenue = Math.round(taxBase * tax / 100)
  const income = taxRevenue + counts.resourceIncome + civic.monthlyRevenue
  const roadUpkeep = Math.round(counts.roadUpkeep * (1 - benefits.roadSavings))
  const administration = Math.round(190 * (1 - benefits.adminSavings))
  const recurringExpenses = payroll + counts.infrastructure + roadUpkeep + administration + civic.monthlyCosts
  const economy = economyMetrics(city, {
    commercialJobs: counts.commercialJobs,
    industrialJobs: counts.industrialJobs,
    resourceJobs: counts.resourceJobs,
    resourceIncome: counts.resourceIncome,
    capacity: counts.capacity,
    service,
    companyJobs: civic.companyJobs,
    civic,
    income,
    expenses: recurringExpenses,
    taxBase,
    taxRevenue,
    transit,
  })
  const jobs = localJobs + civic.companyJobs + economy.addedJobs
  const expenses = recurringExpenses + economy.policyCosts
  const marketBonus = (counts.resources.harbor ?? 0) * 3 + (counts.resources.junction ?? 0) * 4
  const libraryBonus = Math.min(20, counts.libraryQuality * 0.08)
  const visitorDemand = Math.min(18, (civic.companyVisitors ?? 0) * 0.025)
  const demand = {
    residential: clamp(Math.round(42 + (approval - 55) * 1.1 + (jobs - population * 0.52) * 0.12 - Math.max(counts.capacity - population, 0) * 0.032 + publicity.residential + transit * 0.13 + libraryBonus), 0, 100),
    commercial: clamp(Math.round(55 + (population * 0.44 - counts.commercialJobs) * 0.18 + publicity.commercial + transit * 0.12 + marketBonus + visitorDemand), 0, 100),
    industrial: clamp(Math.round(54 + (population * 0.66 - jobs) * 0.15 + (departments.industry - 1) * 3 + (publicity.industrial ?? 0)), 0, 100),
  }
  return {
    counts,
    coverage,
    network,
    metrics: {
      income, expenses, balance: income - expenses, capacity: counts.capacity, jobs, service, demand, payroll,
      roadUpkeep, administration, ...benefits, civic, economy, taxBase, taxRevenue, environmentalMitigation,
      trainingJobs: counts.trainingJobs,
      resourceIncome: counts.resourceIncome,
      resourceJobs: counts.resourceJobs,
      resourceSites: counts.resourceSites,
      preparedness: preparednessFor(city, counts.resilience),
      activeProjects: city.projects.filter(project => project.status === 'construction').length,
      pending: city.projects.filter(project => openStatuses.includes(project.status)).length,
    },
  }
}

export function getMetrics(city) {
  return citySnapshot(city).metrics
}

export function getDepartmentMetrics(city, dept, metrics = getMetrics(city)) {
  switch (dept) {
    case 'finance': return `予算審査 月${city.departments.finance}件、庁内経費 ${metrics.administration}万円／月`
    case 'contracts': return `契約審査 月${city.departments.contracts}件（予算審査と併せて月${metrics.reviewCapacity}件）`
    case 'personnel': return `給与削減率 ${Math.round(metrics.payrollSavings * 100)}%`
    case 'planning': return `各用途の発展枠 月${metrics.developmentCapacity}区画（高需要時は＋1）`
    case 'roads': return `道路維持費 ${metrics.roadUpkeep}万円／月、同時施工 ${metrics.constructionCapacity}件`
    case 'publicbuildings': return `道路課と合わせて同時施工 ${metrics.constructionCapacity}件`
    case 'parks': return `公園のサービス提供力 ${Math.round(departmentBoost(city, dept, 0.1) * 100)}%`
    case 'transport': return `交通結節点の需要効果 ${Math.round(departmentBoost(city, dept, 0.12) * 100)}%`
    case 'environment': return `産業・採掘の環境負荷を${Math.round(metrics.environmentalMitigation * 100)}%軽減`
    case 'health': return `月間診療枠 ${metrics.civic.medicalCapacity}件`
    case 'crisis': return `災害への備え ${metrics.preparedness}%`
    case 'safety': return `地域の安全度 ${metrics.civic.safetyScore}点`
    case 'families': return `保育の受入枠 ${metrics.civic.childcareCapacity}人`
    case 'pr': return `告知が届く範囲 ${Math.round(metrics.prReach * 100)}%`
    case 'tourism': return `開催枠 月${metrics.eventCapacity}件、観光施設の収入 ${resourceOutput(city, 'scenic').income}万円／拠点`
    case 'industry': return `産業地区の追加雇用 ＋${(city.departments.industry - 1) * 4}人／地区、鉱山の収入 ${resourceOutput(city, 'ore').income}万円／拠点`
    case 'agriculture': return `農業拠点の収入 ${resourceOutput(city, 'fertile').income}万円／拠点`
    case 'heritage': return `遺産施設の収入 ${resourceOutput(city, 'heritage').income}万円／拠点`
    case 'port': return `商用埠頭の収入 ${resourceOutput(city, 'harbor').income}万円／拠点`
    case 'logistics': return `物流拠点の収入 ${resourceOutput(city, 'junction').income}万円／拠点`
    default: return ''
  }
}

function reservedProject(city, x, y) {
  return city.projects.find(project =>
    project.x === x && project.y === y && project.status !== 'complete' && project.status !== 'cancelled')
}

export function tileIssue(city, x, y, type) {
  const tile = tileAt(city, x, y)
  if (!tile) return '市域内のマスを選んでください。'
  if (!Object.hasOwn(ZONES, type) && !Object.hasOwn(PROJECTS, type)) return '整備内容を選んでください。'
  if (tile.type === 'cityhall') return '市役所の敷地は変更できません。'
  if (reservedProject(city, x, y)) return '公共事業の予定地です。事業台帳から確認できます。'

  if (type === 'bulldoze') {
    if (tile.type === 'grass' || tile.type === 'water') return '撤去する建物や道路がありません。'
  } else if (tile.type === 'water' && type === 'road') {
    const besideRoad = neighbors.some(([dx, dy]) => tileAt(city, x + dx, y + dy)?.type === 'road')
    if (!besideRoad) return '既存の道路に接する水面から橋を延ばしてください。'
  } else {
    if (tile.type !== 'grass') return '空いている陸地を選んでください。'
    if (type === 'resource' && !Object.hasOwn(RESOURCE_OPERATIONS, tile.resource)) {
      return '地域資源がある区画を選んでください。'
    }
    if (type !== 'road' && !hasAccess(roadNetwork(city), x, y)) {
      return '市役所につながる道路に隣接する場所を選んでください。'
    }
    if (type === 'wastewater' && !neighbors.some(([dx, dy]) => tileAt(city, x + dx, y + dy)?.terrain === 'water')) {
      return '下水処理場は水辺に隣接する土地を選んでください。'
    }
  }

  if (Object.hasOwn(ZONES, type) && city.funds < buildCost(city, x, y, type)) return '整備に必要な財源が不足しています。'
  return null
}

export function buildCost(city, x, y, type) {
  if (!Object.hasOwn(ZONES, type)) return 0
  if (type === 'resource') return RESOURCE_OPERATIONS[tileAt(city, x, y)?.resource]?.cost ?? 0
  return type === 'road' && tileAt(city, x, y)?.terrain === 'water' ? 540 : ZONES[type].cost
}

export function buildTile(city, x, y, type) {
  if (!Object.hasOwn(ZONES, type)) return '整備内容を選んでください。'
  const issue = tileIssue(city, x, y, type)
  if (issue) return issue
  const original = tileAt(city, x, y)
  const cost = buildCost(city, x, y, type)
  const bridge = type === 'road' && original.terrain === 'water'
  const name = bridge ? '橋' : type === 'resource' ? RESOURCE_OPERATIONS[original.resource].facility : ZONES[type].label
  const target = type === 'bulldoze' ? (original.terrain ?? 'grass') : type
  city.funds -= cost
  setTile(city, x, y, target, type === 'park' || type === 'resource' ? 1 : 0)
  if (type === 'bulldoze') {
    log(city, `既存の施設を撤去しました（${x + 1}, ${y + 1}）。`, 'construction')
  } else {
    log(city, `${name}を整備しました（${x + 1}, ${y + 1}）。`, 'construction')
  }
  return null
}

function makeBids(plan) {
  return [
    { name: '浜風建設', cost: Math.round(plan.cost * 0.87), months: plan.months + 1, quality: 72 },
    { name: '東湾エンジニアリング', cost: plan.cost, months: plan.months, quality: 86 },
    { name: '青波都市整備', cost: Math.round(plan.cost * 1.23), months: Math.max(2, plan.months - 1), quality: 95 },
  ]
}

export function getQuote(project, bidIndex = project.bidIndex, term = project.term) {
  const bid = Number.isInteger(bidIndex) ? project.bids[bidIndex] : undefined
  if (!bid || !Object.hasOwn(TERMS, term)) return undefined
  switch (term) {
    case 'savings':
      return { ...bid, cost: Math.round(bid.cost * 0.92), months: bid.months + 1, quality: bid.quality - 6 }
    case 'speed':
      return { ...bid, cost: Math.round(bid.cost * 1.12), months: Math.max(1, bid.months - 1) }
    case 'quality':
      return { ...bid, cost: Math.round(bid.cost * 1.1), months: bid.months + 1, quality: Math.min(100, bid.quality + 7) }
    case 'warranty':
      return { ...bid, cost: Math.round(bid.cost * 1.06), warrantyMonths: 12 }
    default:
      return { ...bid }
  }
}

export function createProject(city, type, x, y) {
  if (!Object.hasOwn(PROJECTS, type)) return '公共事業を選んでください。'
  const issue = tileIssue(city, x, y, type)
  if (issue) return issue
  const plan = PROJECTS[type]
  const project = {
    id: `P-${String(city.nextProject).padStart(3, '0')}`,
    type, x, y,
    status: 'estimate',
    bids: makeBids(plan),
    bidIndex: 1,
    term: 'standard',
    remaining: 0,
    history: [],
  }
  city.nextProject += 1
  project.quote = getQuote(project)
  history(city, project, `${DEPARTMENTS[plan.department].label}が起案しました。3社から見積書を受領しました。`)
  city.projects.push(project)
  log(city, `${plan.label}を起案し、事業予定地を確保しました。`, 'contract')
  return null
}

function isNegotiable(project) {
  return project && openStatuses.includes(project.status)
}

function reviseQuote(city, project, text) {
  if (project.status !== 'estimate') {
    project.status = 'estimate'
    history(city, project, '見積条件の変更により、審査・決裁を取り下げました。')
  }
  project.quote = getQuote(project)
  history(city, project, text)
}

export function selectBid(city, id, bidIndex) {
  const project = city.projects.find(item => item.id === id)
  if (!isNegotiable(project)) return 'この契約の業者を変更できません。'
  if (!Number.isInteger(bidIndex) || !project.bids[bidIndex]) return '見積書を選んでください。'
  if (project.bidIndex === bidIndex) return null
  project.bidIndex = bidIndex
  project.term = 'standard'
  reviseQuote(city, project, `${project.bids[bidIndex].name}の見積書を選びました。`)
  return null
}

export function negotiate(city, id, term) {
  const project = city.projects.find(item => item.id === id)
  if (!isNegotiable(project)) return 'この契約の条件を交渉できません。'
  if (!Object.hasOwn(TERMS, term)) return '交渉条件を選んでください。'
  if (project.term === term) return null
  project.term = term
  reviseQuote(city, project, `市から「${TERMS[term].label}」の条件を打診しました。`)
  const { name, cost, months, quality } = project.quote
  history(city, project, `${name}が${cost.toLocaleString('ja-JP')}万円・工期${months}か月・品質${quality}点を提示しました。`)
  return null
}

export function submitReview(city, id) {
  const project = city.projects.find(item => item.id === id)
  if (project?.status !== 'estimate') return 'この案件は審査に回せません。'
  if (!hasAccess(roadNetwork(city), project.x, project.y)) return '事業予定地への道路接続を復旧してください。'
  project.status = 'review'
  project.reviewSequence = city.nextReview
  city.nextReview += 1
  history(city, project, '担当課・財政課・契約検査課に審査を依頼しました。')
  log(city, `${PROJECTS[project.type].label}を審査に回しました。`, 'contract')
  return null
}

export function decideProject(city, id, approve) {
  const project = city.projects.find(item => item.id === id)
  if (project?.status !== 'decision') return '決裁待ちの案件を選んでください。'
  if (typeof approve !== 'boolean') return '承認または差し戻しを選んでください。'
  const plan = PROJECTS[project.type]
  if (!approve) {
    project.status = 'estimate'
    history(city, project, '市長が契約案を差し戻しました。見積書と契約条件を再確認してください。')
    log(city, `${plan.label}の契約案を差し戻しました。`, 'contract')
    return null
  }

  if (city.funds < project.quote.cost) return '契約金額に対して財源が不足しています。'
  if (!hasAccess(roadNetwork(city), project.x, project.y)) return '事業予定地への道路接続を復旧してください。'
  city.funds -= project.quote.cost
  project.status = 'construction'
  project.contractSequence = city.nextContract
  city.nextContract += 1
  project.remaining = project.quote.months
  history(city, project, `市長決裁を経て${project.quote.name}と契約を締結しました。工事費を確保しました。`)
  log(city, `${plan.label}の契約を承認しました。工期は${project.remaining}か月です。`, 'construction')
  return null
}

export function cancelProject(city, id) {
  const project = city.projects.find(item => item.id === id)
  if (!isNegotiable(project)) return '契約済みの事業は取り消せません。'
  project.status = 'cancelled'
  history(city, project, '事業を取り下げ、予定地の確保を解除しました。')
  log(city, `${PROJECTS[project.type].label}の事業を取り下げました。`, 'contract')
  return null
}

export function changeStaff(city, dept, delta) {
  if (!Object.hasOwn(DEPARTMENTS, dept)) return '部署を選んでください。'
  if (delta !== -1 && delta !== 1) return '職員は1人ずつ増減できます。'
  const staff = city.departments[dept] + delta
  if (staff < 1 || staff > 12) return '各部署の職員数は1〜12人です。'
  city.departments[dept] = staff
  log(city, `${DEPARTMENTS[dept].label}の職員を${staff}人に変更しました。`, 'city')
  return null
}

export function setTax(city, rate) {
  if (!Number.isInteger(rate) || rate < 4 || rate > 16) return '市税率は4〜16%の範囲で設定してください。'
  if (city.tax === rate) return null
  city.tax = rate
  log(city, `市税率を${rate}%に変更しました。`, 'finance')
  return null
}

export function eventCost(type, channel, scale) {
  if (!Object.hasOwn(EVENTS, type) || !Object.hasOwn(CHANNELS, channel)) return 0
  return Math.round((EVENTS[type].cost + CHANNELS[channel].cost) * (1 + (scale - 1) * 0.55))
}

function supportsEvent(city, item) {
  return !item.scenarios || item.scenarios.includes(city.scenario)
}

export function getEventTypes(city) {
  return Object.fromEntries(Object.entries(EVENTS).filter(([, item]) => supportsEvent(city, item)))
}

export function eventIssue(city, type, offset) {
  if (!Object.hasOwn(EVENTS, type)) return 'イベントの種類を選んでください。'
  const item = EVENTS[type]
  if (!supportsEvent(city, item)) return 'この都市では開催できない催しです。'
  if (!Number.isInteger(offset) || offset < 1 || offset > 12) return '開催時期は翌月から12か月以内で設定してください。'
  const month = city.month + offset
  const calendarMonth = (month + 3) % 12 + 1
  if (item.months && !item.months.includes(calendarMonth)) {
    return `開催時期は${item.months.map(option => option + '月').join('・')}です。`
  }
  const usedSlots = city.events.filter(event => event.status === 'scheduled' && event.month === month)
    .reduce((total, event) => total + (EVENTS[event.type]?.slots ?? 1), 0)
  if (usedSlots + (item.slots ?? 1) > departmentBenefits(city).eventCapacity) {
    return '開催枠が足りません。開催月か広報課・観光振興課の職員数を調整してください。'
  }
  return null
}

export function nextEventOffset(city, type) {
  for (let offset = 1; offset <= 12; offset += 1) {
    if (!eventIssue(city, type, offset)) return offset
  }
  return null
}

export function scheduleEvent(city, { type, channel, offset, scale } = {}) {
  const issue = eventIssue(city, type, offset)
  if (issue) return issue
  if (!Object.hasOwn(CHANNELS, channel)) return '告知方法を選んでください。'
  if (!Number.isInteger(scale) || scale < 1 || scale > 3) return 'イベントの規模を選んでください。'
  const cost = eventCost(type, channel, scale)
  if (city.funds < cost) return 'イベントと広告費をまかなう財源が不足しています。'

  const month = city.month + offset
  city.events.push({ id: `E-${String(city.nextEvent).padStart(3, '0')}`, type, channel, scale, month, cost, status: 'scheduled' })
  city.nextEvent += 1
  city.funds -= cost
  log(city, `${EVENTS[type].label}を${offset}か月後に企画し、${CHANNELS[channel].label}での告知を手配しました。`, 'event')
  return null
}

export function cancelEvent(city, id) {
  const event = city.events.find(item => item.id === id)
  if (event?.status !== 'scheduled') return '開催予定のイベントを選んでください。'
  event.status = 'cancelled'
  const refund = Math.floor(event.cost * 0.6)
  city.funds += refund
  log(city, `${EVENTS[event.type].label}の企画を取り消し、${refund.toLocaleString('ja-JP')}万円が戻りました。`, 'event')
  return null
}

function processConstruction(city, network, capacity) {
  const projects = city.projects.filter(project => project.status === 'construction')
  const accessibleProjects = projects.filter(project => hasAccess(network, project.x, project.y))
  accessibleProjects.sort((a, b) => a.contractSequence - b.contractSequence)
  for (const project of accessibleProjects.slice(0, capacity)) {
    project.remaining -= 1
    if (project.remaining > 0) continue
    project.status = 'complete'
    setTile(city, project.x, project.y, project.type, 1, project.quote.quality)
    if (project.quote.warrantyMonths) tileAt(city, project.x, project.y).warrantyUntil = city.month + project.quote.warrantyMonths
    city.approval = clamp(city.approval + Math.round(project.quote.quality / 25), 0, 100)
    history(city, project, '完了検査に合格し、公共施設が供用を開始しました。')
    log(city, `${PROJECTS[project.type].label}が完成しました。`, 'construction')
  }
}

function processReviews(city, network, capacity) {
  const reviews = city.projects.filter(project => project.status === 'review')
  const remainingByDepartment = { ...city.departments }
  reviews.sort((a, b) => a.reviewSequence - b.reviewSequence)
  for (const project of reviews) {
    if (capacity <= 0) break
    const plan = PROJECTS[project.type]
    if (!remainingByDepartment[plan.department] || !hasAccess(network, project.x, project.y)) continue
    project.status = 'decision'
    history(city, project, `${DEPARTMENTS[plan.department].label}・財政課・契約検査課が仕様・金額・工期を確認しました。市長決裁を待っています。`)
    log(city, `${plan.label}の契約案が市長決裁に上がりました。`, 'contract')
    remainingByDepartment[plan.department] -= 1
    capacity -= 1
  }
}

function processEvents(city, counts, metrics) {
  city.publicity.residential = Math.floor(city.publicity.residential * 0.6)
  city.publicity.commercial = Math.floor(city.publicity.commercial * 0.6)
  city.publicity.industrial = Math.floor((city.publicity.industrial ?? 0) * 0.6)
  const staff = city.departments.pr + city.departments.tourism
  const civicpark = counts.festivalsBonus / 100
  const visitorSites = (counts.resources.scenic ?? 0) + (counts.resources.heritage ?? 0)
  const visitorBonus = Math.min(0.6, civicpark * 0.2 + visitorSites * 0.07)
  const venueEffects = {
    park: civicpark * 0.15,
    heritage: (counts.resources.heritage ?? 0) * 0.12,
    port: (counts.resources.harbor ?? 0) * 0.12,
    family: counts.daycares * 0.14,
    health: (counts.clinics + counts.hospitals * 2) * 0.1,
    library: counts.libraries * 0.15,
    training: counts.trainingQuality * 0.0018,
  }
  let eventIncome = 0
  for (const event of city.events) {
    if (event.status !== 'scheduled' || event.month > city.month) continue
    const kind = EVENTS[event.type]
    const channel = CHANNELS[event.channel]
    const venueBonus = Math.min(0.45, venueEffects[kind.venue] ?? 0)
    const reach = channel.reach * metrics.prReach * (1 + (event.scale - 1) * 0.42 + visitorBonus + venueBonus)
    event.status = 'complete'
    event.attendance = Math.round(kind.attendance * reach * (0.84 + staff * 0.055))
    const approval = kind.approval + event.scale - 1 + (channel.approval ?? 0)
    const residential = Math.round((kind.residential ?? 6) * reach * (channel.residential ?? 1))
    const commercial = Math.round((kind.commercial ?? 7) * reach)
    const industrial = Math.round((kind.industrial ?? 0) * reach)
    const receipts = Math.round(event.attendance * 0.19) + (kind.market ? (counts.resources.fertile ?? 0) * 40 : 0)
    event.result = { approval, residential, commercial, industrial, receipts }
    city.approval = clamp(city.approval + approval, 0, 100)
    city.publicity.residential += residential
    city.publicity.commercial += commercial
    city.publicity.industrial += industrial
    eventIncome += receipts
    log(city, `${kind.label}が終了し、${event.attendance.toLocaleString('ja-JP')}人が参加しました。`, 'event')
  }
  return eventIncome
}

function developZones(city, counts, coverage, { demand, developmentCapacity }) {
  for (const type of developedZones) {
    if (demand[type] < 25) continue
    const candidates = counts[type].filter(index => city.tiles[index].level < 3)
    candidates.sort((a, b) => {
      const level = city.tiles[a].level - city.tiles[b].level
      if (level !== 0) return level
      return coverage[b] - coverage[a]
    })
    const developmentSlots = developmentCapacity + Number(demand[type] >= 80)
    for (const index of candidates.slice(0, developmentSlots)) city.tiles[index].level += 1
  }
}

function preparednessFor(city, resilience) {
  const drillBonus = city.events.reduce((strongest, event) => {
    if (event.status !== 'complete' || event.month < city.month - 2) return strongest
    return Math.max(strongest, EVENTS[event.type]?.preparedness ?? 0)
  }, 0)
  return clamp(city.departments.crisis * 12 + Math.round(resilience / 3) + drillBonus, 0, 100)
}

function seasonalRepair(city, counts, preparedness) {
  if (city.month % 12 !== 5) return 0
  const exposedAssets = counts.bridges * 85 + (counts.resources.harbor ?? 0) * 100 + (counts.resources.ore ?? 0) * 60
  const repairs = Math.round(exposedAssets * (1 - preparedness / 100))
  if (repairs > 0) {
    log(city, `大雨後の点検を実施し、道路と施設の補修に${repairs.toLocaleString('ja-JP')}万円を支出しました。`, 'finance')
  }
  return repairs
}

export function advanceMonth(city) {
  const { metrics, counts, coverage, network } = citySnapshot(city)
  city.month += 1
  const serviceApproval = 39 + metrics.service * 0.56
  const employmentApproval = clamp((metrics.jobs - city.population * 0.56) * 0.035, -20, 9)
  const taxApproval = (city.tax - 8) * 2.2
  const companyPollution = metrics.civic.companyPollution ?? 0
  const congestionPenalty = (Math.min(12, counts.industrialExposure * 1.6) + companyPollution) * (1 - metrics.environmentalMitigation)
  const housingPenalty = city.population > metrics.capacity ? 14 : 0
  const targetApproval = serviceApproval + employmentApproval - taxApproval - congestionPenalty - housingPenalty
  city.approval = clamp(Math.round(city.approval * 0.83 + targetApproval * 0.17), 0, 100)
  processConstruction(city, network, metrics.constructionCapacity)
  processReviews(city, network, metrics.reviewCapacity)
  const eventIncome = processEvents(city, counts, metrics)
  const repairs = seasonalRepair(city, counts, preparednessFor(city, counts.resilience))
  const populationBefore = city.population
  const vacancy = metrics.capacity - city.population
  const effectiveDemand = metrics.demand.residential + city.publicity.residential * 0.48
  const prospectiveGrowth = Math.round((effectiveDemand - 16) * 0.66 + (city.approval - 55) * 0.35)
  const populationChange = vacancy < 0 ? Math.floor(vacancy * 0.48) : Math.min(vacancy, prospectiveGrowth)
  const civicChanges = advanceCivicMonth(city, metrics.civic)
  city.population = Math.max(0, city.population + populationChange + civicChanges.populationDelta)
  city.approval = clamp(city.approval + civicChanges.approvalDelta, 0, 100)
  for (const entry of civicChanges.logs) log(city, entry.text, entry.kind)
  city.lastPopulationChange = city.population - populationBefore
  developZones(city, counts, coverage, metrics)
  city.lastBalance = metrics.balance + eventIncome - repairs
  city.funds += city.lastBalance
  recordEconomyMonth(city, getMetrics(city), {
    income: metrics.income + eventIncome,
    expenses: metrics.expenses + repairs,
    balance: city.lastBalance,
  })
  const displayBalance = `${city.lastBalance >= 0 ? '+' : '−'}${Math.abs(city.lastBalance).toLocaleString('ja-JP')}`
  log(city, `月次決算を締めました。収支 ${displayBalance}万円、人口 ${city.population.toLocaleString('ja-JP')}人。`, 'finance')
  return null
}
