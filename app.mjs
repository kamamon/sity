import {
  createCity, migrateCity, getMetrics, getDepartmentMetrics, getResourceInfo, tileAt, tileIssue, buildTile, advanceMonth,
  createProject, selectBid, negotiate, submitReview, decideProject, cancelProject, changeStaff,
  setTax, scheduleEvent, cancelEvent, eventCost, buildCost, ZONES, PROJECTS, DEPARTMENTS, EVENTS, CHANNELS, TERMS
} from "./simulation.mjs";
import { createMap } from "./city-map.mjs";
import { SCENARIOS, RESOURCES, SIZE, createScenarioTiles } from "./scenarios.mjs";
import { readGame, writeGame } from "./game-saves.mjs";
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
  contracts: ["契約・決裁", "file", "業者の見積もりを比較し、条件を交渉して起案を決裁します。"],
  outreach: ["広報・イベント", "megaphone", "開催月、規模、告知媒体を決めて、街の催しや広報を計画します。"],
  works: ["公共事業", "hammer", "用地を選んで公共施設を計画し、工事の進捗を確認します。"],
  reports: ["月次レポート", "chart", "財政の見通しと市政の進捗を確認します。"]
};
const groups = [["都市", ["overview"]], ["市政", ["hall", "contracts", "outreach", "works"]], ["記録", ["reports"]]];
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
let city = game.slots[game.active] ? migrateCity(game.slots[game.active]) : createCity(game.active);
let page = "overview";
let activeTool = "inspect";
let selected = null;
let overlay = "normal";
let modal = null;
let toastTimer;
let eventDraft = null;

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

