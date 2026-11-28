const decimal = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });
const number = (value) => Number.isFinite(value) ? decimal.format(value) : "—";
const valueWith = (value, unit) => Number.isFinite(value) ? number(value) + unit : "—";
const observed = (record, field) => record?.[field] ?? record?.civic?.[field];
const date = (month) => {
  const offset = month + 3;
  return (2026 + Math.floor(offset / 12)) + "年" + (offset % 12 + 1) + "月";
};

export const STATISTIC_VIEWS = {
  economy: {
    label: "経済・雇用",
    fields: {
      averageSalary: ["平均給与（月額）", " 万円"],
      monthlyGDP: ["市内総生産（月額）", " 万円"],
      annualGDP: ["市内総生産（年換算）", " 万円"],
      gdpPerResident: ["一人あたり市内総生産（年換算）", " 万円"],
      unemploymentRate: ["失業率", "%"],
      employed: ["就業者数", " 人"]
    }
  },
  population: {
    label: "人口・暮らし",
    fields: {
      birthRate: ["普通出生率（年間・人口千人あたり）", "‰"],
      deathRate: ["普通死亡率（年間・人口千人あたり）", "‰"],
      population: ["人口", " 人"],
      births: ["出生数", " 人"],
      deaths: ["死亡数", " 人"],
      naturalChange: ["自然増減", " 人"],
      incidents: ["防犯通報", " 件"],
      safetyScore: ["防犯・安心度", " / 100"],
      childcareCoverage: ["保育の充足率", "%"],
      medicalCoverage: ["医療の充足率", "%"]
    }
  },
  finance: {
    label: "財政・収支",
    fields: {
      funds: ["市の資金残高", " 万円"],
      income: ["月間収入", " 万円"],
      expenses: ["月間支出", " 万円"],
      balance: ["月間収支", " 万円"]
    }
  }
};

function table(label, columns, rows) {
  return `<div class="dataset-scroll" role="region" aria-label="${label}" tabindex="0"><table><caption class="visually-hidden">${label}</caption>
    <thead><tr><th scope="col">${columns[0]}</th>${columns.slice(1).map((column) => `<th scope="col" class="numeric">${column}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([name, ...values]) => `<tr><th scope="row">${name}</th>${values.map((value) => `<td class="numeric">${value}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
}

function panel(title, text, body) {
  return `<section class="card sub-card analysis-panel"><h2>${title}</h2><p>${text}</p>${body}</section>`;
}

function kpis(entries) {
  return `<div class="analysis-summary">${entries.map(([label, value, unit, hint]) =>
    `<div class="card analysis-kpi"><span>${label}</span><strong>${number(value)}<small>${Number.isFinite(value) ? unit : ""}</small></strong><p>${hint}</p></div>`
  ).join("")}</div>`;
}

const breakdown = (items) => table("現在の内訳", ["指標", "現在値"], items);

function economicDetails(economy) {
  return panel("産業別の付加価値と雇用", "その産業で生み出した付加価値の月額と、雇用・給与の推計です。就業者には市外からの通勤者を含みます。",
    table("産業別データ", ["産業", "雇用枠", "就業者", "付加価値 / 月", "平均給与 / 月"], economy.sectors.map((sector) =>
      [sector.label, valueWith(sector.jobs, " 人"), valueWith(sector.employed, " 人"), valueWith(sector.monthlyGDP, " 万円"), valueWith(sector.averageSalary, " 万円")]
    ))) + panel("労働市場と住宅", "雇用枠と住宅容量は、道路につながる区画や稼働中の事業に応じて変わります。", breakdown([
      ["生産年齢人口", valueWith(economy.workingAgePopulation, " 人")],
      ["労働力人口", valueWith(economy.laborForce, " 人")], ["市民の就業者", valueWith(economy.employed, " 人")],
      ["失業者", valueWith(economy.unemployed, " 人")], ["市内の雇用枠", valueWith(economy.localJobs, " 人")],
      ["市外からの通勤者", valueWith(economy.inboundCommuters, " 人")], ["未充足の雇用枠", valueWith(economy.openJobs, " 人")],
      ["住宅の空き容量", valueWith(economy.housingVacancy, " 人分")], ["住宅の空き容量率", valueWith(economy.housingVacancyRate, "%")],
      ["一人あたり市内総生産（年換算）", valueWith(economy.gdpPerResident, " 万円")]
    ]));
}

