export const SIZE = 18

export const RESOURCES = {
  harbor: {
    label: '港湾用地',
    facility: '商用埠頭',
    cost: 1480,
    description: '岸壁と埠頭を整備し、貨物の取扱いと港湾雇用を増やします。',
    color: '#367987',
  },
  ore: {
    label: '鉱床',
    facility: '鉱山事業所',
    cost: 1580,
    description: '鉱山を開発して採掘収入と雇用を得られます。周辺の住環境にも影響します。',
    color: '#785f89',
  },
  scenic: {
    label: '景勝地',
    facility: '観光案内・展望施設',
    cost: 1150,
    description: '観光施設を整備し、来訪者と観光収入を増やします。',
    color: '#ad7527',
  },
  fertile: {
    label: '肥沃な農地',
    facility: '農業生産拠点',
    cost: 850,
    description: '農園を整備し、農業収入と地域の雇用を増やします。',
    color: '#7c873c',
  },
  freshwater: {
    label: '湖畔の水資源',
    facility: '水源保全施設',
    cost: 1320,
    description: '水源を保全し、住宅地区の生活サービスを高めます。',
    color: '#4286a1',
  },
  junction: {
    label: '物流結節地',
    facility: '物流ターミナル',
    cost: 1500,
    description: '物流拠点を設け、出荷に伴う収入と雇用を増やします。',
    color: '#956537',
  },
  heritage: {
    label: '歴史資産',
    facility: '文化遺産公開施設',
    cost: 1230,
    description: '史跡を整備し、観光収入と市民満足度を高めます。',
    color: '#a6634f',
  },
}

export const SCENARIOS = {
  minato: {
    label: 'みなと川流域',
    cityName: 'みなと市',
    tag: '河川・市街地',
    headline: '川を渡って広がる街',
    description: '市役所の周りに住宅・商業・産業がそろう市街地です。橋の先の土地を使って街を広げられます。',
    teaser: '橋でつながる住宅地と商業地',
    specialty: '用途地域と公共事業',
    resource: null,
  },
  harbor: {
    label: '青浜湾',
    cityName: '青浜市',
    tag: '港湾・貿易',
    headline: '湾岸から交易を支える街',
    description: '深い湾に商用埠頭が稼働しています。沿岸の港湾用地と市街地を道路で結び、海上物流を育てられます。',
    teaser: '稼働中の埠頭と臨海工業地帯',
    specialty: '埠頭',
    resource: 'harbor',
  },
  mining: {
    label: '鉄嶺山地',
    cityName: '鉄嶺市',
    tag: '山地・鉱業',
    headline: '鉱床と暮らしを抱える山あいの街',
    description: '西に渓流、東に鉱床が広がります。鉱山は雇用と収入を生むため、住宅地との距離が開発の焦点です。',
    teaser: '渓流の谷と鉱床のある山腹',
    specialty: '鉱山',
    resource: 'ore',
  },
  tourism: {
    label: '凪浦海岸',
    cityName: '凪浦市',
    tag: '海岸・観光',
    headline: '海岸の景観を生かす観光都市',
    description: '浜辺の景勝地を観光施設として整備できます。商業地区や催しと組み合わせて来訪者を迎えます。',
    teaser: '砂浜と海を望む景勝地',
    specialty: '観光施設',
    resource: 'scenic',
  },
  farmland: {
    label: '実里平野',
    cityName: '実里市',
    tag: '平野・農業',
    headline: '農業と市街地が共に育つ平野',
    description: '南の平野に肥沃な農地が点在します。農園で地域の雇用を確保し、余裕のある土地を計画的に使います。',
    teaser: '南へ広がる田園と農業用水路',
    specialty: '農園',
    resource: 'fertile',
  },
  lake: {
    label: '水鏡湖盆',
    cityName: '水鏡市',
    tag: '湖畔・水資源',
    headline: '湖の水を市民の暮らしにつなぐ街',
    description: '東の湖に沿って開発用地が並びます。水源保全施設を整備し、公共サービスを充実させます。',
    teaser: '湾曲する湖岸と豊かな水源',
    specialty: '水源保全',
    resource: 'freshwater',
  },
  logistics: {
    label: '東継回廊',
    cityName: '東継市',
    tag: '幹線・物流',
    headline: '幹線道路が交わる流通都市',
    description: '東西と南北を結ぶ幹線道路が整備されています。結節地に物流拠点を設けて産業と流通を支えます。',
    teaser: '幹線道路と貨物の集積地',
    specialty: '物流拠点',
    resource: 'junction',
  },
  heritage: {
    label: '白壁城下',
    cityName: '白壁市',
    tag: '城下町・史跡',
    headline: '城下町の歴史を受け継ぐ街',
    description: '水路と緑地に囲まれたまちに史跡が残ります。史跡の保存と公開を進め、来訪者を迎えます。',
    teaser: '堀に囲まれた町並みと史跡',
    specialty: '史跡の保存・公開',
    resource: 'heritage',
  },
}

