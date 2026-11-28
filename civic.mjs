export const POLICIES = {
  patrol: {
    label: '地域防犯パトロール', category: 'safety',
    description: '自治会と警察の連絡を支援し、通学路や人通りの少ない場所の見守りを厚くします。',
    levels: [
      { label: '定期巡回', cost: 0, description: '自治会と定例の巡回を続けます。' },
      { label: '見守り地区を拡大', cost: 34, description: '通学路と商店街の巡回を増やします。' },
      { label: '夕方・夜間も連携', cost: 68, description: '夕方と夜間に見守る地区を増やします。' },
    ],
  },
  lighting: {
    label: '防犯灯の整備', category: 'safety',
    description: '市道や通学路の暗い箇所を改善し、夜間の防犯対策を進めます。',
    levels: [
      { label: '既存設備を維持', cost: 0, description: '既設の防犯灯を点検します。' },
      { label: '要望箇所を整備', cost: 26, description: '住民から要望の多い道路に追加します。' },
      { label: '通学路を優先整備', cost: 55, description: '通学路の暗い区間を集中的に改善します。' },
    ],
  },
  fraud: {
    label: '特殊詐欺・消費者被害対策', category: 'safety',
    description: '金融機関や消費生活相談窓口と連携し、相談と注意喚起の機会を増やします。',
    levels: [
      { label: '窓口で案内', cost: 0, description: '相談先と注意事項を案内します。' },
      { label: '地域の出前講座', cost: 18, description: '集会所などで被害防止講座を開きます。' },
      { label: '電話機の対策も助成', cost: 40, description: '講座に加え、詐欺対策機器の費用を助成します。' },
    ],
  },
  schoolRoutes: {
    label: '通学路の合同点検', category: 'safety',
    description: '学校・道路管理者・警察が危険箇所を点検し、標識や見守りの配置を改善します。',
    levels: [
      { label: '通常点検', cost: 0, description: '学校からの通報に応じて危険箇所を点検します。' },
      { label: '関係機関と合同で点検', cost: 28, safety: 4, description: '学校・警察と重点箇所を回り、通学路の安全を高めます。' },
      { label: '点検後の改修まで支援', cost: 67, safety: 8, description: '点検で見つかった箇所の路面表示や注意標識を改善します。' },
    ],
  },
  cameras: {
    label: '地域防犯カメラの設置助成', category: 'safety',
    description: '自治会のカメラ設置費を助成し、設置場所と映像の管理手順を確認します。',
    levels: [
      { label: '設置の相談を受け付ける', cost: 0, description: '自治会に設置手続きと運用ルールを案内します。' },
      { label: '駅前と商店街に設置', cost: 32, safety: 3, description: '人が集まる場所に絞って設置費を助成します。' },
      { label: '自治会の更新も助成', cost: 61, safety: 6, description: '設置から年数が経った機器の更新と、映像の適切な管理を支援します。' },
    ],
  },
  childcare: {
    label: '保育の受入枠', category: 'families',
    description: '保育所の人員配置を支援し、保育を利用できる子どもの人数を増やします。',
    levels: [
      { label: '現行の受入枠', cost: 0, description: '既存の体制で受け入れます。' },
      { label: '人員配置を助成', cost: 50, description: '保育の受入枠を16人分増やします。' },
      { label: '受入枠と延長保育を拡充', cost: 104, description: '保育の受入枠を36人分増やします。' },
    ],
  },
  postpartum: {
    label: '産後ケアと訪問支援', category: 'families',
    description: '助産師の訪問や産後ケアの利用を支援し、乳児のいる家庭の負担を軽減します。',
    levels: [
      { label: '相談と訪問', cost: 0, description: '相談窓口と乳児家庭への訪問を続けます。' },
      { label: '日帰りケアを助成', cost: 32, description: '日帰りで専門家のケアを利用しやすくします。' },
      { label: '宿泊・訪問にも助成', cost: 72, description: '日帰りに加え、宿泊型と訪問型のケアを助成します。' },
    ],
  },
  familyHousing: {
    label: '子育て世帯の住まい支援', category: 'families',
    description: '子育て世帯が住居を確保しやすくなるよう、入居費用を助成します。',
    levels: [
      { label: '住まいの相談', cost: 0, description: '住宅や制度の相談を受け付けます。' },
      { label: '入居費用を助成', cost: 42, description: '住宅に余裕がある場合に、育児世帯の定住を後押しします。' },
      { label: '対象を拡大', cost: 86, description: '対象となる世帯を広げます。空き家が少ない場合は効果が限られます。' },
    ],
  },
  maternity: {
    label: '妊娠・出産の相談と給付', category: 'families',
    description: '妊娠届の面談から出産後の相談までをつなぎ、育児用品などの費用を助成します。',
    levels: [
      { label: '通常の相談窓口', cost: 0, description: '妊娠届の受付時に利用できる支援を案内します。' },
      { label: '面談と出産準備の助成', cost: 38, familySupport: 9, description: '妊娠期の面談を増やし、出産準備費の一部を助成します。' },
      { label: '届け出前後の支援を拡充', cost: 82, familySupport: 19, description: '出産前後の面談と給付を拡充し、乳児のいる家庭の負担を減らします。' },
    ],
  },
  schoolAid: {
    label: '学校給食・就学費支援', category: 'families',
    description: '小中学生がいる家庭の給食費や学用品費を支援します。',
    levels: [
      { label: '既存の就学援助', cost: 0, description: '給食費など既存の援助制度を案内します。' },
      { label: '給食費を追加助成', cost: 42, familySupport: 8, description: '学齢期の子どもがいる家庭の給食費を軽減します。' },
      { label: '学用品・通学用品にも助成', cost: 88, familySupport: 16, description: '給食費に加えて新入学時などに必要な用品の費用を軽減します。' },
    ],
  },
  checkups: {
    label: '健康診査・がん検診', category: 'health',
    description: '予約枠や地域の検診日程を追加し、病気の早期発見を支援します。',
    levels: [
      { label: '通常日程', cost: 0, description: '年度内の通常枠で検診を受け付けます。' },
      { label: '休日の受診枠を追加', cost: 29, description: '勤労者などが受診できる時間帯を広げます。' },
      { label: '巡回検診を実施', cost: 64, description: '休日枠に加え、地区を回る巡回検診を実施します。' },
    ],
  },
  afterHours: {
    label: '夜間・休日診療', category: 'health',
    description: '地域の医師会と協定を結び、平日の診療時間外にも受診できる枠を確保します。',
    levels: [
      { label: '当番医を案内', cost: 0, description: '既存の当番医を案内します。' },
      { label: '休日診療を拡充', cost: 54, description: '月間の診療枠を24件追加します。' },
      { label: '夜間診療も拡充', cost: 106, description: '月間の診療枠を52件追加します。' },
    ],
  },
  homeCare: {
    label: '在宅医療・介護連携', category: 'health',
    description: '訪問診療や訪問看護の紹介を支援し、通院が難しい人にも医療を届けます。',
    levels: [
      { label: '窓口で連携', cost: 0, description: '医療・介護の相談先を案内します。' },
      { label: '訪問調整を支援', cost: 37, description: '医療機関による訪問調整を助成します。' },
      { label: '訪問支援を拡大', cost: 80, description: '医師や看護職の連携事業を市内全域に広げます。' },
    ],
  },
  remoteCare: {
    label: '巡回・オンライン診療', category: 'health',
    description: '通院先の少ない地区を巡回し、診療施設があれば看護職がオンライン診療を支援します。',
    levels: [
      { label: '通常の診療案内', cost: 0, description: '地区ごとに利用できる診療施設を案内します。' },
      { label: '巡回診療を追加', cost: 45, medicalSlots: 16, description: '通院先の少ない地区を回り、診療枠を月16件追加します。' },
      { label: '診療施設とオンライン連携', cost: 92, medicalSlots: 24, connectedMedicalSlots: 13, description: '巡回枠を拡張し、道路につながる診療施設2か所までで月13件ずつ追加します。' },
    ],
  },
  medicalRide: {
    label: '高齢者の通院・移動支援', category: 'health',
    description: '長距離の移動が難しい高齢者に、通院車両や乗車券を提供します。',
    levels: [
      { label: '交通手段を案内', cost: 0, description: '通院経路と既存の交通サービスを案内します。' },
      { label: '乗合通院を助成', cost: 34, medicalSlots: 10, deathRateReduction: 0.12, description: '乗合車両の費用を助成し、受診できる住民を増やします。' },
      { label: '送迎先と利用枠を拡大', cost: 72, medicalSlots: 23, deathRateReduction: 0.26, description: '利用枠を増やし、商業地区から離れた住民の通院も支援します。' },
    ],
  },
}

