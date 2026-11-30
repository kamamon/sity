import {
  createCity, migrateCity, getMetrics, getDepartmentMetrics, getResourceInfo, tileAt, tileIssue, buildTile, advanceMonth,
  createProject, selectBid, negotiate, submitReview, decideProject, cancelProject, changeStaff,
  setTax, scheduleEvent, cancelEvent, eventCost, eventIssue, getEventTypes, buildCost, ZONES, PROJECTS, DEPARTMENTS, EVENTS, CHANNELS, TERMS
} from "./simulation.mjs";
import { POLICIES, COMPANIES, setPolicy, negotiateCompany, decideCompany, endCompany, companyIssue } from "./civic.mjs";
import { ECONOMIC_POLICIES, setEconomicPolicy } from "./economy.mjs";
import { STATISTIC_VIEWS, renderStatistics, drawTrend } from "./statistics-view.mjs";
import { createMap } from "./city-map.mjs";
import { SCENARIOS, RESOURCES, MAP_SIZES, citySize, createScenarioTiles } from "./scenarios.mjs";
import { readGame, writeGame, mapSlot, parseMapSlot } from "./game-saves.mjs";
import { icon } from "./icons.mjs";

const $ = (selector) => document.querySelector(selector);
const number = new Intl.NumberFormat("ja-JP");
const format = (value) => number.format(value);
const money = (value) => format(value) + " 万円";
const signed = (value) => (value > 0 ? "+" : value < 0 ? "−" : "") + format(Math.abs(value));
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const dateLabel = (month) => {
  const offset = Math.max(0, month + 3);
  return (2026 + Math.floor(offset / 12)) + "年" + (offset % 12 + 1) + "月";
};

const pages = {
  overview: ["都市概要", "dashboard", ""],
  hall: ["市役所・組織", "landmark", "部局の職員数と市税率を調整します。"],
  civic: ["暮らし・企業", "people", "防犯・子育て・医療の施策と企業協定を管理します。"],
  economics: ["経済政策", "factory", "雇用や産業への支援を選び、市の月額予算に反映します。"],
  contracts: ["契約・決裁", "file", "業者の見積もりを比較し、条件を交渉して起案を決裁します。"],
  outreach: ["広報・イベント", "megaphone", "開催月、規模、告知媒体を決めて、街の催しや広報を計画します。"],
  works: ["公共事業", "hammer", "用地を選んで公共施設を計画し、工事の進捗を確認します。"],
  statistics: ["都市統計", "chart", "給与・市内総生産・人口動態・財政の現在値と月次推移を確認します。"],
  reports: ["月次レポート", "file", "財政の見通しと市政の進捗を確認します。"]
};
const groups = [["都市", ["overview", "statistics"]], ["市政", ["hall", "civic", "economics", "contracts", "outreach", "works"]], ["記録", ["reports"]]];
const projectStatus = { estimate: "見積もり", review: "審査中", decision: "決裁待ち", construction: "工事中", complete: "完了", cancelled: "取下げ済み" };
const reviewableStatuses = ["estimate", "review", "decision"];
const eventStatus = { scheduled: "予定", complete: "開催済み", cancelled: "中止" };
const zoneIcons = { inspect: "pointer", road: "road", residential: "house", commercial: "store", industrial: "factory", park: "trees", bulldoze: "erase" };
const zoneLabels = { inspect: "調査", road: "道路", residential: "住宅", commercial: "商業", industrial: "工業", park: "公園", bulldoze: "撤去" };

function loadGame() {
  try {
    return readGame(window.localStorage);
  } catch {
    return { active: "minato", slots: {} };
  }
}

const game = loadGame();
let city = loadCity(game.active);
let page = "overview";
let activeTool = "inspect";
let selected = null;
let pendingTile = null;
let overlay = "normal";
let modal = null;
let toastTimer;
let eventDraft = null;
let civicTab = "safety";
let statisticsView = "economy";
let statisticField = "averageSalary";
let statisticRange = 12;
let contractFilter = "all";
let projectCategory = "all";
let eventFilter = "all";
let draftMapSize = citySize(city);

const dialog = $("#dialog");
const map = createMap($("#city-map"), { onSelect: useTile });
for (const element of document.querySelectorAll("[data-icon]")) {
  element.innerHTML = icon(element.dataset.icon);
}

function save() {
  game.slots[game.active] = city;
  try {
    writeGame(window.localStorage, game);
    $("#save-label").textContent = "自動保存済み";
  } catch {
    $("#save-label").textContent = "保存できません";
  }
}

function loadCity(slot) {
  const { scenario, size } = parseMapSlot(slot);
  return game.slots[slot] ? migrateCity(game.slots[slot]) : createCity(scenario, size);
}

function switchScenario(slot) {
  if (!parseMapSlot(slot)) return;
  dialog.close();
  if (slot === game.active) return;
  save();
  game.active = slot;
  city = loadCity(slot);
  activeTool = "inspect";
  selected = null;
  pendingTile = null;
  eventDraft = null;
  overlay = "normal";
  $("#map-overlay").value = overlay;
  map.resetView();
  save();
  navigate("overview");
  window.scrollTo(0, 0);
  notify(SCENARIOS[city.scenario].cityName + " · " + format(city.tiles.length) + "マスの市政を開きました。");
}

function notify(message, error = false) {
  const toast = $("#toast");
  toast.classList.toggle("error", error);
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 3600);
}

function change(error, message, onSuccess) {
  if (error) {
    if (dialog.open) {
      $(".dialog-feedback").textContent = error;
    } else {
      notify(error, true);
    }
    return;
  }
  save();
  onSuccess?.();
  render();
  if (dialog.open) renderDialog();
  if (message && !dialog.open) notify(message);
}

function navigate(next) {
  if (!Object.hasOwn(pages, next)) next = "overview";
  setMenu(false);
  if (next !== "overview") pendingTile = null;
  if (next !== page) window.scrollTo(0, 0);
  page = next;
  if (location.hash !== "#" + next) window.history.pushState(null, "", "#" + next);
  render();
}

function setMenu(open, restoreFocus = false) {
  const toggle = $("#nav-toggle");
  if (!toggle || toggle.getAttribute("aria-expanded") === String(open)) return;
  toggle.setAttribute("aria-expanded", String(open));
  if (open) $("#navigation a[aria-current='page']")?.focus({ preventScroll: true });
  if (restoreFocus) toggle.focus({ preventScroll: true });
}

function heading(title, image, subtitle = "", right = "") {
  return `<div class="card-heading"><div class="card-title"><span class="heading-icon">${icon(image)}</span><div><h2>${title}</h2>${subtitle ? "<p>" + subtitle + "</p>" : ""}</div></div>${right}</div>`;
}

function action(label, type, attributes = "", style = "secondary") {
  return `<button class="button ${style}" type="button" data-action="${type}" ${attributes}>${label}</button>`;
}

const badge = (status, labels = projectStatus) => `<span class="status ${status}">${labels[status]}</span>`;
const detail = (label, value) => `<div class="details-line"><span>${label}</span><b>${value}</b></div>`;

