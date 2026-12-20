/* 云栖 PMS · 核心：状态、路由、登录、外壳、弹层、图表、图标 */
(function () {
  const PMS = (window.PMS = window.PMS || {});
  const { TODAY, weekday } = window.PMS_UTIL;
  const LS_KEY = 'yunqi_pms_v2';

  const clone = (o) => JSON.parse(JSON.stringify(o));
  function loadState() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.rooms && s.reservations && s.roomTypes) return s;
      }
    } catch (e) {}
    return clone(window.PMS_SEED);
  }
  PMS.state = loadState();
  PMS.ui = {
    roomStatus: 'all', roomFloor: 'all', roomType: 'all', roomQ: '', batch: false, selected: [],
    orderStatus: 'all', orderQ: '', orderChannel: 'all',
    fdTab: 'arrivals', fdQ: '',
    cashierQ: '', cashierOnlyOpen: true,
    auditStep: 1, auditRunning: false,
    reportRange: 7, reportTab: 'ops',
    meetingView: 'day', meetingDate: TODAY,
    guestQ: '',
    settingsTab: 'roomtypes',
    searchQ: ''
  };
  PMS.pendingOpen = null;

  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(PMS.state)); } catch (e) {}
  }
  PMS.save = save;

  /* ---------- 基础工具 ---------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function money(n, dec) {
    const d = dec == null ? 0 : dec;
    return '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function maskPhone(p) {
    const s = String(p || '');
    return s.length >= 8 ? s.slice(0, 3) + '****' + s.slice(-4) : s;
  }
  function initials(name) { return String(name || '').slice(0, 1); }
  function byId(list, id) { return list.find((x) => x.id === id); }
  function roomTypeName(id) { const t = PMS.state.roomTypes.find((x) => x.id === id); return t ? t.name : '—'; }
  function roomType(id) { return PMS.state.roomTypes.find((x) => x.id === id); }
  function dateLabel(date) {
    const d = new Date(date + 'T00:00:00');
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${weekday(date)}`;
  }
  function shortDate(date) { return date ? date.slice(5) : '—'; }

  PMS.util = Object.assign(PMS.util || {}, { esc, money, maskPhone, initials, roomTypeName, roomType, dateLabel, shortDate, weekday: window.PMS_UTIL.weekday, addDays: window.PMS_UTIL.addDays, nights: window.PMS_UTIL.nights });

  const ROOM_STATUS = {
    vacant_clean: { label: '空净', cls: 'st-vc' },
    vacant_dirty: { label: '空脏', cls: 'st-vd' },
    occupied_clean: { label: '住净', cls: 'st-oc' },
    occupied_dirty: { label: '住脏', cls: 'st-od' },
    maintenance: { label: '维修', cls: 'st-mt' },
    blocked: { label: '锁定', cls: 'st-bk' }
  };
  const ORDER_STATUS = {
    pending: { label: '待接单', cls: 'chip-amber' },
    unassigned: { label: '待分房', cls: 'chip-purple' },
    confirmed: { label: '已排房', cls: 'chip-blue' },
    in_house: { label: '在住', cls: 'chip-green' },
    checked_out: { label: '已离店', cls: 'chip-gray' },
    cancelled: { label: '已取消', cls: 'chip-red' }
  };
  PMS.ROOM_STATUS = ROOM_STATUS;
  PMS.ORDER_STATUS = ORDER_STATUS;

  function statusChip(status) {
    const m = ORDER_STATUS[status] || { label: status, cls: 'chip-gray' };
    return `<span class="chip ${m.cls}"><i></i>${m.label}</span>`;
  }
  function roomStatusChip(status) {
    const m = ROOM_STATUS[status] || { label: status, cls: '' };
    return `<span class="chip room-chip ${m.cls}"><i></i>${m.label}</span>`;
  }
  PMS.statusChip = statusChip;
  PMS.roomStatusChip = roomStatusChip;

  /* ---------- 图标 ---------- */
  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    bed: '<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7"/><path d="M3 18v2M21 18v2M3 13h18"/><path d="M7 9V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1"/><path d="M9 10h6M9 14h6M9 18h4"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18"/><path d="M16.5 15h1.5"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1M17.5 20a6 6 0 0 0-2-4.4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5L19.5 7"/>',
    arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.4 1.9.6 2.9.8a2 2 0 0 1 1.7 2Z"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>',
    coffee: '<path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
    spark: '<path d="m12 3 2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M7 18h10v4H7z"/>',
    building: '<path d="M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17"/><path d="M15 9h4a1 1 0 0 1 1 1v11M2 21h20M8 7h3M8 11h3M8 15h3"/>',
    sparkles: '<path d="m12 2 1.7 4.3L18 8l-4.3 1.7L12 14l-1.7-4.3L6 8l4.3-1.7Z"/><path d="m19 15 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8ZM5 15l.6 1.5L7 17l-1.4.5L5 19l-.6-1.5L3 17l1.4-.5Z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
    door: '<path d="M4 21h16M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><circle cx="15" cy="12" r="1"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.7 2.7L16 9.4"/>',
    alert: '<path d="M12 3 2.5 20h19Z"/><path d="M12 9v5M12 17.2v.2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.2"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    google: '<path d="M20 12.2c0-.6-.1-1.2-.2-1.7H12v3.4h4.5a3.9 3.9 0 0 1-1.7 2.5v2.1h2.7c1.6-1.5 2.5-3.6 2.5-6.3Z"/>'
  };
  function ico(name, size) {
    const p = ICONS[name] || ICONS.info;
    return `<svg class="ico" width="${size || 18}" height="${size || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }
  PMS.ico = ico;

  /* ---------- 图表 ---------- */
  function niceMax(v) {
    if (v <= 0) return 10;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    return Math.ceil(v / p * 2) / 2 * p;
  }
  function areaChart(o) {
    // o: {labels:[], series:[{values:[], color, name}], yMax?, format?}
    const W = 760, H = 250, L = 46, R = 16, T = 18, B = 34;
    const all = o.series.flatMap((s) => s.values);
    const yMax = o.yMax || niceMax(Math.max(...all) * 1.08 || 1);
    const iw = W - L - R, ih = H - T - B;
    const n = o.labels.length;
    const x = (i) => L + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
    const y = (v) => T + ih - (v / yMax) * ih;
    let g = '';
    for (let k = 0; k <= 4; k++) {
      const gy = T + (ih * k) / 4;
      const val = yMax * (1 - k / 4);
      g += `<line x1="${L}" y1="${gy}" x2="${W - R}" y2="${gy}" stroke="#E9E4D9" stroke-width="1" stroke-dasharray="${k === 4 ? '0' : '3 5'}"/>`;
      g += `<text x="${L - 8}" y="${gy + 4}" text-anchor="end" font-size="10" fill="#96A0AD">${o.yFormat ? o.yFormat(val) : Math.round(val)}</text>`;
    }
    const step = Math.ceil(n / 7);
    let xs = '';
    o.labels.forEach((lb, i) => {
      if (i % step === 0 || i === n - 1) xs += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="#96A0AD">${esc(lb)}</text>`;
    });
    let defs = '', paths = '', dots = '';
    o.series.forEach((s, si) => {
      const pts = s.values.map((v, i) => [x(i), y(v)]);
      const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      const area = line + ` L ${x(n - 1).toFixed(1)} ${T + ih} L ${x(0).toFixed(1)} ${T + ih} Z`;
      if (si === 0) {
        defs += `<linearGradient id="ag${o.id || 1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".22"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`;
        paths += `<path d="${area}" fill="url(#ag${o.id || 1})"/>`;
      }
      paths += `<path d="${line}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      pts.forEach((p, i) => {
        dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === n - 1 ? 4 : 2.6}" fill="#fff" stroke="${s.color}" stroke-width="2"><title>${esc(o.labels[i])} · ${esc(s.name || '')} ${s.values[i]}</title></circle>`;
      });
    });
    let legend = '';
    if (o.series.length > 1 || o.legend !== false) {
      legend = `<div class="legend">${o.series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name || '')}</span>`).join('')}</div>`;
    }
    return `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" class="chart-svg"><defs>${defs}</defs>${g}${xs}${paths}${dots}</svg>${legend}</div>`;
  }
  function barChart(o) {
    // o: {labels, values, color, format, yMax}
    const W = 760, H = 250, L = 46, R = 16, T = 20, B = 40;
    const yMax = o.yMax || niceMax(Math.max(...o.values) * 1.1 || 1);
    const iw = W - L - R, ih = H - T - B;
    const n = o.values.length;
    const bw = Math.min(42, (iw / n) * 0.52);
    let g = '';
    for (let k = 0; k <= 4; k++) {
      const gy = T + (ih * k) / 4;
      g += `<line x1="${L}" y1="${gy}" x2="${W - R}" y2="${gy}" stroke="#E9E4D9" stroke-dasharray="${k === 4 ? '0' : '3 5'}"/>`;
      g += `<text x="${L - 8}" y="${gy + 4}" text-anchor="end" font-size="10" fill="#96A0AD">${o.yFormat ? o.yFormat(yMax * (1 - k / 4)) : Math.round(yMax * (1 - k / 4))}</text>`;
    }
    let bars = '';
    o.values.forEach((v, i) => {
      const cx = L + (iw * (i + 0.5)) / n;
      const bh = Math.max(2, (v / yMax) * ih);
      bars += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(T + ih - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${o.color || '#2F6F68'}" opacity="${i === n - 1 ? 1 : 0.82}"><title>${esc(o.labels[i])} · ${v}</title></rect>`;
      bars += `<text x="${cx}" y="${(T + ih - bh - 6).toFixed(1)}" text-anchor="middle" font-size="10" fill="#59697B">${o.barFormat ? o.barFormat(v) : v}</text>`;
      bars += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="10" fill="#96A0AD">${esc(o.labels[i])}</text>`;
    });
    return `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" class="chart-svg">${g}${bars}</svg></div>`;
  }
  function donutChart(items, centerLabel, centerValue) {
    // items: [{label, value, color}]
    const total = items.reduce((s, x) => s + x.value, 0) || 1;
    const r = 54, c = 2 * Math.PI * r;
    let off = 0;
    let seg = '';
    items.forEach((it) => {
      const len = (it.value / total) * c;
      seg += `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${it.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 80 80)" stroke-linecap="butt"><title>${esc(it.label)} ${(it.value / total * 100).toFixed(1)}%</title></circle>`;
      off += len;
    });
    let legend = items.map((it) => `<div class="dl-row"><span><i style="background:${it.color}"></i>${esc(it.label)}</span><b>${(it.value / total * 100).toFixed(1)}%</b></div>`).join('');
    return `<div class="donut-wrap"><div class="donut-box"><svg viewBox="0 0 160 160" width="160" height="160">${seg}</svg><div class="donut-center"><b>${esc(centerValue || '')}</b><small>${esc(centerLabel || '')}</small></div></div><div class="donut-legend">${legend}</div></div>`;
  }
  function sparkline(values, color) {
    const w = 120, h = 32;
    const mn = Math.min(...values), mx = Math.max(...values);
    const pts = values.map((v, i) => [4 + (i * (w - 8)) / (values.length - 1), h - 4 - ((v - mn) / (mx - mn || 1)) * (h - 8)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${color || '#2F6F68'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.4" fill="${color || '#2F6F68'}"/></svg>`;
  }
  PMS.charts = { areaChart, barChart, donutChart, sparkline };

  /* ---------- 提示 / 弹层 ---------- */
  function toast(msg, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'ok');
    const ic = type === 'warn' ? 'alert' : type === 'err' ? 'x' : 'checkCircle';
    el.innerHTML = `${ico(ic, 18)}<span>${esc(msg)}</span>`;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 280);
    }, 2800);
  }
  PMS.toast = toast;

  function modal(html, opts) {
    opts = opts || {};
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="overlay"><div class="modal ${opts.size || ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${esc(opts.title || '')}</h3><button class="x-btn" data-act="close-modal" aria-label="关闭">${ico('x', 18)}</button></div>
      <div class="modal-body">${html}</div>
    </div></div>`;
    const ov = root.firstElementChild;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) closeModal(); });
    setTimeout(() => { const f = root.querySelector('input:not([type=hidden]),select,textarea'); if (f) f.focus(); }, 60);
  }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
  PMS.modal = modal; PMS.closeModal = closeModal;

  function drawer(html) {
    const root = document.getElementById('drawer-root');
    root.innerHTML = `<div class="drawer-overlay"><aside class="drawer" role="dialog" aria-modal="true">
      <button class="x-btn drawer-x" data-act="close-drawer" aria-label="关闭">${ico('x', 20)}</button>
      ${html}
    </aside></div>`;
    const ov = root.firstElementChild;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) closeDrawer(); });
  }
  function closeDrawer() { document.getElementById('drawer-root').innerHTML = ''; }
  PMS.drawer = drawer; PMS.closeDrawer = closeDrawer;

  function confirmDialog(o) {
    modal(`<div class="confirm-body"><div class="confirm-ico ${o.danger ? 'danger' : ''}">${ico(o.danger ? 'alert' : 'info', 22)}</div><div><p class="confirm-title">${esc(o.title || '请确认')}</p><p class="confirm-text">${o.text || ''}</p></div></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${esc(o.okText || '确认')}</button></div>`, { title: o.head || '操作确认', size: 'modal-sm' });
    document.getElementById('confirm-ok').addEventListener('click', () => { closeModal(); o.onOk && o.onOk(); });
  }
  PMS.confirmDialog = confirmDialog;

  /* ---------- 日志 / KPI ---------- */
  function logAction(module, action) {
    const s = PMS.state;
    const d = new Date();
    const t = `${s.today} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    s.logs.unshift({ id: 'log' + Date.now(), time: t, user: s.session.user.name, module, action, ip: '192.168.1.' + (20 + (s.logs.length % 12)) });
    if (s.logs.length > 80) s.logs.length = 80;
  }
  PMS.logAction = logAction;

  function computeKPIs() {
    const s = PMS.state;
    const rooms = s.rooms;
    const occRooms = rooms.filter((r) => r.status === 'occupied_clean' || r.status === 'occupied_dirty');
    const occ = occRooms.length;
    const maintenance = rooms.filter((r) => r.status === 'maintenance').length;
    const blocked = rooms.filter((r) => r.status === 'blocked').length;
    const vacantClean = rooms.filter((r) => r.status === 'vacant_clean').length;
    const vacantDirty = rooms.filter((r) => r.status === 'vacant_dirty').length;
    const arrivals = s.reservations.filter((r) => r.checkIn === s.today && ['pending', 'unassigned', 'confirmed'].includes(r.status));
    const departures = s.reservations.filter((r) => r.status === 'in_house' && r.checkOut === s.today);
    const occBase = rooms.length - maintenance - blocked;
    const occRate = occBase ? Math.round((occ / occBase) * 1000) / 10 : 0;
    const adr = occ ? Math.round(occRooms.reduce((sum, r) => sum + (roomType(r.typeId) ? roomType(r.typeId).price : 0), 0) / occ) : 0;
    const revpar = Math.round((adr * occ) / (occBase || 1));
    return {
      occ, occRate, adr, revpar, vacantClean, vacantDirty, maintenance, blocked,
      arrivals: arrivals.length, departures: departures.length,
      pending: s.reservations.filter((r) => r.status === 'pending').length,
      unassigned: s.reservations.filter((r) => r.status === 'unassigned').length,
      total: rooms.length
    };
  }
  PMS.computeKPIs = computeKPIs;

  function openRes(ref) {
    if (ref && ref.status === 'in_house') { PMS.go('cashier'); PMS.pendingOpen = { type: 'res', id: ref.id }; return; }
    PMS.go('orders'); PMS.pendingOpen = { type: 'res', id: ref.id };
  }
  PMS.openRes = openRes;

  /* ---------- 登录 ---------- */
  function renderLogin() {
    const el = document.getElementById('login');
    el.hidden = false;
    const mini = [['vc', 'vc', 'oc', 'vd', 'oc', 'vc'], ['oc', 'oc', 'vc', 'oc', 'vc', 'vc'], ['vc', 'oc', 'oc', 'vd', 'vc', 'oc'], ['oc', 'vc', 'mt', 'vc', 'oc', 'vc']];
    el.innerHTML = `
      <div class="login-wrap">
        <section class="login-left">
          <div class="lg-brand"><span class="brand-mark">栖</span><div><b>云栖 PMS</b><small>YUNQI HOTEL MANAGEMENT SYSTEM</small></div></div>
          <div class="lg-main">
            <div class="lg-eyebrow"><i></i> 酒店管理信息系统 · 课程设计作品</div>
            <h1>让每一间客房，<br>都被<span>从容</span>管理。</h1>
            <p class="lg-sub">从预订、入住到收银与夜审，一套真正可操作的酒店前厅业务原型。</p>
            <div class="lg-points">
              <div><span>${ico('bed', 18)}</span><b>房态一屏掌控</b><small>空净 / 住净 / 维修状态实时联动</small></div>
              <div><span>${ico('wallet', 18)}</span><b>订单到收银一体化</b><small>预订、排房、入住、收款、结账闭环</small></div>
              <div><span>${ico('moon', 18)}</span><b>夜审自动结转</b><small>营业日核对与报表一键生成</small></div>
            </div>
          </div>
          <div class="lg-mini">
            <div class="lg-mini-head"><span>实时房态 · 今日</span><span class="lg-live"><i></i>营业中</span></div>
            <div class="lg-mini-grid">${mini.flat().map((s) => `<span class="lg-cell ${s}"></span>`).join('')}</div>
            <div class="lg-mini-foot"><span><i class="vc"></i>空净</span><span><i class="oc"></i>在住</span><span><i class="vd"></i>空脏</span><span><i class="mt"></i>维修</span></div>
          </div>
          <div class="lg-footer">云栖酒店 · 栖云路店　|　前厅部　|　2026</div>
        </section>
        <section class="login-right">
          <div class="login-card">
            <div class="lc-head"><span class="lc-badge">${ico('lock', 15)} 员工登录</span><h2>欢迎回来</h2><p>登录云栖 PMS，开始今天的营业。</p></div>
            <form id="login-form" novalidate>
              <label class="field"><span>员工账号</span><div class="input-wrap">${ico('users', 17)}<input id="login-account" type="text" value="zoujurui" autocomplete="username" placeholder="请输入员工账号"></div></label>
              <label class="field"><span>登录密码</span><div class="input-wrap">${ico('lock', 17)}<input id="login-password" type="password" value="123456" autocomplete="current-password" placeholder="请输入登录密码"><button type="button" class="pw-toggle" data-act="toggle-pw">显示</button></div></label>
              <div class="login-row"><label class="check"><input type="checkbox" id="login-remember" checked><span>记住账号</span></label><span class="login-links"><button type="button" class="link-btn" data-act="register-open">注册新员工</button><button type="button" class="link-btn" data-act="forgot-pw">忘记密码？</button></span></div>
              <div class="form-err" id="login-err" hidden></div>
              <button class="btn btn-primary btn-login" id="login-btn" type="submit"><span>登 录</span>${ico('arrowRight', 18)}</button>
            </form>
            <div class="demo-tip"><span>${ico('sparkles', 16)}</span><div><b>演示账号已填入</b><small>账号 zoujurui　·　密码 123456　·　前厅经理</small></div><button type="button" class="link-btn" data-act="fill-demo">一键填入</button></div>
            <div class="login-foot">${ico('phone', 14)} 前台内线 8001　·　技术支持 内线 8002</div>
          </div>
          <div class="lr-bottom">© 2026 云栖酒店管理信息系统 · 课设原型演示　|　作者：邹聚锐　202413054017</div>
        </section>
      </div>`;
    const form = document.getElementById('login-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const acc = document.getElementById('login-account').value.trim();
      const pwd = document.getElementById('login-password').value;
      const err = document.getElementById('login-err');
      const btn = document.getElementById('login-btn');
      const showErr = (m) => { err.textContent = m; err.hidden = false; };
      if (!acc) return showErr('请输入员工账号');
      if (!pwd) return showErr('请输入登录密码');
      const s = PMS.state;
      const staff = s.staff.find((x) => x.account === acc || x.phone === acc || x.name === acc);
      if (!staff) return showErr('账号不存在，请使用演示账号 zoujurui 登录');
      if (staff.status !== 'active') return showErr('该账号已停用，请联系管理员');
      const expectedPwd = (s.passwords && s.passwords[staff.account]) || '123456';
      if (pwd !== expectedPwd) return showErr('密码不正确，请重新输入（初始演示密码：123456）');
      err.hidden = true;
      btn.classList.add('loading');
      btn.innerHTML = '<span>正在登录…</span>';
      setTimeout(() => {
        s.session.loggedIn = true;
        s.session.user = { name: staff.name, role: staff.role, dept: staff.dept, staffNo: 'YQ-' + staff.id.slice(1).padStart(3, '0'), account: staff.account, avatar: staff.name.slice(0, 1) };
        if (document.getElementById('login-remember').checked) { try { localStorage.setItem('yunqi_pms_last', acc); } catch (e2) {} }
        save();
        PMS.ui = Object.assign(PMS.ui, { orderStatus: 'all', roomStatus: 'all', roomQ: '', orderQ: '' });
        const target = ['dashboard', 'rooms', 'orders', 'frontdesk', 'cashier', 'nightaudit', 'reports', 'meeting', 'guests', 'settings'].includes(PMS.currentRoute()) ? PMS.currentRoute() : 'dashboard';
        if (location.hash === '#/' + target) render(); else location.hash = '#/' + target;
        toast(`欢迎回来，${s.session.user.name}`, 'ok');
      }, 720);
    });
  }

  /* ---------- 外壳 ---------- */
  const NAV = [
    { group: '运营中心', items: [['dashboard', '工作台', 'dashboard'], ['rooms', '房态管理', 'bed'], ['orders', '订单管理', 'clipboard'], ['frontdesk', '前台接待', 'bell']] },
    { group: '财务中心', items: [['cashier', '收银账务', 'wallet'], ['nightaudit', '夜审中心', 'moon'], ['reports', '报表中心', 'chart']] },
    { group: '资源与客户', items: [['meeting', '会议室', 'calendar'], ['guests', '客户管理', 'users']] },
    { group: '系统', items: [['settings', '系统设置', 'gear']] }
  ];
  PMS.NAV = NAV;
  const ROUTE_META = {
    dashboard: ['工作台', '今日经营概览'], rooms: ['房态管理', '实时房态与房务操作'], orders: ['订单管理', '预订、排房与订单跟进'],
    frontdesk: ['前台接待', '预抵、在住与预离'], cashier: ['收银账务', '账单、收款与结账'], nightaudit: ['夜审中心', '营业日核对与结转'],
    reports: ['报表中心', '经营数据与分析'], meeting: ['会议室', '会议室预订与排期'], guests: ['客户管理', '客人档案与常客维护'], settings: ['系统设置', '房型、价格、员工与基础配置']
  };
  PMS.ROUTE_META = ROUTE_META;

  function currentRoute() {
    const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return ROUTE_META[h] ? h : 'dashboard';
  }
  PMS.currentRoute = currentRoute;

  PMS.go = function (route) { location.hash = '#/' + route; };

  function searchResultsHTML(q) {
    q = q.trim();
    if (!q) return '';
    const s = PMS.state;
    const res = [];
    const ql = q.toLowerCase();
    s.reservations.forEach((r) => { if (r.guest.includes(q) || r.code.toLowerCase().includes(ql) || r.phone.includes(q)) res.push({ type: 'res', id: r.id, tag: '订单', title: r.guest + ' · ' + r.code, sub: roomTypeName(r.roomTypeId) + ' · ' + shortDate(r.checkIn) + ' → ' + shortDate(r.checkOut) + ' · ' + (ORDER_STATUS[r.status] || {}).label }); });
    s.rooms.forEach((r) => { if (r.no.includes(q)) res.push({ type: 'room', id: r.no, tag: '房间', title: r.no + ' 房 · ' + roomTypeName(r.typeId), sub: (ROOM_STATUS[r.status] || {}).label }); });
    s.guests.forEach((g) => { if (g.name.includes(q) || g.phone.includes(q)) res.push({ type: 'guest', id: g.id, tag: '客人', title: g.name + ' · ' + maskPhone(g.phone), sub: g.level + ' · ' + g.source }); });
    const list = res.slice(0, 8);
    if (!list.length) return `<div class="sd-empty">没有找到“${esc(q)}”相关的客人、订单或房间</div>`;
    return list.map((x) => `<button class="sd-item" data-act="search-go" data-type="${x.type}" data-id="${esc(x.id)}"><span class="sd-tag">${x.tag}</span><span class="sd-main"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span>${ico('chevronRight', 14)}</button>`).join('');
  }
  PMS.searchResultsHTML = searchResultsHTML;

  function shellHTML(route) {
    const s = PMS.state;
    const u = s.session.user;
    const k = computeKPIs();
    const unread = s.notifications.filter((n) => !n.read).length;
    const nav = NAV.map((g) => `<div class="nav-group">${g.group}</div>${g.items.map(([r, label, ic]) => {
      let extra = '';
      if (r === 'orders' && k.pending) extra = `<span class="nav-badge">${k.pending}</span>`;
      if (r === 'nightaudit' && !s.nightAudit.done) extra = `<span class="nav-dot"></span>`;
      if (r === 'rooms' && k.arrivals) extra = `<span class="nav-badge soft">${k.arrivals}</span>`;
      return `<a class="nav-item ${route === r ? 'active' : ''}" href="#/${r}"><span class="nav-ico">${ico(ic, 19)}</span><span class="nav-label">${label}</span>${extra}</a>`;
    }).join('')}`).join('');

    const notifs = s.notifications.map((n) => `<button class="notif ${n.read ? 'read' : ''}" data-act="notif-go" data-id="${n.id}"><span class="notif-ico ${n.type}">${ico(n.type === 'warning' ? 'alert' : n.type === 'success' ? 'checkCircle' : 'info', 17)}</span><span class="notif-main"><b>${esc(n.title)}</b><small>${esc(n.desc)}</small><em>${esc(n.time)}</em></span></button>`).join('');

    return `<div class="shell">
      <aside class="sidebar">
        <a class="brand" href="#/dashboard"><span class="brand-mark">栖</span><span class="brand-text"><b>云栖 PMS</b><small>YUNQI HOTEL SYSTEM</small></span></a>
        <div class="hotel-pill"><span class="pill-ico">${ico('building', 16)}</span><span>云栖酒店 · 栖云路店</span><span class="pill-status"><i></i>营业中</span></div>
        <nav class="nav">${nav}</nav>
        <div class="sidebar-foot">
          <div class="sb-tip">${ico('sparkles', 16)}<div><b>今天是营业日</b><small>${s.today} ${weekday(s.today)} · 夜审${s.nightAudit.done ? '已完成' : '待执行'}</small></div></div>
          <div class="user-mini"><span class="avatar">${esc(u.avatar || u.name[0])}</span><div><b>${esc(u.name)}</b><small>${esc(u.role)} · ${esc(u.staffNo)}</small></div><button class="icon-btn sm" data-act="logout" title="退出登录">${ico('logout', 17)}</button></div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div class="tb-left">
            <div class="tb-title"><span class="tb-sub">云栖酒店</span>${ico('chevronRight', 13)}<b>${ROUTE_META[route][0]}</b></div>
            <span class="tb-date"><span class="live-dot"></span>营业日 ${s.today} ${weekday(s.today)}</span>
          </div>
          <div class="tb-right">
            <div class="search-wrap"><span class="search-ico">${ico('search', 17)}</span><input id="global-search" type="text" placeholder="搜索客人 / 订单 / 房间号…" autocomplete="off" value="${esc(PMS.ui.searchQ)}"><div class="search-drop" id="search-drop" ${PMS.ui.searchQ ? '' : 'hidden'}>${searchResultsHTML(PMS.ui.searchQ)}</div></div>
            <div class="menu-wrap">
              <button class="icon-btn" data-act="toggle-menu" data-menu="bell" aria-label="消息">${ico('bell', 19)}${unread ? `<span class="badge">${unread}</span>` : ''}</button>
              <div class="menu-pop notif-pop" id="menu-bell" hidden>
                <div class="menu-head"><b>消息通知</b><button class="link-btn" data-act="mark-all-read">全部已读</button></div>
                <div class="notif-list">${notifs || '<div class="sd-empty">暂无消息</div>'}</div>
              </div>
            </div>
            <div class="menu-wrap">
              <button class="profile-btn" data-act="toggle-menu" data-menu="user"><span class="avatar">${esc(u.avatar || u.name[0])}</span><span class="prof-txt"><b>${esc(u.name)}</b><small>${esc(u.role)}</small></span>${ico('chevronDown', 14)}</button>
              <div class="menu-pop user-pop" id="menu-user" hidden>
                <div class="user-pop-head"><span class="avatar lg">${esc(u.avatar || u.name[0])}</span><div><b>${esc(u.name)}</b><small>${esc(u.role)} · ${esc(u.dept)}</small></div></div>
                <button class="mp-item" data-act="about">${ico('info', 16)} 关于本原型</button>
                <button class="mp-item" data-act="reset-demo">${ico('refresh', 16)} 重置演示数据</button>
                <button class="mp-item danger" data-act="logout">${ico('logout', 16)} 退出登录</button>
              </div>
            </div>
          </div>
        </header>
        <main class="view" id="view"></main>
      </div>
    </div>`;
  }

  function render() {
    const s = PMS.state;
    const loginEl = document.getElementById('login');
    const appEl = document.getElementById('app');
    if (!s.session.loggedIn) {
      appEl.hidden = true;
      appEl.innerHTML = '';
      loginEl.hidden = false;
      renderLogin();
      document.title = '登录 · 云栖PMS';
      return;
    }
    loginEl.hidden = true;
    loginEl.innerHTML = '';
    appEl.hidden = false;
    const route = currentRoute();
    appEl.innerHTML = shellHTML(route);
    const view = document.getElementById('view');
    const fn = PMS.views && PMS.views[route];
    view.innerHTML = fn ? fn() : `<div class="empty">页面不存在</div>`;
    document.title = ROUTE_META[route][0] + ' · 云栖PMS';
    if (PMS.after && PMS.after[route]) { try { PMS.after[route](); } catch (e) { console.error(e); } }
    if (PMS.pendingOpen) {
      const p = PMS.pendingOpen; PMS.pendingOpen = null;
      setTimeout(() => {
        if (p.type === 'room' && PMS.openRoomDrawer) PMS.openRoomDrawer(p.id);
        if (p.type === 'res' && PMS.openOrderDrawer) PMS.openOrderDrawer(p.id);
        if (p.type === 'guest' && PMS.openGuestDrawer) PMS.openGuestDrawer(p.id);
        if (p.type === 'folio' && PMS.openFolio) PMS.openFolio(p.id);
      }, 40);
    }
  }
  PMS.render = render;

  /* ---------- 全局事件 ---------- */
  PMS.acts = PMS.acts || {};
  PMS.forms = PMS.forms || {};
  PMS.changes = PMS.changes || {};
  PMS.after = PMS.after || {};
  PMS.views = PMS.views || {};

  PMS.acts['close-modal'] = () => closeModal();
  PMS.acts['close-drawer'] = () => closeDrawer();
  PMS.acts['toggle-menu'] = (el) => {
    const id = 'menu-' + el.dataset.menu;
    document.querySelectorAll('.menu-pop').forEach((m) => { if (m.id !== id) m.hidden = true; });
    const m = document.getElementById(id);
    if (m) m.hidden = !m.hidden;
  };
  PMS.acts['mark-all-read'] = () => {
    PMS.state.notifications.forEach((n) => { n.read = true; });
    save(); render(); toast('已将全部消息标为已读');
  };
  PMS.acts['notif-go'] = (el) => {
    const n = PMS.state.notifications.find((x) => x.id === el.dataset.id);
    if (!n) return;
    n.read = true; save();
    if (n.route === 'orders') { PMS.ui.orderStatus = 'pending'; } else if (n.route === 'frontdesk') { PMS.ui.fdTab = 'arrivals'; } else if (n.route === 'reports') { PMS.ui.reportTab = 'ops'; PMS.ui.reportRange = 7; }
    PMS.go(n.route);
    if (currentRoute() === n.route) render();
  };
  PMS.acts['search-go'] = (el) => {
    const type = el.dataset.type, id = el.dataset.id;
    PMS.ui.searchQ = '';
    if (type === 'res') { PMS.ui.orderStatus = 'all'; PMS.go('orders'); PMS.pendingOpen = { type: 'res', id }; if (currentRoute() === 'orders') render(); }
    else if (type === 'room') { PMS.ui.roomStatus = 'all'; PMS.ui.roomQ = ''; PMS.go('rooms'); PMS.pendingOpen = { type: 'room', id }; if (currentRoute() === 'rooms') render(); }
    else if (type === 'guest') { PMS.ui.guestQ = ''; PMS.go('guests'); PMS.pendingOpen = { type: 'guest', id }; if (currentRoute() === 'guests') render(); }
  };
  PMS.acts['logout'] = () => { PMS.state.session.loggedIn = false; save(); closeModal(); closeDrawer(); document.querySelectorAll('.menu-pop').forEach((m) => { m.hidden = true; }); if (location.hash === '#/login') render(); else location.hash = '#/login'; render(); toast('已退出登录'); };
  PMS.acts['reset-demo'] = () => {
    confirmDialog({
      title: '重置演示数据？', text: '将清空本次演示中产生的预订、收款、夜审等操作记录，恢复到初始数据。', okText: '重置数据', danger: false,
      onOk: () => { const u = PMS.state.session.user; PMS.state = clone(window.PMS_SEED); PMS.state.session.loggedIn = true; PMS.state.session.user = u; PMS.ui = Object.assign(PMS.ui, { roomStatus: 'all', roomFloor: 'all', roomType: 'all', roomQ: '', batch: false, selected: [], roomTab: 'board', orderStatus: 'all', orderQ: '', orderChannel: 'all', fdTab: 'arrivals', fdQ: '', cashierQ: '', cashierTab: 'in_house', auditStep: 1, auditRunning: false, reportRange: 7, reportTab: 'ops', meetingView: 'day', meetingDate: TODAY, guestQ: '', settingsTab: 'roomtypes' }); save(); render(); toast('演示数据已重置'); }
    });
  };
  PMS.acts['about'] = () => {
    document.querySelectorAll('.menu-pop').forEach((m) => { m.hidden = true; });
    modal(`<div class="about"><div class="about-head"><span class="brand-mark">栖</span><div><b>云栖 PMS · 酒店管理信息系统</b><small>课设原型作品 · 全新原创交互演示</small></div></div>
      <p>本作品以酒店前厅真实业务流程为蓝本，覆盖 <b>登录与门店、房态管理、订单与预订、前台接待、收银账务、夜审、报表、会议室、客户与系统设置</b> 等模块，所有数据均为虚构演示数据。</p>
      <div class="about-grid"><div><small>课程</small><b>酒店管理信息系统</b></div><div><small>作者</small><b>邹聚锐 · 24 级酒店管理</b></div><div><small>学号</small><b>202413054017</b></div><div><small>班级</small><b>24 酒管</b></div></div>
      <p class="about-note">提示：在「系统设置 → 操作日志」中可查看所有操作记录；在头像菜单可重置演示数据。</p></div>`, { title: '关于本原型', size: 'modal-md' });
  };
  PMS.acts['toggle-pw'] = (el) => {
    const i = document.getElementById('login-password');
    if (!i) return;
    i.type = i.type === 'password' ? 'text' : 'password';
    el.textContent = i.type === 'password' ? '显示' : '隐藏';
  };
  PMS.acts['fill-demo'] = () => {
    const a = document.getElementById('login-account'), p = document.getElementById('login-password');
    if (a) a.value = 'zoujurui';
    if (p) p.value = '123456';
    toast('已填入演示账号');
  };
  PMS.acts['forgot-pw'] = () => {
    modal(`<form data-form="forgot">
      <div class="callout blue mb12">${ico('lock', 15)}<span>演示环境无需短信验证：输入员工账号或手机号即可直接设置新密码。</span></div>
      <label class="field"><span>员工账号 / 手机号 <em style="color:#c05a4d">*</em></span><input type="text" name="account" placeholder="如 zoujurui 或 13800001001" required></label>
      <div class="form-row"><label class="field"><span>新密码（至少 6 位）</span><input type="password" name="pwd1" placeholder="请输入新密码" required></label><label class="field"><span>确认新密码</span><input type="password" name="pwd2" placeholder="请再次输入" required></label></div>
      <div class="form-err" id="fp-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 设置新密码</button></div></form>`, { title: '忘记密码 · 设置新密码', size: 'modal-sm' });
  };
  PMS.forms['forgot'] = (f) => {
    const s = PMS.state; const err = document.getElementById('fp-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const key = f.account.value.trim();
    const staff = s.staff.find((x) => x.account === key || x.phone === key);
    if (!staff) return fail('未找到该员工账号，请核对后重试');
    if (f.pwd1.value.length < 6) return fail('新密码至少需要 6 位');
    if (f.pwd1.value !== f.pwd2.value) return fail('两次输入的密码不一致');
    s.passwords = s.passwords || {}; s.passwords[staff.account] = f.pwd1.value;
    logAction('系统设置', `员工「${staff.name}」通过忘记密码重置了登录密码`); save(); closeModal();
    const a = document.getElementById('login-account'), p = document.getElementById('login-password');
    if (a) a.value = staff.account; if (p) p.value = f.pwd1.value;
    toast('新密码已设置，请使用新密码登录');
  };
  PMS.acts['register-open'] = () => {
    const s = PMS.state;
    modal(`<form data-form="register">
      <div class="callout blue mb12">${ico('users', 15)}<span>注册新的员工账号，创建后即可使用新账号登录云栖 PMS。</span></div>
      <div class="form-row"><label class="field"><span>员工姓名 <em style="color:#c05a4d">*</em></span><input type="text" name="name" placeholder="请输入姓名" required></label><label class="field"><span>手机号码 <em style="color:#c05a4d">*</em></span><input type="tel" name="phone" maxlength="11" placeholder="11 位手机号" required></label></div>
      <div class="form-row"><label class="field"><span>登录账号 <em style="color:#c05a4d">*</em></span><input type="text" name="account" placeholder="3–16 位字母 / 数字" required></label><label class="field"><span>角色</span><select name="role">${s.roles.filter((r) => r.name !== '总经理').map((r) => `<option ${r.name === '前台接待' ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label></div>
      <div class="form-row"><label class="field"><span>设置密码（至少 6 位）</span><input type="password" name="pwd1" placeholder="请输入密码" required></label><label class="field"><span>确认密码</span><input type="password" name="pwd2" placeholder="请再次输入" required></label></div>
      <div class="form-err" id="rg-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 注册并返回登录</button></div></form>`, { title: '注册新员工账号', size: 'modal-md' });
  };
  PMS.forms['register'] = (f) => {
    const s = PMS.state; const err = document.getElementById('rg-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const name = f.name.value.trim(), phone = f.phone.value.trim(), account = f.account.value.trim();
    if (!name) return fail('请输入员工姓名');
    if (!/^1\d{10}$/.test(phone)) return fail('请输入正确的 11 位手机号');
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(account)) return fail('登录账号为 3–16 位字母、数字或下划线');
    if (s.staff.some((x) => x.account === account)) return fail('该登录账号已被使用，请更换一个');
    if (f.pwd1.value.length < 6) return fail('密码至少需要 6 位');
    if (f.pwd1.value !== f.pwd2.value) return fail('两次输入的密码不一致');
    s.staff.push({ id: 's' + Date.now(), name, role: f.role.value, dept: '前厅部', phone, account, status: 'active', joined: s.today });
    s.passwords = s.passwords || {}; s.passwords[account] = f.pwd1.value;
    logAction('系统设置', `新员工「${name}」注册账号 ${account}，角色「${f.role.value}」`); save(); closeModal();
    const a = document.getElementById('login-account'), p = document.getElementById('login-password');
    if (a) a.value = account; if (p) p.value = f.pwd1.value;
    toast(`注册成功！请使用账号 ${account} 登录`);
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    if (t) {
      if (t.hasAttribute('disabled')) return;
      const fn = PMS.acts[t.dataset.act];
      if (fn) { e.preventDefault(); try { fn(t, e); } catch (err) { console.error(err); toast('操作失败：' + err.message, 'err'); } }
      return;
    }
    if (!e.target.closest('.menu-pop') && !e.target.closest('[data-act="toggle-menu"]')) {
      document.querySelectorAll('.menu-pop').forEach((m) => { m.hidden = true; });
    }
    if (!e.target.closest('.search-wrap')) { const d = document.getElementById('search-drop'); if (d) d.hidden = true; }
  });
  document.addEventListener('change', (e) => {
    const t = e.target.closest('[data-change]');
    if (t) { const fn = PMS.changes[t.dataset.change]; if (fn) { try { fn(t, e); } catch (err) { console.error(err); toast('操作失败：' + err.message, 'err'); } } }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'global-search') {
      const q = e.target.value; PMS.ui.searchQ = q;
      const d = document.getElementById('search-drop');
      if (d) { d.innerHTML = searchResultsHTML(q); d.hidden = !q.trim(); }
      return;
    }
    const t = e.target.closest('[data-input]');
    if (t) { const fn = PMS.changes[t.dataset.input]; if (fn) { try { fn(t, e); } catch (err) { console.error(err); } } }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeDrawer(); document.querySelectorAll('.menu-pop').forEach((m) => { m.hidden = true; }); const d = document.getElementById('search-drop'); if (d) d.hidden = true; }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-form]');
    if (f) { e.preventDefault(); const fn = PMS.forms[f.dataset.form]; if (fn) { try { fn(f, e); } catch (err) { console.error(err); toast('操作失败：' + err.message, 'err'); } } }
  });

  window.addEventListener('hashchange', () => { closeModal(); closeDrawer(); PMS.ui.searchQ = ''; document.querySelectorAll('.menu-pop').forEach((m) => { m.hidden = true; }); render(); });

  /* ---------- 启动 ---------- */
  function boot() {
    const params = new URLSearchParams(location.search);
    if (params.get('reset') === '1') { try { localStorage.removeItem(LS_KEY); } catch (e) {} PMS.state = clone(window.PMS_SEED); }
    if (params.get('autologin') === '1') PMS.state.session.loggedIn = true;
    if (params.get('route')) { const r = params.get('route'); if (ROUTE_META[r]) location.hash = '#/' + r; }
    const h = (location.hash || '').replace(/^#\/?/, '');
    if (!h && PMS.state.session.loggedIn) { history.replaceState(null, '', '#/dashboard'); }
    if (PMS.state.session.loggedIn) save();
    render();
    // 登录页：若记住的账号存在，填回账号
    if (!PMS.state.session.loggedIn) {
      try { const last = localStorage.getItem('yunqi_pms_last'); const a = document.getElementById('login-account'); if (last && a) a.value = last; } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