export const COMPANIES = {
  logistics: {
    label: '東湾ロジスティクス', sector: '物流・倉庫',
    description: '配送拠点の新設を検討しています。市は道路や周辺環境の支援範囲を交渉します。',
    requirements: { population: 900, department: 'logistics', staff: 2 },
    offers: [
      { label: '小規模の配送拠点', description: '公共投資を抑えて段階的に操業します。', signingCost: 600, monthlyCost: 28, monthlyRevenue: 74, jobs: 42, trust: 62 },
      { label: '広域共同配送拠点', description: '初期の道路整備を市が負担し、取扱量と雇用を増やします。', signingCost: 1680, monthlyCost: 57, monthlyRevenue: 163, jobs: 105, trust: 56 },
      { label: '地元雇用・交通対策協定', description: '地元採用を優先する一方、市は周辺の交通対策を維持します。', signingCost: 1110, monthlyCost: 65, monthlyRevenue: 119, jobs: 85, trust: 73, safetySupport: 2 },
    ],
  },
  healthcare: {
    label: '青葉メディカルサービス', sector: '医療・訪問看護',
    description: '診療や訪問看護を提供する事業者です。受診枠と市の委託費を調整できます。',
    requirements: { population: 650, department: 'health', staff: 2 },
    offers: [
      { label: '昼間の外来相談', description: '通常時間帯の医療相談を追加します。', signingCost: 470, monthlyCost: 37, monthlyRevenue: 38, jobs: 26, trust: 63, medicalSlots: 15 },
      { label: '夜間外来と訪問看護', description: '委託費を増やし、地域の受診と訪問支援を拡充します。', signingCost: 1080, monthlyCost: 95, monthlyRevenue: 67, jobs: 54, trust: 70, medicalSlots: 46 },
      { label: '巡回診療協定', description: '受診先の少ない地区を巡回する枠を確保します。', signingCost: 720, monthlyCost: 53, monthlyRevenue: 45, jobs: 33, trust: 76, medicalSlots: 29 },
    ],
  },
  childcare: {
    label: 'ひなた保育事業社', sector: '保育・子育て支援',
    description: '認可保育施設での受入枠の確保に向け、市と運営条件を調整します。',
    requirements: { population: 600, department: 'families', staff: 2 },
    offers: [
      { label: '小規模保育の受け入れ', description: '対象地区を絞って枠を確保します。', signingCost: 390, monthlyCost: 33, monthlyRevenue: 22, jobs: 14, trust: 64, childcareSlots: 14 },
      { label: '保育枠と延長保育を拡充', description: '市の運営負担が増える代わりに、受入枠と雇用を大きく増やします。', signingCost: 980, monthlyCost: 79, monthlyRevenue: 36, jobs: 32, trust: 70, childcareSlots: 39 },
      { label: '地域施設との共同運営', description: '既存の子育て施設と連携して運営します。', signingCost: 620, monthlyCost: 54, monthlyRevenue: 29, jobs: 22, trust: 78, childcareSlots: 24 },
    ],
  },
  retail: {
    label: 'まちなか市場商事', sector: '小売・地域商業',
    description: '食品や地元産品を扱う店舗を開設し、出店規模と地域向け施策を交渉します。',
    requirements: { population: 1100, department: 'industry', staff: 2 },
    offers: [
      { label: '生活用品の小規模店舗', description: '市の負担を抑えて買い物先を増やします。', signingCost: 510, monthlyCost: 19, monthlyRevenue: 60, jobs: 32, trust: 60 },
      { label: '大型商業施設', description: '雇用と税収が増える一方、初期の交通整備費がかかります。', signingCost: 1450, monthlyCost: 48, monthlyRevenue: 152, jobs: 101, trust: 54 },
      { label: '地元産品との共同販路', description: '地元の出店枠と店周辺の見守りに協力します。', signingCost: 890, monthlyCost: 48, monthlyRevenue: 98, jobs: 61, trust: 74, safetySupport: 3 },
    ],
  },
  tourism: {
    label: '水辺めぐり観光', sector: '観光・地域交通',
    description: '地元の観光施設や商店を回る旅行を企画しています。誘客の規模と市の負担を調整します。',
    requirements: { population: 720, department: 'tourism', staff: 2 },
    offers: [
      { label: '地元ガイドと徒歩ツアー', description: '初期費用を抑え、少人数の周遊を始めます。', signingCost: 460, monthlyCost: 28, monthlyRevenue: 50, jobs: 19, trust: 70, visitors: 78 },
      { label: '観光シャトルを共同運行', description: '週末に便を増やし、広い地域から観光客を迎えます。', signingCost: 1260, monthlyCost: 89, monthlyRevenue: 127, jobs: 42, trust: 60, visitors: 235 },
      { label: '商店・文化施設と周遊協定', description: '商店街と地域の文化施設を結び、地域への還元を広げます。', signingCost: 850, monthlyCost: 53, monthlyRevenue: 86, jobs: 33, trust: 79, visitors: 146 },
    ],
  },
  manufacturing: {
    label: '鉄嶺精密工業', sector: '製造・部品加工',
    description: '部品工場の立地を検討しています。地元採用や製造工程の騒音対策を協議します。',
    requirements: { population: 1000, department: 'industry', staff: 2 },
    offers: [
      { label: '既存工業地への小規模立地', description: '雇用を増やしながら市の初期投資と周辺への負担を抑えます。', signingCost: 680, monthlyCost: 27, monthlyRevenue: 92, jobs: 48, trust: 66, pollution: 3 },
      { label: '大規模ラインを誘致', description: '大きな雇用と税収を生む一方、騒音や搬出入による負荷が増えます。', signingCost: 1720, monthlyCost: 62, monthlyRevenue: 201, jobs: 128, trust: 54, pollution: 12 },
      { label: '環境保全・地元雇用協定', description: '市と事業者が防音や地元採用を進め、環境への負荷を抑えます。', signingCost: 1210, monthlyCost: 78, monthlyRevenue: 131, jobs: 88, trust: 80, pollution: 1 },
    ],
  },
  produce: {
    label: '実里地域生産者組合', sector: '農業・食品流通',
    description: '地域の農産物を集荷し、市場や学校給食へ届ける協定を提案しています。',
    requirements: { population: 680, department: 'agriculture', staff: 2 },
    offers: [
      { label: '週末の直売所を開設', description: '小さな規模から販路を広げ、市の月額負担を抑えます。', signingCost: 420, monthlyCost: 25, monthlyRevenue: 51, jobs: 21, trust: 66, visitors: 38 },
      { label: '共同集荷・加工拠点を整備', description: '集荷と加工の拠点を設けて、雇用と出荷を大きく伸ばします。', signingCost: 1190, monthlyCost: 67, monthlyRevenue: 128, jobs: 63, trust: 59 },
      { label: '学校給食に地場産品を供給', description: '食材の安定調達を支援し、給食費の上昇を抑えます。', signingCost: 730, monthlyCost: 69, monthlyRevenue: 61, jobs: 36, trust: 82, familySupport: 12 },
    ],
  },
}