function render() {
  const metrics = getMetrics(city);
  const scenario = SCENARIOS[city.scenario];
  $("#brand-city").textContent = scenario.cityName;
  $("#topbar-city").textContent = scenario.cityName;
  $("#city-name").textContent = scenario.cityName;
  $("#city-tag").textContent = scenario.tag;
  $("#city-headline").textContent = scenario.headline;
  document.title = scenario.cityName + " | 市政シミュレーション";
  const focus = document.activeElement;
  const activeNav = focus?.matches("#navigation a") ? focus.hash : null;
  const subpageFocus = focus?.matches("#subpage button[data-action]") ? { ...focus.dataset } : null;
  const subpageInput = focus?.matches("#subpage select[id]") ? focus.id : null;
  $("#breadcrumb").textContent = pages[page][0];
  $("#city-date").textContent = dateLabel(city.month);
  $("#navigation").innerHTML = groups.map(([label, items]) =>
    `<div class="nav-group"><h2>${label}</h2>${items.map((key) =>
      `<a class="nav-link" href="#${key}" ${key === page ? 'aria-current="page"' : ""}>${icon(pages[key][1])}<span>${pages[key][0]}</span>${key === "contracts" && metrics.pending ? `<span class="nav-badge">${metrics.pending}</span>` : ""}</a>`
    ).join("")}</div>`).join("");
  if (activeNav) {
    [...document.querySelectorAll("#navigation a")].find((link) => link.hash === activeNav)?.focus({ preventScroll: true });
  }
  $("#overview-panel").hidden = page !== "overview";
  $("#subpage").hidden = page === "overview";
  if (page === "overview") {
    renderDashboard(metrics);
  } else {
    renderPage(metrics);
    if (page === "outreach") updateEventPreview();
    if (subpageInput) document.getElementById(subpageInput)?.focus({ preventScroll: true });
    if (subpageFocus) {
      const replacement = [...document.querySelectorAll("#subpage button[data-action]")].find((button) =>
        Object.entries(subpageFocus).every(([key, value]) => button.dataset[key] === value)
      );
      replacement?.focus({ preventScroll: true });
    }
  }
}