function populationDetails(city, civic) {
  const last = city.civic.last;
  return panel("人口動態と生活サービス", "出生・死亡・通報は決算済みの直近月、率と充足率は現在の推計です。", breakdown([
    ["直近月の出生", valueWith(last?.births, " 人")], ["直近月の死亡", valueWith(last?.deaths, " 人")],
    ["直近月の自然増減", valueWith(last?.naturalChange, " 人")], ["直近月の通報", valueWith(last?.incidents, " 件")],
    ["防犯・安心度", valueWith(civic.safetyScore, " / 100")],
    ["保育（受入枠 / 利用希望）", number(civic.childcareCapacity) + " / " + valueWith(civic.childcareDemand, " 人")],
    ["医療（月間診療枠 / 需要）", number(civic.medicalCapacity) + " / " + valueWith(civic.medicalDemand, " 件")]
  ]));
}

function financeDetails(city, metrics) {
  return panel("翌月の予算見通し", "人件費、道路維持費、施策経費は支出見込に含まれます。", breakdown([
    ["市の資金", valueWith(city.funds, " 万円")], ["収入見込", valueWith(metrics.income, " 万円")],
    ["支出見込", valueWith(metrics.expenses, " 万円")], ["収支見込", valueWith(metrics.balance, " 万円")],
    ["課税対象（ゲーム内算定）", valueWith(metrics.taxBase, " 万円")], ["市税収入見込", valueWith(metrics.taxRevenue, " 万円")],
    ["人件費", valueWith(metrics.payroll, " 万円")], ["道路維持費", valueWith(metrics.roadUpkeep, " 万円")],
    ["暮らしの施策経費", valueWith(metrics.civic.policyCosts, " 万円")], ["経済施策経費", valueWith(metrics.economy.policyCosts, " 万円")],
    ["企業協定による月額収支", valueWith(metrics.civic.companyRevenue - metrics.civic.companyCosts, " 万円")]
  ]));
}

export function renderStatistics(city, metrics, { view, field, range }) {
  const { economy, civic } = metrics;
  const active = STATISTIC_VIEWS[view];
  const [title, unit] = active.fields[field];
  const history = city.economy.history.slice(-range);
  const overview = {
    economy: [
      ["平均給与", economy.averageSalary, " 万円 / 月", "就業者の税引前給与"],
      ["市内総生産（GDP）", economy.annualGDP, " 万円", "市内の付加価値・年換算"],
      ["失業率", economy.unemploymentRate, "%", "労働力人口に占める割合"],
      ["普通出生率", civic.birthRate, "‰", "年間・人口千人あたり"]
    ],
    population: [
      ["人口", city.population, " 人", "現在の市民数"],
      ["普通出生率", civic.birthRate, "‰", "年間・人口千人あたり"],
      ["普通死亡率", civic.deathRate, "‰", "年間・人口千人あたり"],
      ["自然増減", city.civic.last?.naturalChange, " 人", "直近月の出生数と死亡数の差"]
    ],
    finance: [
      ["市の資金", city.funds, " 万円", "現在残高"],
      ["収入見込", metrics.income, " 万円", "翌月"],
      ["支出見込", metrics.expenses, " 万円", "翌月"],
      ["収支見込", metrics.balance, " 万円", "翌月"]
    ]
  };
  const detail = view === "economy" ? economicDetails(economy) :
    view === "population" ? populationDetails(city, civic) : financeDetails(city, metrics);
  const options = Object.entries(active.fields).map(([key, [label]]) =>
    `<option value="${key}" ${key === field ? "selected" : ""}>${label}</option>`
  ).join("");
  const firstIndex = city.economy.history.length - history.length;
  const comparison = history.map((record, index) => {
    const current = observed(record, field);
    const prior = city.economy.history[firstIndex + index - 1];
    const previous = prior?.month === record.month - 1 ? observed(prior, field) : undefined;
    const prefix = current > previous ? "+" : "";
    const change = Number.isFinite(current) && Number.isFinite(previous) ? prefix + valueWith(current - previous, unit === "%" ? " pt" : unit) : "—";
    return [date(record.month), valueWith(current, unit), change];
  }).reverse();
  const last = history.at(-1);
  return `<div class="analysis-tabs" role="group" aria-label="統計の分野">${Object.entries(STATISTIC_VIEWS).map(([key, definition]) =>
    `<button type="button" class="button ${key === view ? "primary" : "secondary"}" data-action="statistics-view" data-view="${key}" aria-pressed="${key === view}">${definition.label}</button>`
  ).join("")}</div>
  ${kpis(overview[view])}
  <section class="card sub-card analysis-panel"><h2>月次推移</h2>
    <div class="analysis-toolbar">
      <label class="field">指標<select id="trend-field">${options}</select></label>
      <label class="field">表示期間<select id="trend-range">${[6, 12, 24, 60].map((count) =>
        `<option value="${count}" ${count === range ? "selected" : ""}>${count}か月</option>`
      ).join("")}</select></label>
    </div>
    ${last ? `<figure class="trend-figure"><canvas class="trend-canvas" role="img" aria-label="${title}の月次推移。数値は直下の表で確認できます。"></canvas>
      <figcaption>${date(last.month)} · ${title} ${valueWith(observed(last, field), unit)}</figcaption></figure>`
      + table(title + "の月別データ", ["月", title, "前月差"], comparison) :
      '<p class="analysis-empty">「翌月へ」を押すと、決算した月から月次データを記録します。</p>'}
  </section>
  <div class="analysis-grid">${detail}</div>
  <section class="card sub-card metric-definition"><h2>指標の定義</h2><dl>
    <div><dt>平均給与</dt><dd>就業者の税引前月給を、産業別の就業者数で加重平均します。</dd></div>
    <div><dt>市内総生産（GDP）</dt><dd>市内各産業の付加価値を合計します。年換算は月額の12倍です。</dd></div>
    <div><dt>普通出生率・普通死亡率</dt><dd>年間換算の出生・死亡を人口千人あたりで表示します。‰ は千分率です。</dd></div>
    <div><dt>集計時点</dt><dd>現在値は現在の配置・施策からの推計です。月次推移には決算済みの記録を最大60か月表示します。</dd></div>
  </dl></section>`;
}