const companyDepartmentLabels = {
  logistics: '物流戦略課', health: '医療政策課', families: '子育て支援課', industry: '産業振興課',
  tourism: '観光振興課', agriculture: '農政課',
}
const companyStatuses = ['available', 'review', 'active', 'withdrawn', 'terminated']

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function newCompany() {
  return { status: 'available', offerIndex: 0, reviewMonth: -1, trust: 0, history: [] }
}

export function createCivicState() {
  return {
    policies: Object.fromEntries(Object.keys(POLICIES).map(id => [id, 0])),
    companies: Object.fromEntries(Object.keys(COMPANIES).map(id => [id, newCompany()])),
    accumulators: { births: 0, deaths: 0, incidents: 0 },
    last: null,
  }
}

export function migrateCivicState(value) {
  const state = createCivicState()
  for (const [id, { levels }] of Object.entries(POLICIES)) {
    const level = value?.policies?.[id]
    if (Number.isInteger(level) && levels[level]) state.policies[id] = level
  }
  for (const [id, { offers }] of Object.entries(COMPANIES)) {
    const company = value?.companies?.[id]
    if (!companyStatuses.includes(company?.status) || !Number.isInteger(company.offerIndex) || !offers[company.offerIndex]) continue
    state.companies[id] = {
      status: company.status,
      offerIndex: company.offerIndex,
      reviewMonth: Number.isInteger(company.reviewMonth) ? company.reviewMonth : -1,
      trust: Number.isFinite(company.trust) ? clamp(company.trust, 0, 100) : 0,
      history: Array.isArray(company.history) ? company.history.filter(entry =>
        Number.isInteger(entry?.month) && typeof entry.text === 'string').slice(-40) : [],
    }
  }
  for (const key of Object.keys(state.accumulators)) {
    const amount = value?.accumulators?.[key]
    if (Number.isFinite(amount) && amount >= 0 && amount < 1) state.accumulators[key] = amount
  }
  const last = value?.last
  if (last && ['month', 'births', 'deaths', 'incidents'].every(key => Number.isInteger(last[key]) && last[key] >= 0)) {
    const { month, births, deaths, incidents } = last
    state.last = { month, births, deaths, incidents, naturalChange: births - deaths }
  }
  return state
}