function renderDashboard(metrics) {
  const previous = city.previousMonth;
  const stat = (label, value, unit, image, tone, description, negative = false) =>
    `<article class="stat"><span class="stat-label">${label}</span><span class="stat-icon ${tone}">${icon(image)}</span><strong class="stat-value">${value}<small>${unit}</small></strong><span class="stat-detail ${negative ? "negative" : ""}">${description}</span></article>`;
  $("#stats").innerHTML =
    stat("人口", format(city.population), "人", "people", "", previous ? "前月比 " + signed(city.population - previous.population) + " 人" : "住宅容量 " + format(metrics.capacity) + " 人", previous && city.population < previous.population) +
    stat("市の資金", format(city.funds), "万円", "wallet", "gold", "次月収支見込 " + signed(metrics.balance) + " 万円", metrics.balance < 0) +
    stat("市民満足度", format(city.approval), "%", "smile", "blue", previous ? "前月比 " + signed(city.approval - previous.approval) + " pt" : "道路・雇用・公共サービスで変動", previous && city.approval < previous.approval) +
    stat("進行中の工事", metrics.activeProjects, "件", "hammer", "rose", "完了した公共事業 " + city.projects.filter((project) => project.status === "complete").length + " 件");

  const pending = city.projects.filter((project) => reviewableStatuses.includes(project.status))
    .sort((first, second) => ["decision", "estimate", "review"].indexOf(first.status) - ["decision", "estimate", "review"].indexOf(second.status));
  $("#agenda").innerHTML = heading("市役所の案件", "clipboard", "見積もり・審査・決裁", `<span class="count-pill">${pending.length} 件</span>`) +
    `<div class="card-body">${pending.length ? pending.slice(0, 3).map((project) =>
      `<button type="button" class="agenda-entry" data-action="project" data-id="${project.id}"><span><b>${PROJECTS[project.type].label}</b><small>${DEPARTMENTS[PROJECTS[project.type].department].label}</small></span>${badge(project.status)}</button>`
    ).join("") : '<p class="empty">審査・決裁を待つ案件はありません。</p>'}</div>
    <div class="card-footer"><button type="button" data-section="contracts">契約台帳へ ${icon("chevron-right")}</button></div>`;
  $("#demand").innerHTML = heading("開発需要", "chart", "用途地域を決める目安") +
    `<div class="card-body demand-content">${["residential", "commercial", "industrial"].map((type) => {
      const value = metrics.demand[type];
      return `<div class="demand-row ${type}"><div class="row"><span class="demand-label"><i></i>${ZONES[type].label}</span><span>${value}%</span></div><div class="progress" role="meter" aria-label="${ZONES[type].label}の需要" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:${value}%"></div></div></div>`;
    }).join("")}</div>`;
  $("#activity").innerHTML = heading("市政の動き", "history") +
    `<div class="card-body">${activity(3)}</div><div class="card-footer"><button type="button" data-section="reports">市政記録へ ${icon("chevron-right")}</button></div>`;
  const resourceCount = city.tiles.filter((tile) => tile.resource).length;
  const regionalIndustry = $("#regional-industry");
  regionalIndustry.hidden = resourceCount === 0;
  if (resourceCount) {
    regionalIndustry.innerHTML = heading("地域産業", "factory", SCENARIOS[city.scenario].specialty) +
      `<div class="card-body">${detail("稼働施設", metrics.resourceSites + " / " + resourceCount + " 件")}${detail("月間収入", money(metrics.resourceIncome))}</div>
      <div class="card-footer"><button type="button" data-action="resource-layer">資源を地図で見る ${icon("chevron-right")}</button></div>`;
  }
  renderMap();
}

function activity(limit) {
  if (!city.logs.length) return '<p class="empty">市政の出来事がここに記録されます。</p>';
  return `<ul class="activity-list">${city.logs.slice(0, limit).map((log) =>
    `<li><i class="${escape(log.kind)}"></i><div><p>${escape(log.text)}</p><time>${dateLabel(log.month)}</time></div></li>`
  ).join("")}</ul>`;
}

function renderMap() {
  const size = citySize(city);
  $("#map-size-label").innerHTML = `<span class="map-dimensions">${size} × ${size} · </span>${format(size * size)}マス`;
  $("#tile-navigation").hidden = !selected;
  if (selected) {
    $("#selected-label").textContent = "区画 " + (selected.x + 1) + "–" + (selected.y + 1);
    for (const button of document.querySelectorAll(".tile-nudges button")) {
      const x = selected.x + Number(button.dataset.dx);
      const y = selected.y + Number(button.dataset.dy);
      button.disabled = !tileAt(city, x, y);
    }
  }
  $("#tile-detail").classList.toggle("has-pending", Boolean(pendingTile));
  $("#tile-detail").classList.toggle("has-selection", Boolean(selected));
  const resources = [...new Set(city.tiles.flatMap((tile) => tile.resource ? [tile.resource] : []))];
  $("#resources-option").disabled = resources.length === 0;
  $("#map-legend-zones").hidden = overlay === "services" || overlay === "resources";
  $("#map-legend-services").hidden = overlay !== "services";
  $("#map-legend-resources").hidden = overlay !== "resources";
  $("#map-legend-resources").innerHTML = resources.map((key) =>
    `<span><i style="background:${RESOURCES[key].color}"></i>${RESOURCES[key].label}</span>`
  ).join("");
  const keys = Object.keys(zoneIcons);
  if (resources.length) keys.splice(-1, 0, "resource");
  if (activeTool in PROJECTS) keys.push(activeTool);
  const focusedTool = document.activeElement?.dataset.action === "tool" ? document.activeElement.dataset.tool : null;
  $("#map-tools").innerHTML = keys.map((type) => {
    const item = ZONES[type] ?? PROJECTS[type];
    const name = zoneLabels[type] ?? (type === "resource" ? "資源" : item.label);
    const title = item ? item.label + (type !== "resource" && typeof item.cost === "number" ? " " + money(item.cost) : "") : "区画の情報を調べる";
    return `<button type="button" class="tool" data-action="tool" data-tool="${type}" aria-pressed="${activeTool === type}" title="${escape(title)}">${icon(zoneIcons[type] ?? (type === "resource" ? "factory" : "hammer"))}<span>${name}</span></button>`;
  }).join("");
  if (focusedTool) {
    $("#map-tools").querySelector(`[data-tool="${focusedTool}"]`)?.focus({ preventScroll: true });
  }

  if (pendingTile) {
    const { x, y, type } = pendingTile;
    const definition = ZONES[type] ?? PROJECTS[type];
    const issue = tileIssue(city, x, y, type);
    const cost = type in PROJECTS ? "参考事業費 " + money(definition.cost) : money(buildCost(city, x, y, type));
    const label = type in PROJECTS ? "起案する" : type === "bulldoze" ? "撤去する" : "整備する";
    $("#tile-detail").innerHTML = `<div class="tile-summary"><strong>${definition.label}</strong>区画 ${x + 1}–${y + 1} · ${cost}
      <span>${issue ?? (type in PROJECTS ? "契約・決裁へ進みます。" : "この区画で実行しますか？")}</span></div>
      <div class="tile-confirm">${action("取消", "cancel-tile")}${action(label, "commit-tile", issue ? "disabled" : "", "primary")}</div>`;
  } else if (activeTool in PROJECTS) {
    $("#tile-detail").innerHTML = `<span><strong>${PROJECTS[activeTool].label}</strong> 道路に接する空き地を選択</span>${action("用地選定を終了", "tool", 'data-tool="inspect"')}`;
  } else if (selected) {
    const tile = tileAt(city, selected.x, selected.y);
    const resource = getResourceInfo(city, selected.x, selected.y);
    const name = tile.type === "road" && tile.terrain === "water" ? "橋" : ZONES[tile.type]?.label ?? PROJECTS[tile.type]?.label ??
      { grass: "空き地", water: "水域", cityhall: "市役所" }[tile.type];
    const project = city.projects.find((item) => item.x === selected.x && item.y === selected.y && !["complete", "cancelled"].includes(item.status));
    const level = ["residential", "commercial", "industrial"].includes(tile.type) && tile.level > 0 ? "・開発 Lv." + tile.level : "";
    if (resource && ["inspect", "resource"].includes(activeTool)) {
      const status = resource.built ? (resource.connected ? "稼働中" : "道路未接続") : "未整備";
      const operation = DEPARTMENTS[resource.department].label;
      const income = resource.built && !resource.connected ? "市役所につながる道路に接すると稼働します。" :
        (resource.built ? "月間収入 " : "月間収入見込 ") + money(resource.income) + "・雇用 " + format(resource.jobs) + " 人";
      const issue = resource.built ? null : tileIssue(city, selected.x, selected.y, "resource");
      $("#tile-detail").innerHTML = `<div class="resource-detail"><span><strong>${resource.built ? resource.facility : resource.label}</strong>${status} · 区画 ${selected.x + 1}–${selected.y + 1}</span>
        <span>${operation} · ${income}</span>${!resource.built ? `<span>${issue ?? resource.description}</span>` : ""}</div>
        ${!resource.built ? action(resource.facility + "を整備 · " + money(resource.cost), "develop-resource", issue ? "disabled" : "", "primary") : ""}`;
    } else {
      const selectedTool = activeTool in ZONES && activeTool !== "resource" ? " ／ 選択中 " + ZONES[activeTool].label + " " + money(buildCost(city, selected.x, selected.y, activeTool)) : "";
      $("#tile-detail").innerHTML = `<span><strong>${name}</strong>区画 ${selected.x + 1}–${selected.y + 1}${level}${selectedTool}</span>${project ? action("案件を開く", "project", `data-id="${project.id}"`) : ""}`;
    }
  } else {
    const tool = ZONES[activeTool];
    $("#tile-detail").innerHTML = tool
      ? `<span><strong>${tool.label}${activeTool === "resource" ? "" : " · " + money(tool.cost)}</strong>${tool.description}</span>`
      : `<span><strong class="tile-marker">${icon("pin")}</strong>道路や施設の区画を選ぶと、座標と詳細を確認できます。</span>`;
  }
  map.render(city, { tool: activeTool, selected, overlay });
}

function useTile(x, y, { input, needsZoom } = {}) {
  const touch = input === "touch" || input === "pen";
  selectTile(x, y, { stage: touch, reveal: touch });
  if (touch && needsZoom) map.focusTile(x, y, { zoom: true });
}

function selectTile(x, y, { stage = false, reveal = false } = {}) {
  if (page !== "overview" || !tileAt(city, x, y)) return;
  clearTimeout(toastTimer);
  $("#toast").textContent = "";
  selected = { x, y };
  const canBuild = activeTool in PROJECTS || (activeTool in ZONES && activeTool !== "resource");
  pendingTile = canBuild && stage ? { x, y, type: activeTool } : null;
  if (canBuild && !stage) {
    applyTile(x, y, activeTool);
    return;
  }
  renderMap();
  if (reveal) {
    const detail = $("#tile-detail");
    const controls = detail.closest(".map-play-controls");
    if (controls && getComputedStyle(controls).overflowY === "auto") {
      controls.scrollTop = 0;
    } else if (pendingTile) {
      detail.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
}

function applyTile(x, y, type) {
  if (type in PROJECTS) {
    change(createProject(city, type, x, y), null, () => {
      pendingTile = null;
      activeTool = "inspect";
      openModal("project", city.projects.at(-1).id);
    });
  } else {
    change(buildTile(city, x, y, type), ZONES[type].label + "を反映しました。", () => { pendingTile = null; });
  }
  renderMap();
}

function projectRow(project, showProgress = false) {
  const catalog = PROJECTS[project.type];
  return `<article class="card project-row"><div><h3>${catalog.label}</h3><p class="quiet">${DEPARTMENTS[catalog.department].label} · 区画 ${project.x + 1}–${project.y + 1}${showProgress && project.status === "construction" ? " · 残り " + project.remaining + " か月" : ""}</p></div><div class="row-actions">${badge(project.status)} ${action("詳細", "project", `data-id="${project.id}"`)}</div></article>`;
}

function options(catalog, selectedKey) {
  return Object.entries(catalog).map(([key, item]) =>
    `<option value="${key}" ${key === selectedKey ? "selected" : ""}>${item.label}</option>`).join("");
}

function renderPage(metrics) {
  const [title, , description] = pages[page];
  const content = {
    hall: hallPage, civic: civicPage, economics: economicPolicyPage, contracts: contractsPage,
    outreach: outreachPage, works: worksPage, reports: reportsPage, statistics: statisticsPage
  };
  $("#subpage").innerHTML = `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div></div>` + content[page](metrics);
  if (page === "statistics") drawStatisticsTrend();
}

function statisticsPage(metrics) {
  return renderStatistics(city, metrics, { view: statisticsView, field: statisticField, range: statisticRange }) +
    `<div class="row-actions section-heading">${action("経済政策を調整", "navigate", 'data-page="economics"')}${action("暮らしの施策を調整", "navigate", 'data-page="civic"')}</div>`;
}

function drawStatisticsTrend() {
  drawTrend($(".trend-canvas"), city.economy.history.slice(-statisticRange), statisticField);
}

function hallPage(metrics) {
  const sections = new Map();
  for (const [key, item] of Object.entries(DEPARTMENTS)) {
    if (!sections.has(item.group)) sections.set(item.group, []);
    sections.get(item.group).push([key, item]);
  }
  return `<section class="card sub-card"><h2>税務・財政</h2><p>税率を上げると市税収入が増え、市民満足度と転入に影響します。</p>
    <form id="tax-form"><div class="form-grid"><label class="field">市税率（%）<input name="rate" type="number" min="4" max="16" step="1" value="${city.tax}" required></label><div>${detail("翌月の収入見込", money(metrics.income))}${detail("翌月の支出見込", money(metrics.expenses))}</div></div><button class="button primary" type="submit">税率を反映</button></form></section>
    <div class="row-actions section-heading">${action("経済政策と予算", "navigate", 'data-page="economics"')}${action("財政の月次データ", "statistics-view", 'data-view="finance"')}</div>
    <h2 class="section-heading">部局と職員配置</h2>
    <p class="quiet staff-summary">月間の審査枠 ${metrics.reviewCapacity} 件・工事監督枠 ${metrics.constructionCapacity} 件・人件費 ${money(metrics.payroll)}</p>
    ${[...sections].map(([label, departments]) => `<h3 class="department-heading">${label}</h3>
      <div class="sub-grid three">${departments.map(([key, item]) => {
        const staff = city.departments[key];
        return `<section class="card sub-card department-card"><h2>${item.label}</h2><p>${item.description}</p>
          <p class="department-effect">${getDepartmentMetrics(city, key, metrics)}</p>
          <div class="staff-controls">${action(icon("minus"), "staff", `data-dept="${key}" data-delta="-1" aria-label="${item.label}の職員を1人減らす" ${staff <= 1 ? "disabled" : ""}`)}<strong>${staff} 人</strong>${action(icon("plus"), "staff", `data-dept="${key}" data-delta="1" aria-label="${item.label}の職員を1人増やす" ${staff >= 12 ? "disabled" : ""}`)}</div></section>`;
      }).join("")}</div>`).join("")}`;
}

function economicPolicyPage(metrics) {
  const economy = metrics.economy;
  return `<div class="analysis-summary">
    <div class="card analysis-kpi"><span>経済政策の月額費用</span><strong>${money(economy.policyCosts)}</strong><p>翌月の支出見込に含みます</p></div>
    <div class="card analysis-kpi"><span>翌月収支見込</span><strong>${signed(metrics.balance)} 万円</strong><p>政策を適用すると更新されます</p></div>
    <div class="card analysis-kpi"><span>政策で生まれた雇用枠</span><strong>${format(economy.addedJobs)} 人</strong><p>就業の状況は都市統計で確認できます</p></div>
  </div>
  <div class="budget-grid">${Object.entries(ECONOMIC_POLICIES).map(([key, item]) => {
    const current = city.economy.policies[key];
    const level = item.levels[current];
    return `<section class="card sub-card policy-card"><h2>${item.label}</h2><p>${item.description}</p>
      <p class="department-effect">実施中 ${level.label} · 月額 ${money(level.cost)}</p>
      <form class="policy-controls" data-economic-policy="${key}"><label class="field">実施水準<select name="level">${item.levels.map((choice, index) =>
        `<option value="${index}" ${index === current ? "selected" : ""}>${choice.label} · ${money(choice.cost)} / 月</option>`
      ).join("")}</select></label><button type="submit" class="button primary">適用</button><p class="quiet policy-preview">${level.description}</p>
      <p class="quiet budget-impact" aria-live="polite"></p></form></section>`;
  }).join("")}</div>
  <div class="row-actions section-heading">${action("経済・雇用の統計を開く", "statistics-view", 'data-view="economy"')}</div>`;
}

function showEconomicImpact(form, level) {
  const key = form.dataset.economicPolicy;
  const current = getMetrics(city);
  const economy = { ...city.economy, policies: { ...city.economy.policies, [key]: level } };
  const projected = getMetrics({ ...city, economy });
  form.querySelector(".budget-impact").textContent =
    "変更後の試算 · 翌月収支 " + signed(projected.balance) + " 万円（" + signed(projected.balance - current.balance) +
    " 万円） · GDP月額 " + signed(projected.economy.monthlyGDP - current.economy.monthlyGDP) +
    " 万円 · 雇用枠 " + signed(projected.economy.localJobs - current.economy.localJobs) + " 人";
}

const civicTabs = { safety: "防犯", families: "子育て", health: "医療", business: "企業協定" };
const companyStatus = { available: "協議前", review: "協議中", active: "協定締結済み", withdrawn: "協議取下げ", terminated: "終了" };

function civicSummary(entries) {
  return `<div class="civic-metrics">${entries.map(([label, value]) =>
    `<div class="civic-stat"><span>${label}</span><strong>${value}</strong></div>`
  ).join("")}</div>`;
}

function civicPage({ civic }) {
  const last = city.civic.last;
  const count = (key) => last?.[key] == null ? "集計前" : format(last[key]) + (key === "incidents" ? " 件" : " 人");
  const summaries = {
    safety: [["防犯・安心度", civic.safetyScore + " / 100"], ["通報見込（年・千人あたり）", civic.crimeRate + " 件"], ["直近月の通報", count("incidents")]],
    families: [["保育枠 / 利用希望", civic.childcareCapacity + " / " + civic.childcareDemand + " 人"], ["普通出生率（年・千人あたり）", civic.birthRate + "‰"], ["直近月の出生", count("births")], ["家庭への支援", civic.familySupport + " / 100"]],
    health: [["月間診療枠 / 需要", civic.medicalCapacity + " / " + civic.medicalDemand + " 件"], ["医療の充足率", civic.medicalCoverage + "%"], ["直近月の死亡", count("deaths")]],
    business: [["協定による雇用", format(civic.companyJobs) + " 人"], ["月間協定収入", money(civic.companyRevenue)], ["月間協定支出", money(civic.companyCosts)],
      ["協定による来訪者推計", format(civic.companyVisitors) + " 人 / 月"], ["協定による環境負荷（対策前）", format(civic.companyPollution) + " pt"]]
  };
  const tabs = `<div class="civic-tabs" role="group" aria-label="市政分野">${Object.entries(civicTabs).map(([key, label]) =>
    action(label, "civic-tab", `data-tab="${key}" aria-pressed="${key === civicTab}"`, key === civicTab ? "primary" : "secondary")
  ).join("")}</div>`;
  const summary = `<section class="card sub-card civic-summary"><h2>${civicTabs[civicTab]}の状況</h2>${civicSummary(summaries[civicTab])}
    ${civicTab === "business" ? '<p>企業の提案を比較して協議に入り、翌月以降に市が承認します。</p>' : '<p>配置した職員や供用中の施設に、施策レベルに応じた効果と月額費用が加わります。</p>'}</section>`;
  if (civicTab === "business") {
    return tabs + summary + `<h2 class="section-heading">企業・団体の提案</h2><div class="policy-grid">${Object.entries(COMPANIES).map(([id, company]) => {
      const record = city.civic.companies[id];
      return `<section class="card sub-card company-card"><div class="sub-card-head"><div><h2>${company.label}</h2><p>${company.sector}</p></div>${badge(record.status, companyStatus)}</div>
        <p>${company.description}</p><p class="department-effect">信頼度 ${record.trust} / 100</p>${action("提案と協議履歴を開く", "company", `data-id="${id}"`)}</section>`;
    }).join("")}</div>`;
  }
  return tabs + summary + `<h2 class="section-heading">実施する施策</h2><div class="policy-grid">${Object.entries(POLICIES).filter(([, policy]) => policy.category === civicTab).map(([id, policy]) => {
    const current = city.civic.policies[id];
    const level = policy.levels[current];
    return `<section class="card sub-card policy-card"><h2>${policy.label}</h2><p>${policy.description}</p>
      <p class="department-effect">実施中 ${level.label} · 月額 ${money(level.cost)}</p>
      <form class="policy-controls" data-policy="${id}"><label class="field">実施水準<select name="level">${policy.levels.map((choice, index) =>
        `<option value="${index}" ${index === current ? "selected" : ""}>${choice.label} · ${money(choice.cost)} / 月</option>`).join("")}</select></label>
        <button type="submit" class="button primary">適用</button><p class="quiet policy-preview">${level.description}</p></form></section>`;
  }).join("")}</div>`;
}

function contractsPage() {
  const order = ["decision", "estimate", "review", "construction", "complete", "cancelled"];
  const ordered = city.projects.filter((project) => contractFilter === "all" || contractFilter === project.status)
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return `<section class="card sub-card"><h2>契約手続き</h2><p>見積もり・交渉 → 部局審査 → 市長決裁 → 工事 → 供用開始</p></section>
    <h2 class="section-heading">契約台帳</h2>${filterSelect("contract-filter", "進捗", projectStatus, contractFilter)}
    <div class="stack">${ordered.map((project) => projectRow(project, true)).join("") || '<p class="empty">条件に合う契約案件がありません。</p>'}</div>`;
}

function filterSelect(id, label, entries, selected) {
  const choices = Object.fromEntries(Object.entries({ all: "すべて", ...entries }).map(([key, name]) => [key, { label: name }]));
  return `<div class="analysis-toolbar list-filter"><label class="field">${label}<select id="${id}">${options(choices, selected)}</select></label></div>`;
}

function outreachPage(metrics) {
  const categories = new Map();
  for (const [id, item] of Object.entries(getEventTypes(city))) {
    if (!categories.has(item.category)) categories.set(item.category, {});
    categories.get(item.category)[id] = item;
  }
  return `<div class="sub-grid"><section class="card sub-card"><h2>広報・催しを企画</h2><p>告知媒体と規模に応じて、予算と集客効果が変わります。1か月の運営枠は ${metrics.eventCapacity} 件です。</p>
    <form id="event-form"><div class="form-grid">
      <label class="field">企画<select name="type">${[...categories].map(([label, entries]) =>
        `<optgroup label="${label}">${options(entries, eventDraft?.type)}</optgroup>`).join("")}</select></label>
      <label class="field">告知媒体<select name="channel">${options(CHANNELS, eventDraft?.channel)}</select></label>
      <label class="field">開催時期<select name="offset"></select></label>
      <label class="field">規模<select name="scale"><option value="1">小規模</option><option value="2" ${eventDraft?.scale === "2" ? "selected" : ""}>中規模</option><option value="3" ${eventDraft?.scale === "3" ? "selected" : ""}>大規模</option></select></label>
    </div><p class="quiet" id="event-preview"></p><button class="button primary" type="submit">開催を予約</button></form></section>
    <section class="card sub-card"><h2>告知媒体</h2>${Object.values(CHANNELS).map((item) => detail(item.label, money(item.cost)) + `<p>${item.description}</p>`).join("")}</section></div>
    <h2 class="section-heading">開催カレンダー</h2>${filterSelect("event-filter", "開催状況", eventStatus, eventFilter)}
    <div class="stack">${city.events.filter((event) => eventFilter === "all" || event.status === eventFilter).sort((a, b) => a.month - b.month).map((event) =>
      `<article class="card project-row"><div><h3>${EVENTS[event.type].label}</h3><p class="quiet">${dateLabel(event.month)} · ${CHANNELS[event.channel].label} · ${money(event.cost)}${event.attendance == null ? "" : " · 参加 " + format(event.attendance) + " 人"}</p>
      ${event.result ? `<p class="quiet">開催収入 ${money(event.result.receipts)} · 満足度 ${signed(event.result.approval)} pt · 住宅需要 ${signed(event.result.residential)} ／ 商業需要 ${signed(event.result.commercial)}${event.result.industrial ? " ／ 産業需要 " + signed(event.result.industrial) : ""}</p>` : ""}</div><div class="row-actions">${badge(event.status, eventStatus)}${event.status === "scheduled" ? action("中止", "event-cancel", `data-id="${event.id}"`) : ""}</div></article>`
    ).join("") || '<p class="empty">条件に合う催しはありません。</p>'}</div>`;
}

function updateEventPreview() {
  const form = $("#event-form");
  if (!form) return;
  const values = new FormData(form);
  const type = values.get("type");
  const item = EVENTS[type];
  const channel = CHANNELS[values.get("channel")];
  const offset = Number(eventDraft?.offset);
  const next = Array.from({ length: 12 }, (_, i) => i + 1)
    .filter((month) => !eventIssue(city, type, month));
  form.elements.offset.innerHTML = next.length ? next.map((month) =>
    `<option value="${month}" ${offset === month ? "selected" : ""}>${dateLabel(city.month + month)}</option>`
  ).join("") : '<option value="">空きなし</option>';
  form.elements.offset.disabled = !next.length;
  form.querySelector('[type="submit"]').disabled = !next.length;
  const season = item.months ? "開催期 " + item.months.map((month) => month + "月").join("・") + " · " : "";
  const availability = next.length ? "" : "今後12か月に予約可能な日程がありません。";
  $("#event-preview").textContent = season + "運営枠 " + (item.slots ?? 1) + " 件 · 費用 " +
    money(eventCost(type, values.get("channel"), Number(values.get("scale")))) + "。 " + item.description + " " + channel.description + " " + availability;
}

function worksPage() {
  const categories = Object.fromEntries(Object.values(PROJECTS).map(({ category }) => [category, category]));
  return `${filterSelect("project-category", "施設の分野", categories, projectCategory)}
    <div class="sub-grid">${Object.entries(PROJECTS).filter(([, item]) => projectCategory === "all" || projectCategory === item.category).map(([key, item]) =>
    `<section class="card sub-card"><h2>${item.label}</h2><p>${item.description}</p>${detail("担当課", DEPARTMENTS[item.department].label)}
      ${detail("参考事業費", money(item.cost))}${detail("標準工期", item.months + " か月")}${detail("標準維持費 / 月", money(item.upkeep))}
      ${item.placement ? `<p class="quiet">${item.placement}</p>` : ""}${action("地図で用地を選ぶ " + icon("arrow-right"), "site", `data-tool="${key}"`)}</section>`
  ).join("")}</div>
    <h2 class="section-heading">事業の進捗</h2><div class="stack">${city.projects.map((project) => projectRow(project, true)).join("") || '<p class="empty">計画中の公共事業はありません。</p>'}</div>`;
}

function reportsPage(metrics) {
  const completedWorks = city.projects.filter((project) => project.status === "complete").length;
  const goals = [
    ["人口 2,000 人", city.population >= 2000, format(city.population) + " / 2,000"],
    ["市民満足度 80%", city.approval >= 80, city.approval + " / 80"],
    ["公共事業 2 件完了", completedWorks >= 2, completedWorks + " / 2"]
  ];
  const completed = goals.every((goal) => goal[1]);
  const counts = city.civic.last;
  return `<div class="sub-grid">
    <section class="card sub-card"><h2>財政の見通し</h2><p>${dateLabel(city.month)}時点</p>
    ${detail("市の資金", money(city.funds))}${detail("翌月収入見込", money(metrics.income))}${detail("翌月支出見込", money(metrics.expenses))}${detail("翌月収支見込", signed(metrics.balance) + " 万円")}
    ${metrics.resourceSites ? detail("収入に含まれる地域産業収入", money(metrics.resourceIncome)) : ""}
    ${detail("暮らしの施策費用 / 月", money(metrics.civic.policyCosts))}
    ${detail("経済政策の費用 / 月", money(metrics.economy.policyCosts))}
    ${detail("協定の月額収支", signed(metrics.civic.companyRevenue - metrics.civic.companyCosts) + " 万円")}
    ${city.previousMonth ? detail("直近の月次処理による資金増減", signed(city.lastBalance) + " 万円") : ""}</section>
    <section class="card sub-card"><h2>市政の目標</h2><p>${completed ? "すべての目標を達成しました。引き続き市を発展させられます。" : "人口・満足度・公共事業の目標を達成しましょう。"}</p>${goals.map(([label, done, value]) => detail(label, (done ? "達成 · " : "") + value)).join("")}${detail("市内の雇用枠", format(metrics.jobs) + " 人")}${detail("公共サービス", metrics.service + "%")}${detail("災害への備え", metrics.preparedness + "%")}</section>
    </div><section class="card sub-card" style="margin-top: 14px"><h2>人口動態と通報</h2>
      ${counts ? civicSummary([["出生", format(counts.births) + " 人"], ["死亡", format(counts.deaths) + " 人"], ["自然増減", signed(counts.naturalChange) + " 人"], ["通報", format(counts.incidents) + " 件"]]) : '<p>月を進めると集計されます。</p>'}
      <div class="row-actions section-heading">${action("暮らし・企業の施策へ", "navigate", 'data-page="civic"')}${action("人口動態を詳しく見る", "statistics-view", 'data-view="population"')}</div></section>
    <section class="card sub-card" style="margin-top: 14px"><h2>市政記録</h2>${activity(30)}</section>`;
}

function openModal(type, id = null) {
  setMenu(false);
  modal = { type, id };
  renderDialog();
  if (!dialog.open) dialog.showModal();
}

const previewColors = {
  water: "#78aeb0", road: "#657571", cityhall: "#fff0c4", residential: "#81a370",
  commercial: "#668fa7", industrial: "#ba965e", park: "#8da166", grass: "#acbf98"
};

function drawScenarioPreviews() {
  for (const canvas of dialog.querySelectorAll("[data-preview]")) {
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    const tiles = createScenarioTiles(canvas.dataset.preview, draftMapSize);
    const halfWidth = (canvas.width - 24) / (draftMapSize * 2);
    const halfHeight = (canvas.height - 12) / (draftMapSize * 2);
    tiles.forEach((tile, index) => {
      const x = index % draftMapSize;
      const y = Math.floor(index / draftMapSize);
      const px = canvas.width / 2 + (x - y) * halfWidth;
      const py = 6 + (x + y) * halfHeight;
      const terrainColor = { rock: "#899585", beach: "#d0bd8e", field: "#9bab67", woods: "#899e75" }[tile.landscape];
      ctx.fillStyle = tile.resource ? RESOURCES[tile.resource].color : (tile.type === "grass" && terrainColor) || previewColors[tile.type] || previewColors.grass;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + halfWidth, py + halfHeight);
      ctx.lineTo(px, py + halfHeight * 2);
      ctx.lineTo(px - halfWidth, py + halfHeight);
      ctx.closePath();
      ctx.fill();
      if (tile.resource && halfWidth > 2) {
        ctx.fillStyle = "#fff7d5";
        ctx.fillRect(px - 1, py + 1, 2, 2);
      }
    });
  }
}

function companyDialog(id) {
  const company = COMPANIES[id];
  const record = city.civic.companies[id];
  const attrs = `data-id="${id}"`;
  const requirement = company.requirements;
  const issue = companyIssue(city, id);
  const submitted = company.offers[record.offerIndex];
  const editable = record.status !== "active";
  const readiness = record.status === "review" ? (city.month > record.reviewMonth ? "市長決裁に進めます。" : "翌月以降に市長決裁が可能になります。") : "";
  const offerDetails = (offer) => {
    const effects = [
      offer.medicalSlots ? "月間診療枠 +" + offer.medicalSlots + " 件" : "",
      offer.childcareSlots ? "保育枠 +" + offer.childcareSlots + " 人" : "",
      offer.safetySupport ? "防犯・安心度 +" + offer.safetySupport + " pt" : "",
      offer.visitors ? "来訪者 +" + offer.visitors + " 人 / 月" : "",
      offer.pollution ? "環境負荷 +" + offer.pollution + " pt" : "",
      offer.familySupport ? "家庭への支援 +" + offer.familySupport + " pt" : ""
    ].filter(Boolean);
    return `<span>${offer.description}</span><small>初期費用 ${money(offer.signingCost)} · 雇用 ${offer.jobs} 人</small>
      <small>月額支出 ${money(offer.monthlyCost)} · 月額収入 ${money(offer.monthlyRevenue)}</small>
      ${effects.length ? `<small>${effects.join(" · ")}</small>` : ""}<small>締結時の信頼度 ${offer.trust} / 100</small>`;
  };
  const body = `<div class="sub-card-head"><p class="quiet">${company.sector} · 信頼度 ${record.trust} / 100</p>${badge(record.status, companyStatus)}</div>
    <p class="quiet">${company.description}</p>
    ${detail("協定の条件", "人口 " + format(requirement.population) + " 人・" + DEPARTMENTS[requirement.department].label + " " + requirement.staff + " 人")}
    ${issue ? `<p class="quiet">${escape(issue)}${editable ? "" : "条件を満たせない月は信頼度が下がります。"}</p>` : ""}
    ${editable ? `<form id="company-form" ${attrs}><fieldset><legend>提案を比較</legend><div class="bid-grid">${company.offers.map((offer, index) =>
      `<label class="bid-card"><span><input type="radio" name="offer" value="${index}" ${index === (record.offerIndex ?? 0) ? "checked" : ""} required> <b>${offer.label}</b></span>${offerDetails(offer)}</label>`
    ).join("")}</div></fieldset><button class="button secondary" type="submit" ${issue ? "disabled" : ""}>選んだ案で協議する</button></form>` :
      `<h3 class="section-heading">${submitted.label}</h3><div class="selected-offer quiet">${offerDetails(submitted)}</div>`}
    ${readiness ? `<p class="quiet">${readiness}</p>` : ""}
    <div class="dialog-feedback" role="alert"></div><div class="row-actions">
      ${record.status === "review" ? action("承認して締結", "company-approve", attrs + (issue || city.month <= record.reviewMonth ? " disabled" : ""), "primary") + action("差し戻す", "company-return", attrs) + action("協議を取り下げる", "company-end", attrs, "danger") : ""}
      ${record.status === "active" ? action("協定を終了", "company-end-prompt", attrs, "danger") : ""}</div>
    <h3 class="section-heading">協議履歴</h3>${record.history.length ? `<ol>${record.history.map((entry) => `<li>${dateLabel(entry.month)} · ${escape(entry.text)}</li>`).join("")}</ol>` : '<p class="quiet">協議の記録はありません。</p>'}`;
  return { title: company.label, body };
}

function renderDialog() {
  const item = modal?.type === "project" ? city.projects.find((project) => project.id === modal.id) : null;
  let title = "市政シミュレーションの遊び方";
  let body = `<p class="quiet">市長として、人口・市民満足度・財政のバランスを取りながら市を発展させます。</p>
    <ol><li><b>都市を整備</b>。市役所から道路を延ばし、道路沿いに住宅・商業・産業の区画と公園を配置します。</li>
    <li><b>契約を進める</b>。市役所の案件で複数の見積もりを比較し、価格・工期・品質の条件を交渉します。</li>
    <li><b>翌月へ進める</b>。審査を依頼してから月を進め、市長決裁で承認します。工事中の案件は毎月進捗します。</li>
    <li><b>市政を調整</b>。職員配置や税率を見直し、広報・イベントを設定します。月次レポートで目標と収支を確認できます。</li>
    <li><b>地域の資源を活かす</b>。「マップ切替」で地形と産業を選びます。資源のある区画を道路で市役所につなぎ、専用施設を整備すると収入と雇用が生まれます。</li></ol>
    <p class="quiet">スマホでは地図をドラッグで移動し、二本指で拡大・縮小できます。区画をタップしたあと、地図上の矢印で1マスずつ調整できます。「座標」から区画を直接選ぶこともできます。整備や撤去は場所と費用を確認して実行します。</p>`;
  if (item) {
    title = PROJECTS[item.type].label;
    const department = DEPARTMENTS[PROJECTS[item.type].department].label;
    const editable = reviewableStatuses.includes(item.status);
    const quote = item.quote;
    const idAttribute = `data-id="${item.id}"`;
    const summary = item.status === "review" ? "翌月以降、担当部局の審査枠に応じて決裁待ちになります。" :
      item.status === "decision" ? "決裁で承認すると契約金額が引き落とされ、工事が始まります。" :
      item.status === "construction" ? "工事の残り " + item.remaining + " か月。市役所への道路接続と公共建築課・道路課の監督枠が必要です。" :
      item.status === "complete" ? "供用を開始しました。" : item.status === "cancelled" ? "計画を取り下げました。" : "業者と条件を選び、担当部局に審査を依頼します。";
    body = `<div class="sub-card-head"><p class="quiet">${item.id} · ${department} · 区画 ${item.x + 1}–${item.y + 1}</p>${badge(item.status)}</div>
      <p class="quiet">${summary}</p>
      ${editable ? `<h3 class="section-heading">業者の見積もり</h3><div class="bid-grid">${item.bids.map((bid, index) =>
        `<button type="button" class="bid-card" data-action="bid" ${idAttribute} data-bid="${index}" aria-pressed="${index === item.bidIndex}"><b>${bid.name}</b><span>${money(bid.cost)}</span><small>工期 ${bid.months} か月 · 品質 ${bid.quality}</small></button>`
      ).join("")}</div><form id="term-form" ${idAttribute}><label class="field">交渉する条件<select name="term">${options(TERMS, item.term)}</select></label><p class="quiet" id="term-preview">${TERMS[item.term].description}</p><button class="button secondary" type="submit">条件を提示する</button></form>` : ""}
      <h3 class="section-heading">契約条件</h3>${detail("業者", quote.name)}${detail("契約額", money(quote.cost))}${detail("工期と品質", quote.months + " か月 · " + quote.quality + " / 100")}
      ${quote.warrantyMonths ? detail("維持保証", quote.warrantyMonths + " か月 · 維持費の25%を軽減") : ""}
      <div class="dialog-feedback" role="alert"></div>
      <div class="row-actions">${item.status === "estimate" ? action("部局に審査を依頼", "review", idAttribute, "primary") : ""}${item.status === "decision" ?
        action("承認して契約", "approve", idAttribute, "primary") + action("差し戻す", "return", idAttribute) : ""}${editable ?
        action("計画を取り下げ", "cancel-project-prompt", idAttribute, "danger") : ""}</div>
      <h3 class="section-heading">起案・交渉記録</h3><ol>${item.history.map((entry) => `<li>${escape(typeof entry === "string" ? entry : dateLabel(entry.month) + " · " + entry.text)}</li>`).join("")}</ol>`;
  } else if (modal?.type === "company") {
    ({ title, body } = companyDialog(modal.id));
  } else if (modal?.type === "company-end") {
    title = "企業協定を終了しますか？";
    body = `<p class="quiet">協定による雇用と月額収支、地域サービスへの効果が終了します。</p>
      <div class="dialog-feedback" role="alert"></div><div class="row-actions">${action("協定を終了する", "company-end", `data-id="${modal.id}"`, "danger")}${action("戻る", "company", `data-id="${modal.id}"`)}</div>`;
  } else if (modal?.type === "coordinates") {
    const size = citySize(city);
    title = "座標から区画を選ぶ";
    body = `<form id="coordinate-form"><p class="quiet">列と行を1から${size}の範囲で入力します。</p>
      <div class="form-grid">
        <label class="field">列（X）<input name="column" type="number" inputmode="numeric" min="1" max="${size}" step="1" required value="${selected ? selected.x + 1 : ""}"></label>
        <label class="field">行（Y）<input name="row" type="number" inputmode="numeric" min="1" max="${size}" step="1" required value="${selected ? selected.y + 1 : ""}"></label>
      </div><div class="dialog-feedback" role="alert"></div><button type="submit" class="button primary">区画を表示</button></form>`;
  } else if (modal?.type === "scenarios") {
    title = "マップを選ぶ";
    body = `<p class="quiet scenario-intro">街の広さと地形を選びます。進行は地形と広さの組み合わせごとに保存されます。</p>
      <div class="map-sizes" role="group" aria-label="街の広さ">${MAP_SIZES.map((size) =>
        `<button class="map-size-option" type="button" data-action="map-size" data-size="${size}" aria-pressed="${size === draftMapSize}"><strong>${size} × ${size}</strong><span>${format(size * size)}マス</span></button>`
      ).join("")}</div>
      <div class="scenario-grid">${Object.entries(SCENARIOS).map(([id, scenario]) => {
        const slot = mapSlot(id, draftMapSize);
        const saved = game.slots[slot];
        const current = slot === game.active;
        return `<button class="scenario-card" type="button" data-action="switch-scenario" data-id="${slot}" ${current ? 'aria-current="true"' : ""}>
          <span class="scenario-art scenario-${id}"><canvas data-preview="${id}" width="172" height="84" aria-hidden="true"></canvas></span>
          <span class="scenario-copy"><span class="scenario-tag">${scenario.tag}</span><strong>${scenario.label}</strong><span class="scenario-description">${scenario.description}</span>
          <span class="scenario-progress">${current ? "プレイ中" : saved ? "再開 · " + dateLabel(saved.month) : "新しく始める"} ${icon("chevron-right")}</span></span>
        </button>`;
      }).join("")}</div>`;
  } else if (modal?.type === "cancel-project" || modal?.type === "cancel-event") {
    const projectCancellation = modal.type === "cancel-project";
    title = projectCancellation ? "計画を取り下げますか？" : "イベントを中止しますか？";
    body = `<p class="quiet">${projectCancellation ? "予定地の確保を解除します。" : "予約費用の60%が市の資金に戻ります。"}</p>
      <div class="dialog-feedback" role="alert"></div><div class="row-actions">${action(projectCancellation ? "取り下げる" : "中止する", modal.type, `data-id="${modal.id}"`, "danger")}${action("戻る", projectCancellation ? "project" : "close", `data-id="${modal.id}"`)}</div>`;
  }
  const currentAction = dialog.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
  dialog.classList.toggle("scenario-dialog", modal?.type === "scenarios");
  dialog.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${title}</h2>${action(icon("x"), "close", 'aria-label="閉じる"')}</div><div class="dialog-body">${body}</div>`;
  if (modal?.type === "scenarios") drawScenarioPreviews();
  if (currentAction?.action) {
    [...dialog.querySelectorAll("button[data-action]")].find((button) =>
      Object.entries(currentAction).every(([key, value]) => button.dataset[key] === value)
    )?.focus({ preventScroll: true });
  }
}