export function drawTrend(canvas, history, field) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const points = history.filter((record) => Number.isFinite(observed(record, field)));
  if (!points.length) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  ctx.scale(pixelRatio, pixelRatio);

  const values = points.map((point) => observed(point, field));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max((max - min) * 0.15, Math.abs(max) * 0.025, 0.1);
  const low = min >= 0 ? Math.max(0, min - padding) : min - padding;
  const high = max + padding;
  const plot = { left: 67, right: width - 18, top: 16, bottom: height - 31 };
  const x = (index) => points.length === 1 ? (plot.left + plot.right) / 2 :
    plot.left + (plot.right - plot.left) * index / (points.length - 1);
  const y = (value) => plot.bottom - (plot.bottom - plot.top) * (value - low) / (high - low);
  ctx.font = "12px system-ui";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= 4; i += 1) {
    const tick = low + (high - low) * i / 4;
    const level = y(tick);
    ctx.strokeStyle = "#e2ebe2";
    ctx.beginPath();
    ctx.moveTo(plot.left, level);
    ctx.lineTo(plot.right, level);
    ctx.stroke();
    ctx.fillStyle = "#50695c";
    ctx.textAlign = "right";
    ctx.fillText(number(tick), plot.left - 8, level, plot.left - 10);
  }

  ctx.strokeStyle = "#2e6b52";
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  values.forEach((value, index) => {
    if (index === 0) ctx.moveTo(x(index), y(value));
    else ctx.lineTo(x(index), y(value));
  });
  ctx.stroke();
  ctx.fillStyle = "#2e6b52";
  values.forEach((value, index) => {
    if (points.length > 12 && index !== points.length - 1) return;
    ctx.beginPath();
    ctx.arc(x(index), y(value), index === points.length - 1 ? 4.5 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  const labelCount = Math.min(points.length, width < 420 ? 3 : 6);
  ctx.fillStyle = "#50695c";
  for (let i = 0; i < labelCount; i += 1) {
    const index = labelCount === 1 ? 0 : Math.round((points.length - 1) * i / (labelCount - 1));
    ctx.textAlign = i === 0 && labelCount > 1 ? "left" : i === labelCount - 1 && labelCount > 1 ? "right" : "center";
    ctx.fillText(date(points[index].month).replace("年", "/").replace("月", ""), x(index), height - 12);
  }
}