function staffAt(city, department) {
  return city.departments?.[department] ?? 1
}

function companyHistory(city, record, text) {
  record.history.push({ month: city.month, text })
  if (record.history.length > 40) record.history.shift()
}

function logAgreement(city, id, text) {
  city.logs.unshift({ month: city.month, text: `${COMPANIES[id].label}との${text}`, kind: 'contract' })
  city.logs.length = Math.min(city.logs.length, 80)
}

export function setPolicy(city, id, level) {
  if (!Object.hasOwn(POLICIES, id) || !Number.isInteger(level) || !POLICIES[id].levels[level]) return '施策と実施水準を選んでください。'
  city.civic.policies[id] = level
  return null
}

export function companyIssue(city, id) {
  if (!Object.hasOwn(COMPANIES, id)) return '企業を選んでください。'
  const { population, department, staff } = COMPANIES[id].requirements
  if (city.population < population) return `人口が${population.toLocaleString('ja-JP')}人以上必要です。`
  if (staffAt(city, department) < staff) return `${companyDepartmentLabels[department]}の職員が${staff}人以上必要です。`
  return null
}

export function negotiateCompany(city, id, offerIndex) {
  if (!Object.hasOwn(COMPANIES, id)) return '企業を選んでください。'
  const { offers } = COMPANIES[id]
  if (!Number.isInteger(offerIndex) || !offers[offerIndex]) return '協定条件を選んでください。'
  const record = city.civic.companies[id]
  if (record.status === 'active') return '協定の条件を変更するには、先に締結済みの協定を終了してください。'
  const issue = companyIssue(city, id)
  if (issue) return issue
  if (record.status === 'review' && record.offerIndex === offerIndex) return null

  const revised = record.status === 'review'
  record.status = 'review'
  record.offerIndex = offerIndex
  record.reviewMonth = city.month
  record.trust = offers[offerIndex].trust
  companyHistory(city, record, `企業と「${offers[offerIndex].label}」の条件を調整し、${revised ? '改めて' : ''}契約検査課に審査を依頼しました。`)
  logAgreement(city, id, '協定案を審査に回しました。')
  return null
}