const actions = {
  advance() {
    const previous = { population: city.population, approval: city.approval };
    const error = advanceMonth(city);
    if (!error) city.previousMonth = previous;
    change(error, dateLabel(city.month) + "になりました。月次決算 " + signed(city.lastBalance) + " 万円");
  },
  help: () => openModal("help"),
  menu: () => {
    const open = $("#nav-toggle")?.getAttribute("aria-expanded") !== "true";
    setMenu(open, !open);
  },
  navigate: ({ page: next }) => navigate(next),
  "statistics-view": ({ view }) => {
    if (view !== statisticsView) {
      statisticsView = view;
      statisticField = Object.keys(STATISTIC_VIEWS[view].fields)[0];
    }
    navigate("statistics");
  },
  scenarios: () => { draftMapSize = citySize(city); openModal("scenarios"); },
  "map-size": ({ size }) => {
    draftMapSize = Number(size);
    renderDialog();
  },
  "switch-scenario": ({ id }) => switchScenario(id),
  close: () => dialog.close(),
  "zoom-in": () => map.zoom(1),
  "zoom-out": () => map.zoom(-1),
  "zoom-reset": () => map.resetView(),
  "map-fit": () => map.fitView(),
  coordinates: () => openModal("coordinates"),
  "zoom-tile": () => {
    if (selected) map.focusTile(selected.x, selected.y, { zoom: true });
  },
  nudge: ({ dx, dy }) => {
    if (!selected) return;
    const x = selected.x + Number(dx);
    const y = selected.y + Number(dy);
    if (!tileAt(city, x, y)) return;
    selectTile(x, y, { stage: true });
    map.focusTile(x, y);
  },
  "clear-selection": () => {
    selected = null;
    pendingTile = null;
    renderMap();
  },
  tool: ({ tool }) => {
    activeTool = tool;
    pendingTile = null;
    if (tool === "resource") {
      overlay = "resources";
      $("#map-overlay").value = overlay;
    }
    renderMap();
  },
  "cancel-tile": () => { pendingTile = null; renderMap(); },
  "commit-tile": () => {
    if (pendingTile) applyTile(pendingTile.x, pendingTile.y, pendingTile.type);
  },
  "resource-layer": () => {
    activeTool = "inspect";
    pendingTile = null;
    overlay = "resources";
    $("#map-overlay").value = overlay;
    renderMap();
    $("#city-map").scrollIntoView({ block: "nearest" });
    $("#city-map").focus({ preventScroll: true });
  },
  "develop-resource": () => {
    if (!selected) return;
    const { x, y } = selected;
    const resource = getResourceInfo(city, x, y);
    if (!resource) return;
    change(buildTile(city, x, y, "resource"), resource.facility + "を整備しました。");
  },
  site: ({ tool }) => {
    activeTool = tool;
    selected = null;
    pendingTile = null;
    navigate("overview");
    $("#city-map").scrollIntoView({ block: "nearest" });
    $("#city-map").focus({ preventScroll: true });
    notify(PROJECTS[tool].label + "の用地を地図から選択してください。");
  },
  project: ({ id }) => openModal("project", id),
  bid: ({ id, bid }) => change(selectBid(city, id, Number(bid))),
  review: ({ id }) => change(submitReview(city, id)),
  approve: ({ id }) => change(decideProject(city, id, true)),
  return: ({ id }) => change(decideProject(city, id, false)),
  "cancel-project-prompt": ({ id }) => openModal("cancel-project", id),
  "cancel-project": ({ id }) => change(cancelProject(city, id), "計画を取り下げました。", () => openModal("project", id)),
  "event-cancel": ({ id }) => openModal("cancel-event", id),
  "cancel-event": ({ id }) => change(cancelEvent(city, id), "イベントを中止しました。", () => dialog.close()),
  "civic-tab": ({ tab }) => {
    civicTab = tab;
    render();
    window.scrollTo(0, 0);
  },
  company: ({ id }) => openModal("company", id),
  "company-approve": ({ id }) => change(decideCompany(city, id, true)),
  "company-return": ({ id }) => change(decideCompany(city, id, false)),
  "company-end-prompt": ({ id }) => openModal("company-end", id),
  "company-end": ({ id }) => change(endCompany(city, id), null, () => openModal("company", id)),
  staff: ({ dept, delta }) => change(changeStaff(city, dept, Number(delta)), DEPARTMENTS[dept].label + "の職員配置を更新しました。")
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action], button[data-section]");
  const route = event.target.closest("a[href^='#']");
  if (button?.dataset.section) {
    navigate(button.dataset.section);
  } else if (button) {
    actions[button.dataset.action]?.(button.dataset);
  } else if (route && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    navigate(route.hash.slice(1));
  }
});