const river = [13, 13, 14, 14, 14, 13, 13, 12, 12, 12, 13, 14, 14, 14, 13, 12, 12, 12]
const bayShore = [16, 15, 14, 13, 12, 12, 12, 12, 12, 12, 13, 14, 14, 15, 16, 16, 17, 18]
const mountainCreek = [2, 2, 1, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 2]
const coast = [18, 18, 17, 17, 16, 16, 15, 15, 14, 14, 13, 13, 12, 12, 11, 10, 9, 7]
const canal = [15, 15, 15, 15, 15, 14, 14, 14, 14, 14, 15, 15, 16, 16, 16, 16, 15, 15]
const lakeLeft = [18, 18, 18, 15, 13, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 12, 13, 18]
const lakeRight = [0, 0, 0, 15, 16, 17, 17, 17, 17, 17, 17, 17, 16, 16, 15, 15, 14, 0]

const terrainProfiles = {
  minato: {
    water: (x, y) => x >= river[y] && x < river[y] + 2 + Number(y % 5 === 0),
  },
  harbor: {
    water: (x, y) => x >= bayShore[y],
    landscape: (x, y) => x >= bayShore[y] - 1 && y >= 11 ? 'beach' : null,
    horizontal: [[7, 1, 10], [12, 1, 13], [15, 7, 13]],
    vertical: [[13, 12, 16]],
    development: { industrial: [[11, 13], [12, 14], [14, 15]], commercial: [[11, 11]] },
    parcels: [[11, 7], [11, 8], [13, 11], [14, 13]],
    startingFacility: [11, 8],
  },
  mining: {
    water: (x, y) => x === mountainCreek[y],
    landscape: (x, y) => x >= 11 && (y < 7 || x >= 13) ? 'rock' : x < 3 && y < 4 ? 'woods' : null,
    horizontal: [[7, 2, 12], [12, 2, 12], [15, 7, 11]],
    vertical: [[12, 7, 12]],
    development: { industrial: [[11, 11], [13, 11]], park: [[4, 9], [2, 11]] },
    parcels: [[11, 5], [13, 7], [13, 12], [14, 3]],
  },
  tourism: {
    water: (x, y) => x >= coast[y] || (y >= 16 && x <= 2),
    landscape: (x, y) => x >= coast[y] - 2 && (y >= 8 || x >= 16) ? 'beach' : null,
    horizontal: [[7, 1, 12], [12, 2, 11], [15, 4, 9]],
    vertical: [[4, 12, 15]],
    development: { commercial: [[12, 8], [12, 9], [7, 14]], park: [[11, 10], [5, 13]] },
    parcels: [[11, 8], [11, 11], [9, 13], [7, 16]],
  },
  farmland: {
    water: (x, y) => x === canal[y] || (y === 16 && x >= 9 && x <= canal[y]),
    landscape: (x, y) => (y >= 13 || x <= 1 || (y <= 2 && x >= 11)) ? 'field' : null,
    horizontal: [[7, 1, 13], [12, 1, 11], [15, 4, 10]],
    vertical: [[4, 12, 15]],
    development: { commercial: [[11, 6], [12, 8]], park: [[2, 13]] },
    parcels: [[2, 13], [7, 13], [9, 14], [13, 15]],
  },
  lake: {
    water: (x, y) => x >= lakeLeft[y] && x <= lakeRight[y],
    landscape: (x, y) => x >= lakeLeft[y] - 2 || y >= 16 ? 'woods' : null,
    horizontal: [[7, 2, 10], [12, 2, 10], [15, 7, 10]],
    vertical: [],
    development: { park: [[11, 9], [9, 16]], residential: [[7, 13]] },
    parcels: [[11, 7], [11, 10], [11, 15], [12, 16]],
  },
  logistics: {
    water: (x, y) => (x <= 1 && y <= 6) || (x === 17 && y >= 9) || (x === 16 && y >= 14),
    landscape: (x, y) => x <= 2 && y >= 11 ? 'field' : null,
    horizontal: [[7, 1, 15], [12, 2, 15], [15, 2, 15]],
    vertical: [[13, 3, 10], [15, 7, 15]],
    development: { industrial: [[14, 8], [14, 9], [14, 14], [12, 13]], residential: [[4, 14]] },
    parcels: [[11, 8], [13, 11], [14, 11], [14, 6]],
  },
  heritage: {
    water: (x, y) => (x === 1 && y >= 4 && y <= 14) ||
      (x >= 1 && x <= 8 && y === 14) || (x === 8 && y >= 14 && y <= 16),
    landscape: (x, y) => (y <= 2 || x >= 12 || (x <= 2 && y >= 11)) ? 'woods' : null,
    horizontal: [[7, 1, 11], [12, 2, 11], [15, 7, 10]],
    vertical: [[11, 3, 7]],
    development: { commercial: [[8, 4], [11, 4]], park: [[3, 11], [5, 13], [7, 13]] },
    parcels: [[2, 4], [6, 2], [8, 13], [12, 4]],
  },
}