export function decideCompany(city, id, approve) {
  if (!Object.hasOwn(COMPANIES, id) || typeof approve !== 'boolean') return '承認または差し戻しを選んでください。'
  const record = city.civic.companies[id]
  if (record.status !== 'review') return '審査中の協定を選んでください。'
  if (!approve) {
    record.status = 'available'
    companyHistory(city, record, '市長が協定案を差し戻しました。条件を再調整できます。')
    logAgreement(city, id, '協定案を差し戻しました。')
    return null
  }
  if (city.month <= record.reviewMonth) return '翌月の審査を終えると決裁できます。'
  const issue = companyIssue(city, id)
  if (issue) return issue
  const offer = COMPANIES[id].offers[record.offerIndex]
  if (city.funds < offer.signingCost) return '協定の初期費用をまかなう資金が不足しています。'
  city.funds -= offer.signingCost
  record.status = 'active'
  record.trust = offer.trust
  companyHistory(city, record, '市長決裁を経て協定を締結し、初期費用を支出しました。')
  logAgreement(city, id, '協定案を決裁し、協定を締結しました。')
  return null
}

export function endCompany(city, id) {
  if (!Object.hasOwn(COMPANIES, id)) return '企業を選んでください。'
  const record = city.civic.companies[id]
  if (record.status === 'active') {
    record.status = 'terminated'
    companyHistory(city, record, '市が協定を終了しました。翌月以降の支出・収入と雇用への効果は終了します。')
    logAgreement(city, id, '協定を終了しました。')
    return null
  }
  if (record.status === 'review') {
    record.status = 'withdrawn'
    companyHistory(city, record, '市が協定案を取り下げました。')
    logAgreement(city, id, '協定案を取り下げました。')
    return null
  }
  return '終了または取り下げができる協定を選んでください。'
}