document.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const values = new FormData(form);
  if (form.id === "tax-form") {
    change(setTax(city, Number(values.get("rate"))), "市税率を更新しました。");
  } else if (form.id === "term-form") {
    change(negotiate(city, form.dataset.id, values.get("term")));
  } else if (form.id === "coordinate-form") {
    const x = Number(values.get("column")) - 1;
    const y = Number(values.get("row")) - 1;
    if (!tileAt(city, x, y)) {
      $(".dialog-feedback").textContent = "列と行を地図の範囲内で入力してください。";
      return;
    }
    dialog.close();
    selectTile(x, y, { stage: true, reveal: true });
    map.focusTile(x, y, { zoom: true });
  } else if (form.id === "company-form") {
    change(negotiateCompany(city, form.dataset.id, Number(values.get("offer"))));
  } else if (form.dataset.policy) {
    change(setPolicy(city, form.dataset.policy, Number(values.get("level"))), "施策を更新しました。");
  } else if (form.dataset.economicPolicy) {
    change(setEconomicPolicy(city, form.dataset.economicPolicy, Number(values.get("level"))), "経済政策と月額の予算を更新しました。");
  } else if (form.id === "event-form") {
    const { type, channel, offset, scale } = Object.fromEntries(values);
    change(scheduleEvent(city, { type, channel, offset: Number(offset), scale: Number(scale) }), "開催を予約しました。", () => { eventDraft = null; });
  }
});