function switchScenario(id) {
  if (!Object.hasOwn(SCENARIOS, id)) return;
  dialog.close();
  if (id === game.active) return;
  save();
  game.active = id;
  city = game.slots[id] ? migrateCity(game.slots[id]) : createCity(id);
  activeTool = "inspect";
  selected = null;
  eventDraft = null;
  overlay = "normal";
  $("#map-overlay").value = overlay;
  map.resetView();
  save();
  navigate("overview");
  window.scrollTo(0, 0);
  notify(SCENARIOS[id].cityName + "の市政を開きました。");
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
  if (next !== page) window.scrollTo(0, 0);
  page = next;
  if (location.hash !== "#" + next) location.hash = next;
  render();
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
  const scenario = SCENARIOS[game.active];
  $("#brand-city").textContent = scenario.cityName;
  $("#city-name").textContent = scenario.cityName;
  $("#city-tag").textContent = scenario.tag;
  $("#city-headline").textContent = scenario.headline;
  document.title = scenario.cityName + " | 市政シミュレーション";
  const focus = document.activeElement;
  const activeNav = focus?.matches("#navigation a") ? focus.hash : null;
  const subpageFocus = focus?.matches("#subpage button[data-action]") ? { ...focus.dataset } : null;
  $("#breadcrumb").textContent = pages[page][0];
  $("#city-date").textContent = dateLabel(city.month);
  $("#navigation").innerHTML = groups.map(([label, items]) =>
    `<div class="nav-group"><h2>${label}</h2>${items.map((key) =>
      `<a class="nav-link" href="#${key}" ${key === page ? 'aria-current="page"' : ""}>${icon(pages[key][1])}<span>${pages[key][0]}</span>${key === "contracts" && metrics.pending ? `<span class="nav-badge">${metrics.pending}</span>` : ""}</a>`
    ).join("")}</div>`).join("");
  if (activeNav) {
    [...document.querySelectorAll("#navigation a")].find((link) => link.hash === activeNav)?.focus({ preventScroll: true });
  }
  $("#overview").hidden = page !== "overview";
  $("#subpage").hidden = page === "overview";
  if (page === "overview") {
    renderDashboard(metrics);
  } else {
    renderPage(metrics);
    if (page === "outreach") updateEventPreview();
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
    regionalIndustry.innerHTML = heading("地域産業", "factory", SCENARIOS[game.active].specialty) +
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

  if (activeTool in PROJECTS) {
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
      : `<span><strong class="tile-marker">${icon("pin")}</strong>地図上の区画を選択するか、上のツールで都市を整備できます。</span>`;
  }
  map.render(city, { tool: activeTool, selected, overlay });
}

function useTile(x, y) {
  if (page !== "overview" || !tileAt(city, x, y)) return;
  selected = { x, y };
  if (activeTool in PROJECTS) {
    const type = activeTool;
    change(createProject(city, type, x, y), null, () => {
      const project = city.projects.at(-1);
      activeTool = "inspect";
      if (project) openModal("project", project.id);
    });
  } else if (activeTool in ZONES && activeTool !== "resource") {
    const error = buildTile(city, x, y, activeTool);
    change(error, ZONES[activeTool].label + "を反映しました。");
    if (!error) return;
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
  const content = { hall: hallPage, contracts: contractsPage, outreach: outreachPage, works: worksPage, reports: reportsPage };
  $("#subpage").innerHTML = `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div></div>` + content[page](metrics);
}

function hallPage(metrics) {
  const sections = new Map();
  for (const [key, item] of Object.entries(DEPARTMENTS)) {
    if (!sections.has(item.group)) sections.set(item.group, []);
    sections.get(item.group).push([key, item]);
  }
  return `<section class="card sub-card"><h2>税務・財政</h2><p>税率を上げると市税収入が増え、市民満足度と転入に影響します。</p>
    <form id="tax-form"><div class="form-grid"><label class="field">市税率（%）<input name="rate" type="number" min="4" max="16" step="1" value="${city.tax}" required></label><div>${detail("翌月の収入見込", money(metrics.income))}${detail("翌月の支出見込", money(metrics.expenses))}</div></div><button class="button primary" type="submit">税率を反映</button></form></section>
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

function contractsPage() {
  const order = ["decision", "estimate", "review", "construction", "complete", "cancelled"];
  const ordered = [...city.projects].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return `<section class="card sub-card"><h2>契約手続き</h2><p>見積もり・交渉 → 部局審査 → 市長決裁 → 工事 → 供用開始</p></section>
    <h2 class="section-heading">契約台帳</h2><div class="stack">${ordered.map((project) => projectRow(project)).join("") || '<p class="empty">公共事業で用地を選ぶと、契約案件が追加されます。</p>'}</div>`;
}

function outreachPage(metrics) {
  return `<div class="sub-grid"><section class="card sub-card"><h2>広報・催しを企画</h2><p>告知媒体と規模に応じて、予算と集客効果が変わります。1か月の運営枠は ${metrics.eventCapacity} 件です。</p>
    <form id="event-form"><div class="form-grid">
      <label class="field">企画<select name="type">${options(EVENTS, eventDraft?.type)}</select></label>
      <label class="field">告知媒体<select name="channel">${options(CHANNELS, eventDraft?.channel)}</select></label>
      <label class="field">開催時期<select name="offset">${Array.from({ length: 12 }, (_, i) =>
        `<option value="${i + 1}" ${Number(eventDraft?.offset) === i + 1 ? "selected" : ""}>${dateLabel(city.month + i + 1)}</option>`).join("")}</select></label>
      <label class="field">規模<select name="scale"><option value="1">小規模</option><option value="2" ${eventDraft?.scale === "2" ? "selected" : ""}>中規模</option><option value="3" ${eventDraft?.scale === "3" ? "selected" : ""}>大規模</option></select></label>
    </div><p class="quiet" id="event-preview"></p><button class="button primary" type="submit">開催を予約</button></form></section>
    <section class="card sub-card"><h2>告知媒体</h2>${Object.values(CHANNELS).map((item) => detail(item.label, money(item.cost)) + `<p>${item.description}</p>`).join("")}</section></div>
    <h2 class="section-heading">開催カレンダー</h2><div class="stack">${[...city.events].sort((a, b) => a.month - b.month).map((event) =>
      `<article class="card project-row"><div><h3>${EVENTS[event.type].label}</h3><p class="quiet">${dateLabel(event.month)} · ${CHANNELS[event.channel].label} · ${money(event.cost)}${event.attendance == null ? "" : " · 参加 " + format(event.attendance) + " 人"}</p></div><div class="row-actions">${badge(event.status, eventStatus)}${event.status === "scheduled" ? action("中止", "event-cancel", `data-id="${event.id}"`) : ""}</div></article>`
    ).join("") || '<p class="empty">開催予定はありません。</p>'}</div>`;
}

function updateEventPreview() {
  const form = $("#event-form");
  if (!form) return;
  const values = new FormData(form);
  const item = EVENTS[values.get("type")];
  const channel = CHANNELS[values.get("channel")];
  $("#event-preview").textContent = "費用 " + money(eventCost(values.get("type"), values.get("channel"), Number(values.get("scale")))) + " · " + item.description + " " + channel.description;
}

function worksPage() {
  return `<div class="sub-grid">${Object.entries(PROJECTS).map(([key, item]) =>
    `<section class="card sub-card"><h2>${item.label}</h2><p>${item.description}</p>${detail("参考事業費", money(item.cost))}${detail("標準工期", item.months + " か月")}${action("地図で用地を選ぶ " + icon("arrow-right"), "site", `data-tool="${key}"`)}</section>`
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
  return `<div class="sub-grid">
    <section class="card sub-card"><h2>財政の見通し</h2><p>${dateLabel(city.month)}時点</p>
    ${detail("市の資金", money(city.funds))}${detail("翌月収入見込", money(metrics.income))}${detail("翌月支出見込", money(metrics.expenses))}${detail("翌月収支見込", signed(metrics.balance) + " 万円")}
    ${metrics.resourceSites ? detail("収入に含まれる地域産業収入", money(metrics.resourceIncome)) : ""}
    ${city.previousMonth ? detail("直近の月次処理による資金増減", signed(city.lastBalance) + " 万円") : ""}</section>
    <section class="card sub-card"><h2>市政の目標</h2><p>${completed ? "すべての目標を達成しました。引き続き市を発展させられます。" : "人口・満足度・公共事業の目標を達成しましょう。"}</p>${goals.map(([label, done, value]) => detail(label, (done ? "達成 · " : "") + value)).join("")}${detail("市内の雇用枠", format(metrics.jobs) + " 人")}${detail("公共サービス", metrics.service + "%")}${detail("災害への備え", metrics.preparedness + "%")}</section>
    </div><section class="card sub-card" style="margin-top: 14px"><h2>市政記録</h2>${activity(30)}</section>`;
}

function openModal(type, id = null) {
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
    const tiles = createScenarioTiles(canvas.dataset.preview);
    const halfWidth = 4;
    const halfHeight = 2;
    tiles.forEach((tile, index) => {
      const x = index % SIZE;
      const y = Math.floor(index / SIZE);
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
      if (tile.resource) {
        ctx.fillStyle = "#fff7d5";
        ctx.fillRect(px - 1, py + 1, 2, 2);
      }
    });
  }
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
    <p class="quiet">地図はドラッグで移動できます。矢印キーで区画を移動し、Enter でも選択できます。進行状況はこのブラウザに自動保存されます。</p>`;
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
      <div class="dialog-feedback" role="alert"></div>
      <div class="row-actions">${item.status === "estimate" ? action("部局に審査を依頼", "review", idAttribute, "primary") : ""}${item.status === "decision" ?
        action("承認して契約", "approve", idAttribute, "primary") + action("差し戻す", "return", idAttribute) : ""}${editable ?
        action("計画を取り下げ", "cancel-project-prompt", idAttribute, "danger") : ""}</div>
      <h3 class="section-heading">起案・交渉記録</h3><ol>${item.history.map((entry) => `<li>${escape(typeof entry === "string" ? entry : dateLabel(entry.month) + " · " + entry.text)}</li>`).join("")}</ol>`;
  } else if (modal?.type === "scenarios") {
    title = "マップを選ぶ";
    body = `<p class="quiet scenario-intro">地形と地域資源を見比べてマップを選びます。進行はマップごとに自動保存されます。</p>
      <div class="scenario-grid">${Object.entries(SCENARIOS).map(([id, scenario]) => {
        const saved = game.slots[id];
        const current = id === game.active;
        return `<button class="scenario-card" type="button" data-action="switch-scenario" data-id="${id}" ${current ? 'aria-current="true"' : ""}>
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
  scenarios: () => openModal("scenarios"),
  "switch-scenario": ({ id }) => switchScenario(id),
  close: () => dialog.close(),
  "zoom-in": () => map.zoom(1),
  "zoom-out": () => map.zoom(-1),
  "zoom-reset": () => map.resetView(),
  tool: ({ tool }) => {
    activeTool = tool;
    if (tool === "resource") {
      overlay = "resources";
      $("#map-overlay").value = overlay;
    }
    renderMap();
  },
  "resource-layer": () => {
    activeTool = "inspect";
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
  } else if (form.id === "event-form") {
    const { type, channel, offset, scale } = Object.fromEntries(values);
    change(scheduleEvent(city, { type, channel, offset: Number(offset), scale: Number(scale) }), "開催を予約しました。", () => { eventDraft = null; });
  }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "map-overlay") {
    overlay = event.target.value;
    renderMap();
  } else if (event.target.form?.id === "term-form") {
    $("#term-preview").textContent = TERMS[event.target.value].description;
  } else if (event.target.form?.id === "event-form") {
    eventDraft = Object.fromEntries(new FormData(event.target.form));
    updateEventPreview();
  }
});

window.addEventListener("hashchange", () => {
  const next = location.hash.slice(1);
  if (next !== page) navigate(next);
});

navigate(location.hash.slice(1));
save();