function companyContributions(state) {
  const totals = {
    companyCosts: 0, companyRevenue: 0, companyJobs: 0, childcareSlots: 0, medicalSlots: 0,
    safetySupport: 0, visitors: 0, pollution: 0, familySupport: 0,
  }
  for (const [id, record] of Object.entries(state.companies)) {
    if (record.status !== 'active') continue
    const offer = COMPANIES[id].offers[record.offerIndex]
    totals.companyCosts += offer.monthlyCost
    totals.companyRevenue += offer.monthlyRevenue
    totals.companyJobs += offer.jobs
    totals.childcareSlots += offer.childcareSlots ?? 0
    totals.medicalSlots += offer.medicalSlots ?? 0
    totals.safetySupport += offer.safetySupport ?? 0
    totals.visitors += offer.visitors ?? 0
    totals.pollution += offer.pollution ?? 0
    totals.familySupport += offer.familySupport ?? 0
  }
  return totals
}

function coverage(capacity, demand) {
  return demand > 0 ? clamp(Math.round(capacity / demand * 100), 0, 100) : 100
}

function roundRate(value) {
  return Math.round(value * 10) / 10
}

export function civicMetrics(city, baseMetrics, context = {}) {
  const state = city.civic ?? createCivicState()
  const levels = state.policies
  const policyLevel = id => POLICIES[id].levels[levels[id] ?? 0]
  const companies = companyContributions(state)
  const population = city.population
  const policyCosts = Object.keys(POLICIES).reduce((sum, id) => sum + policyLevel(id).cost, 0)
  const monthlyCosts = policyCosts + companies.companyCosts
  const monthlyRevenue = companies.companyRevenue

  const safetyStaff = staffAt(city, 'safety')
  const employmentGap = Math.max(0, population * 0.55 - baseMetrics.jobs - companies.companyJobs)
  const safetyPolicies = (policyLevel('schoolRoutes').safety ?? 0) + (policyLevel('cameras').safety ?? 0)
  const safetyScore = clamp(Math.round(42 + baseMetrics.service * 0.19 + safetyStaff * 4 + (context.policeStations ?? 0) * 10 +
    levels.patrol * 7 + levels.lighting * 5 + levels.fraud * 3 + safetyPolicies + companies.safetySupport -
    Math.min(14, employmentGap / 55)), 0, 100)
  const crimeRate = roundRate(clamp(19.2 - safetyScore * 0.16, 2.5, 20))

  const childcareDemand = Math.round(population * 0.042)
  const childcareCapacity = 17 + staffAt(city, 'families') * 6 + (context.daycares ?? 0) * 48 +
    [0, 16, 36][levels.childcare] + companies.childcareSlots
  const childcareCoverage = coverage(childcareCapacity, childcareDemand)
  const vacancy = population > 0 ? clamp((baseMetrics.capacity - population) / population, 0, 0.2) : 0
  const maternitySupport = policyLevel('maternity').familySupport ?? 0
  const schoolSupport = (policyLevel('schoolAid').familySupport ?? 0) + companies.familySupport
  const familySupport = clamp(Math.round(14 + childcareCoverage * 0.44 + levels.postpartum * 6 +
    levels.familyHousing * vacancy * 30 + maternitySupport + schoolSupport), 0, 100)
  const birthRate = roundRate(5.5 + childcareCoverage * 0.029 + levels.postpartum * 0.55 +
    levels.familyHousing * vacancy * 4 + city.approval * 0.012 + maternitySupport * 0.036 + schoolSupport * 0.018)

  const medicalDemand = Math.round(population * 0.108)
  const clinics = context.clinics ?? 0
  const hospitals = context.hospitals ?? 0
  const remoteCare = policyLevel('remoteCare')
  const medicalRide = policyLevel('medicalRide')
  const accessSlots = (remoteCare.medicalSlots ?? 0) + (medicalRide.medicalSlots ?? 0) +
    Math.min(2, clinics + hospitals) * (remoteCare.connectedMedicalSlots ?? 0)
  const medicalCapacity = 70 + staffAt(city, 'health') * 12 + clinics * 54 +
    hospitals * 142 + [0, 24, 52][levels.afterHours] + levels.homeCare * 14 + accessSlots + companies.medicalSlots
  const medicalCoverage = coverage(medicalCapacity, medicalDemand)
  const deathRate = roundRate(clamp(12.2 - medicalCoverage * 0.03 - levels.checkups * 0.36 -
    levels.homeCare * 0.35 - (medicalRide.deathRateReduction ?? 0), 6.8, 12.2))

  const monthlyBirths = population * birthRate / 12000
  const monthlyDeaths = population * deathRate / 12000
  const monthlyIncidents = population * crimeRate / 12000
  const births = Math.floor(monthlyBirths + state.accumulators.births)
  const deaths = Math.floor(monthlyDeaths + state.accumulators.deaths)
  const incidents = Math.floor(monthlyIncidents + state.accumulators.incidents)
  return {
    safetyScore, crimeRate, incidents, childcareCapacity, childcareDemand, childcareCoverage, familySupport,
    birthRate, births, deathRate, deaths, naturalChange: births - deaths, medicalCapacity, medicalDemand, medicalCoverage,
    policyCosts, companyCosts: companies.companyCosts, companyRevenue: companies.companyRevenue, companyJobs: companies.companyJobs,
    companyVisitors: companies.visitors, companyPollution: companies.pollution,
    monthlyCosts, monthlyRevenue, monthlyBirths, monthlyDeaths, monthlyIncidents,
  }
}