document.addEventListener("change", (event) => {
  const { id, value, form } = event.target;
  if (id === "trend-field") {
    statisticField = value;
    render();
  } else if (id === "trend-range") {
    statisticRange = Number(value);
    render();
  } else if (id === "contract-filter") {
    contractFilter = value;
    render();
  } else if (id === "project-category") {
    projectCategory = value;
    render();
  } else if (id === "event-filter") {
    eventFilter = value;
    render();
  } else if (id === "map-overlay") {
    overlay = event.target.value;
    renderMap();
  } else if (event.target.form?.id === "term-form") {
    $("#term-preview").textContent = TERMS[event.target.value].description;
  } else if (event.target.form?.id === "event-form") {
    eventDraft = Object.fromEntries(new FormData(event.target.form));
    if (event.target.name === "type") delete eventDraft.offset;
    updateEventPreview();
  } else if (form?.dataset.policy || form?.dataset.economicPolicy) {
    const policy = form.dataset.policy ? POLICIES[form.dataset.policy] : ECONOMIC_POLICIES[form.dataset.economicPolicy];
    form.querySelector(".policy-preview").textContent = policy.levels[Number(value)].description;
    if (form.dataset.economicPolicy) showEconomicImpact(form, Number(value));
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !dialog.open) setMenu(false, true);
});

window.addEventListener("hashchange", () => {
  const next = location.hash.slice(1);
  if (next !== page) navigate(next);
});
window.addEventListener("resize", () => {
  if (page === "statistics") drawStatisticsTrend();
});

navigate(location.hash.slice(1));
save();