const centralDevelopment = {
  residential: [[2, 4], [4, 2], [5, 2], [7, 2], [8, 2], [2, 6], [3, 1], [4, 4], [5, 4], [7, 4], [9, 4], [9, 9], [2, 11], [6, 11], [7, 11], [8, 11]],
  commercial: [[4, 6], [5, 6], [7, 6], [8, 6], [5, 8], [6, 8], [8, 8], [9, 8], [5, 9], [11, 9]],
  industrial: [[1, 13], [2, 13], [4, 13], [5, 13], [6, 13], [8, 13], [10, 17]],
  park: [[2, 8], [4, 9], [8, 9], [9, 13], [9, 15]],
}

const minatoOutskirts = {
  residential: [[15, 8], [17, 8]],
  commercial: [[16, 11]],
  park: [[16, 5]],
}

export function createScenarioTiles(id = 'minato') {
  const scenario = Object.hasOwn(SCENARIOS, id) ? id : 'minato'
  const profile = terrainProfiles[scenario]
  const isLegacy = scenario === 'minato'
  const tiles = Array.from({ length: SIZE * SIZE }, (_, index) => {
    const x = index % SIZE
    const y = Math.floor(index / SIZE)
    if (profile.water(x, y)) return { type: 'water', terrain: 'water', level: 0 }
    const landscape = profile.landscape?.(x, y)
    return { type: 'grass', level: 0, ...(landscape ? { landscape } : {}) }
  })

  function place(x, y, type, level = 0) {
    const index = y * SIZE + x
    const tile = tiles[index]
    tiles[index] = { ...tile, type, level }
  }

  const horizontal = profile.horizontal ?? [[7, 1, 16], [12, 1, 11], [15, 7, 10]]
  const vertical = profile.vertical ?? [[16, 6, 10]]
  for (const [y, start, end] of [[3, 3, 10], [10, 3, 10], ...horizontal]) {
    for (let x = start; x <= end; x += 1) place(x, y, 'road')
  }
  for (const [x, start, end] of [[3, 2, 14], [6, 3, 7], [10, 2, 16], ...vertical]) {
    for (let y = start; y <= end; y += 1) place(x, y, 'road')
  }

  for (const [x, y] of profile.parcels ?? []) {
    tiles[y * SIZE + x].resource = SCENARIOS[scenario].resource
  }
  if (profile.startingFacility) place(...profile.startingFacility, 'resource', 1)

  const localDevelopment = isLegacy ? minatoOutskirts : profile.development
  for (const [type, locations] of Object.entries(centralDevelopment)) {
    const parcels = [...locations, ...(localDevelopment[type] ?? [])]
    parcels.forEach(([x, y], index) => {
      const tile = tiles[y * SIZE + x]
      if (isLegacy || (tile.type === 'grass' && !tile.resource)) {
        place(x, y, type, type !== 'park' && index % 4 === 0 ? 2 : 1)
      }
    })
  }

  place(7, 8, 'cityhall', 1)
  return tiles
}