export function advanceCivicMonth(city, metrics) {
  const { accumulators, companies } = city.civic
  const { births, deaths, incidents, naturalChange } = metrics
  accumulators.births = accumulators.births + metrics.monthlyBirths - births
  accumulators.deaths = accumulators.deaths + metrics.monthlyDeaths - deaths
  accumulators.incidents = accumulators.incidents + metrics.monthlyIncidents - incidents
  city.civic.last = { month: city.month, births, deaths, incidents, naturalChange }

  const logs = []
  for (const [id, record] of Object.entries(companies)) {
    if (record.status !== 'active') continue
    const issue = companyIssue(city, id)
    const trustChange = issue ? -11 : city.funds < 0 ? -7 : city.approval < 45 ? -4 : 2
    record.trust = clamp(record.trust + trustChange, 0, 100)
    if (record.trust > 0) continue
    record.status = 'terminated'
    const text = `${COMPANIES[id].label}は協定を終了しました。${issue ?? '市の財政や市民満足度の低下が続いています。'}`
    companyHistory(city, record, text)
    logs.push({ text, kind: 'contract' })
  }

  const approvalDelta = Number(metrics.safetyScore >= 75 && metrics.medicalCoverage >= 90 && metrics.childcareCoverage >= 85) -
    Number(metrics.safetyScore < 42 || metrics.medicalCoverage < 40)
  return {
    fundsDelta: metrics.monthlyRevenue - metrics.monthlyCosts,
    populationDelta: naturalChange,
    approvalDelta,
    logs,
  }
}
