const paths = {
  landmark: '<path d="M3 10h18L12 4 3 10Zm2 0v8m5-8v8m4-8v8m5-8v8M3 20h18"/>',
  dashboard: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  megaphone: '<path d="M4 9h7l8-5v16l-8-5H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Zm2 6 2 5h3l-1.5-5M21 9v6"/>',
  hammer: '<path d="m14 8 4 4m-8-8 1-1h5l5 5v3l-2 2-3-3L6 21l-3-3L14 7l-1-1H9V5z"/>',
  chart: '<path d="M4 4v16h16M8 15l4-4 3 2 5-6"/>',
  calendar: '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6m8-6v6M4 11h16m-11 5h2m3 0h1"/>',
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m4 9v-2a5 5 0 0 0-3-4.6"/>',
  wallet: '<path d="M20 8H6a2 2 0 0 1 0-4h11v4M4 6v12a2 2 0 0 0 2 2h14V8m0 4h-5a2 2 0 0 0 0 4h5"/><path d="M15 14h.01"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14a4.5 4.5 0 0 0 8 0M9 9h.01m6-.01h.01"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1-1.5 2m0 3h.01"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  minus: '<path d="M5 12h14"/>',
  focus: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  clipboard: '<path d="M9 5H5v16h14V5h-4M9 3h6v4H9zm0 9h6m-6 4h6"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 6v6h6m3-5v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  pointer: '<path d="m5 3 14 10-7 1-3 6-4-17Z"/>',
  road: '<path d="m8 3-4 18m12-18 4 18M12 3v3m0 4v3m0 4v3"/>',
  house: '<path d="m3 11 9-7 9 7m-16-1v10h14V10m-9 10v-6h4v6"/>',
  store: '<path d="m3 10 2-6h14l2 6v2H3v-2Zm2 2v8h14v-8m-9 8v-5h4v5"/>',
  factory: '<path d="M3 20V9l6 4V9l6 4V5h4l2 15H3Zm4-3h1m3 0h1m3 0h1"/>',
  trees: '<path d="m9 3 4 6h-2l4 6H3l4-6H5l4-6Zm0 12v6m7-17 4 6h-2l3 5h-4m1 0v6"/>',
  erase: '<path d="m4 12 9-9 7 7-9 9H8l-4-4a2 2 0 0 1 0-3Zm4-4 7 7m-3 4h9"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};

export function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.file) + '</svg>';
}
