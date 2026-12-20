/* 云栖 PMS · 视图：工作台 / 房态 / 订单 / 前台接待 */
(function () {
  const PMS = window.PMS;
  const { ico, toast, modal, closeModal, drawer, closeDrawer, confirmDialog } = PMS;
  const { esc, money, maskPhone, initials, roomTypeName, roomType, dateLabel, shortDate } = PMS.util;
  const { ROOM_STATUS, ORDER_STATUS, statusChip, roomStatusChip, computeKPIs, logAction, CH, charts } = PMS;
  const S = () => PMS.state;
  const U = () => PMS.ui;
  const { areaChart, donutChart, barChart, sparkline } = charts;

  PMS.pageHead = function (title, sub, actions) {
    return `<div class="page-head"><div><h1>${title}</h1><p class="ph-sub">${sub || ''}</p></div><div class="ph-actions">${actions || ''}</div></div>`;
  };
  function hourNow() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function todayStr() { return PMS.state.today; }
  function dtAdd(date, n) { return PMS.util.addDays(date, n); }
  function emptyState(icon, title, desc) {
    return `<div class="empty-state"><div class="e-ico">${ico(icon, 24)}</div><b>${esc(title)}</b><span>${esc(desc || '')}</span></div>`;
  }
  PMS.emptyState = emptyState;

  let debounceTimer = null;
  function debouncedFocusRender(id) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      PMS.render();
      const el = document.getElementById(id);
      if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
    }, 150);
  }

  /* ================= 工作台 ================= */
  function vDashboard() {
    const s = S(), k = computeKPIs(), u = s.session.user;
    const hr = new Date().getHours();
    const greet = hr < 11 ? '上午好' : hr < 14 ? '中午好' : hr < 18 ? '下午好' : '晚上好';
    const arrivals = s.reservations.filter((r) => r.checkIn === s.today && ['pending', 'unassigned', 'confirmed'].includes(r.status));
    const departures = s.reservations.filter((r) => r.status === 'in_house' && r.checkOut === s.today);
    const last7 = s.series.slice(-7);
    const labels = last7.map((x) => shortDate(x.date));
    const trend = areaChart({
      id: 'dash-occ', labels, series: [{ values: last7.map((x) => x.occ), color: '#2f6f68', name: '出租率 %' }],
      yMax: 100, yFormat: (v) => Math.round(v) + '%'
    });
    const chMap = {};
    s.reservations.filter((r) => r.status !== 'cancelled').forEach((r) => { chMap[r.channel] = (chMap[r.channel] || 0) + 1; });
    const sorted = Object.entries(chMap).sort((a, b) => b[1] - a[1]);
    const COLORS = ['#c9a25c', '#2f6f68', '#2e6fd8', '#8e7ad6', '#d0913d', '#3b9c78', '#c65b44', '#7c8998'];
    const top = sorted.slice(0, 6).map((x) => ({ label: x[0], value: x[1] }));
    const rest = sorted.slice(6).reduce((a, b) => a + b[1], 0);
    if (rest) top.push({ label: '其他', value: rest });
    top.forEach((x, i) => { x.color = COLORS[i % COLORS.length]; });
    const donut = donutChart(top, '有效订单', String(sorted.reduce((a, b) => a + b[1], 0)));

    const todos = [];
    if (!s.nightAudit.done) todos.push({ ic: 'moon', t: '夜审待完成', d: `核对 ${k.pending + k.arrivals + k.departures} 项前置业务，完成 ${shortDate(s.today)} 营业日结转`, act: 'dash-go', route: 'nightaudit' });
    else todos.push({ ic: 'checkCircle', t: '夜审已完成', d: `${shortDate(s.today)} 营业日已结转至 ${shortDate(dtAdd(s.today, 1))}`, act: 'dash-go', route: 'nightaudit' });
    if (k.pending) todos.push({ ic: 'clipboard', t: `${k.pending} 笔订单待接单`, d: 'OTA 新订单等待前台确认', act: 'dash-orders' });
    if (k.arrivals) todos.push({ ic: 'bell', t: `${k.arrivals} 位预抵客人待办理`, d: '核对排房与押金，办理入住', act: 'dash-fd', tab: 'arrivals' });
    if (k.departures) todos.push({ ic: 'key', t: `${k.departures} 间客房今日预离`, d: '核对账单并办理退房', act: 'dash-fd', tab: 'departures' });

    const kpi = [
      { label: '在住房', val: k.occ, unit: '间', ic: 'bed', note: `共 ${k.total} 间客房`, up: true, spark: sparkline(s.series.slice(-6).map((x) => x.roomsSold), '#2f6f68') },
      { label: '今日预抵', val: k.arrivals, unit: '位', ic: 'arrowDown', note: `待接单 ${k.pending} 笔`, up: true },
      { label: '今日预离', val: k.departures, unit: '位', ic: 'arrowUp', note: '请提前核对账单', up: false },
      { label: '可售房', val: k.vacantClean, unit: '间', ic: 'door', note: `空脏待清 ${k.vacantDirty} 间`, up: false },
      { label: '出租率', val: k.occRate, unit: '%', ic: 'chart', note: `已扣除停用房 ${k.maintenance + k.blocked} 间`, up: true, spark: sparkline(s.series.slice(-6).map((x) => x.occ), '#c9a25c') },
      { label: '平均房价', val: money(k.adr).replace('¥', ''), unit: '元', ic: 'wallet', note: '在住房间加权均价', up: true, spark: sparkline(s.series.slice(-6).map((x) => x.adr), '#2e6fd8') }
    ];

    return `
    ${PMS.pageHead('工作台', '云栖酒店 · 栖云路店　|　前厅部经营总览', `<button class="btn btn-ghost" data-act="dash-go" data-route="reports">${ico('chart', 15)} 经营报表</button><button class="btn btn-gold" data-act="dash-go" data-route="nightaudit">${ico('moon', 15)} ${s.nightAudit.done ? '夜审已完成' : '夜审待执行'}</button>`)}
    <div class="dash-hero">
      <div class="dh-left">
        <div class="dh-hello">${greet.toUpperCase()} · ${esc(u.name)} · ${esc(u.role)}</div>
        <h2>${greet}，${esc(u.name)}。今日有 ${k.arrivals} 位预抵、${k.departures} 位预离。</h2>
        <p>${shortDate(s.today)} ${PMS.util.weekday(s.today)}　·　当前在住 ${k.occ} 间，出租率 ${k.occRate}%，平均房价 ${money(k.adr)}　·　${s.nightAudit.done ? '夜审已完成，营业日已结转' : '夜审尚未执行，请及时处理待办事项'}</p>
      </div>
      <div class="dh-right">
        <div class="dh-chip"><b>${k.occRate}%</b>出租率</div>
        <div class="dh-chip"><b>${money(k.adr)}</b>平均房价</div>
        <div class="dh-chip ${s.nightAudit.done ? '' : 'warn'}"><b>${s.nightAudit.done ? '已完成' : '待执行'}</b>夜审状态</div>
      </div>
    </div>
    <div class="kpi-grid">
      ${kpi.map((x) => `<div class="kpi"><div class="kpi-top"><span>${x.label}</span><span class="kpi-ico">${ico(x.ic, 15)}</span></div><div class="kpi-val">${x.val}<small>${x.unit}</small></div><div class="kpi-foot"><span>${x.note}</span>${x.spark || ''}</div></div>`).join('')}
    </div>
    <div class="grid-2 mb16">
      <div class="card">
        <div class="card-head"><div><h3><span class="ci">${ico('chart', 16)}</span> 近 7 天出租率趋势</h3><div class="ch-sub">出租率 = 在住房间数 ÷ 可售房间数（扣除维修、锁定）</div></div><button class="link-btn" data-act="dash-go" data-route="reports">查看报表 ${ico('arrowRight', 12)}</button></div>
        <div class="card-body">${trend}</div>
      </div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('sparkles', 16)}</span> 今日待办</h3><span class="tag-mini">${todos.length} 项</span></div><div class="card-body"><div class="todo-list">${todos.map((x) => `<button class="todo-item" data-act="${x.act}" ${x.route ? `data-route="${x.route}"` : ''} ${x.tab ? `data-tab="${x.tab}"` : ''}><span class="todo-ico">${ico(x.ic, 15)}</span><span class="todo-main"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span>${ico('chevronRight', 14)}</button>`).join('')}</div></div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('spark', 16)}</span> 快捷操作</h3></div><div class="card-body"><div class="quick-grid">
          <button class="quick-btn" data-act="new-order"><span class="qi">${ico('plus', 16)}</span>新增预订</button>
          <button class="quick-btn" data-act="dash-fd" data-tab="arrivals"><span class="qi">${ico('bell', 16)}</span>办理入住</button>
          <button class="quick-btn" data-act="dash-go" data-route="cashier"><span class="qi">${ico('wallet', 16)}</span>收银结账</button>
          <button class="quick-btn" data-act="dash-go" data-route="nightaudit"><span class="qi">${ico('moon', 16)}</span>执行夜审</button>
        </div></div></div>
      </div>
    </div>
    <div class="grid-2 mb16">
      <div class="card">
        <div class="card-head"><div><h3><span class="ci">${ico('arrowDown', 16)}</span> 今日预抵</h3><div class="ch-sub">共 ${arrivals.length} 位，其中待接单 ${k.pending} 笔、待排房 ${k.unassigned} 笔</div></div><button class="link-btn" data-act="dash-fd" data-tab="arrivals">全部预抵 ${ico('arrowRight', 12)}</button></div>
        <div class="card-body">
          ${arrivals.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>客人</th><th>房型 / 房间</th><th>渠道</th><th>预抵日期</th><th>状态</th><th class="right">预计房费</th><th></th></tr></thead><tbody>
          ${arrivals.slice(0, 5).map((r) => `<tr class="clickable" data-act="order-open" data-id="${r.id}">
            <td><div class="guest-cell"><span class="g-av">${esc(initials(r.guest))}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${maskPhone(r.phone)}</span></div></div></td>
            <td>${esc(roomTypeName(r.roomTypeId))}<span class="sub">${r.roomNo ? r.roomNo + ' 房' : '未排房'}</span></td>
            <td>${esc(r.channel)}</td><td class="nowrap">${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}<span class="sub">${r.nights} 晚</span></td>
            <td>${statusChip(r.status)}</td><td class="right money">${money(r.total)}</td>
            <td class="right">${['pending', 'unassigned', 'confirmed'].includes(r.status) ? `<button class="btn btn-sm btn-primary" data-act="checkin-open" data-id="${r.id}">办理入住</button>` : ''}</td></tr>`).join('')}
          </tbody></table></div>` : emptyState('bed', '今日暂无预抵客人', '新增预订后将在这里显示。')}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><h3><span class="ci">${ico('chart', 16)}</span> 客源渠道占比</h3><div class="ch-sub">全部有效订单（含预订）</div></div></div>
        <div class="card-body">${donut}</div>
      </div>
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><div><h3><span class="ci">${ico('arrowUp', 16)}</span> 今日预离</h3><div class="ch-sub">共 ${departures.length} 间，请提前核对账单</div></div><button class="link-btn" data-act="dash-fd" data-tab="departures">全部预离 ${ico('arrowRight', 12)}</button></div>
        <div class="card-body">
          ${departures.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>房间</th><th>客人</th><th>房型</th><th>离店日期</th><th class="right">未结余额</th><th></th></tr></thead><tbody>
          ${departures.slice(0, 6).map((r) => `<tr class="clickable" data-act="order-open" data-id="${r.id}">
            <td><span class="room-strong">${r.roomNo || '—'}</span></td>
            <td><div class="guest-cell"><span class="g-av">${esc(initials(r.guest))}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${esc(r.channel)}</span></div></div></td>
            <td>${esc(roomTypeName(r.roomTypeId))}</td><td>${shortDate(r.checkOut)} ${PMS.util.weekday(r.checkOut)}</td>
            <td class="right money ${r.balance > 0 ? 'red' : ''}">${money(r.balance, 2)}</td>
            <td class="right"><button class="btn btn-sm btn-gold" data-act="checkout-open" data-id="${r.id}">办理退房</button></td></tr>`).join('')}
          </tbody></table></div>` : emptyState('key', '今日暂无预离客人', '')}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3><span class="ci">${ico('bed', 16)}</span> 房态速览</h3><button class="link-btn" data-act="dash-go" data-route="rooms">进入房态 ${ico('arrowRight', 12)}</button></div>
        <div class="card-body">
          ${[['vacant_clean', '空净房', k.vacantClean, '#2e9c75'], ['vacant_dirty', '空脏房', k.vacantDirty, '#d29635'], ['occupied_clean', '住净房', s.rooms.filter((r) => r.status === 'occupied_clean').length, '#2f6fd8'], ['occupied_dirty', '住脏房', s.rooms.filter((r) => r.status === 'occupied_dirty').length, '#c65b44'], ['maintenance', '维修房', k.maintenance, '#7c68cf'], ['blocked', '锁定房', k.blocked, '#7c8998']].map(([key, label, val, color]) => `<div class="hbar-row"><span class="hb-label">${label}</span><span class="hb-track"><span class="hb-fill" style="width:${Math.max(3, Math.round(val / k.total * 100))}%;background:${color}"></span></span><b>${val} 间</b></div>`).join('')}
          <div class="callout mt12">${ico('info', 15)}<span>房态数据与前台入住、退房实时联动；可在「房态管理」中对房间置净、置脏或设为维修。</span></div>
        </div>
      </div>
    </div>`;
  }
  PMS.views.dashboard = vDashboard;
  PMS.acts['dash-go'] = (el) => { PMS.ui.searchQ = ''; PMS.go(el.dataset.route); if (PMS.currentRoute() === el.dataset.route) PMS.render(); };
  PMS.acts['dash-orders'] = () => { PMS.ui.orderStatus = 'pending'; PMS.ui.orderQ = ''; PMS.ui.orderChannel = 'all'; PMS.go('orders'); if (PMS.currentRoute() === 'orders') PMS.render(); };
  PMS.acts['dash-fd'] = (el) => { PMS.ui.fdTab = el.dataset.tab || 'arrivals'; PMS.ui.fdQ = ''; PMS.go('frontdesk'); if (PMS.currentRoute() === 'frontdesk') PMS.render(); };

  /* ================= 房态管理 ================= */
  function roomGuest(no) { return S().reservations.find((r) => r.roomNo === no && r.status === 'in_house'); }
  function filteredRooms() {
    const ui = U(), q = (ui.roomQ || '').trim();
    return S().rooms.filter((r) => {
      if (ui.roomStatus !== 'all' && r.status !== ui.roomStatus) return false;
      if (ui.roomFloor !== 'all' && String(r.floor) !== String(ui.roomFloor)) return false;
      if (ui.roomType !== 'all' && r.typeId !== ui.roomType) return false;
      if (q) {
        const g = roomGuest(r.no);
        if (!(r.no.includes(q) || (g && g.guest.includes(q)))) return false;
      }
      return true;
    });
  }
  function roomTabsHTML(active) {
    const s = S();
    return `<div class="tabs">
      <button class="tab ${active === 'board' ? 'on' : ''}" data-act="room-tab" data-tab="board">房态看板<span class="cnt">${s.rooms.length}</span></button>
      <button class="tab ${active === 'handover' ? 'on' : ''}" data-act="room-tab" data-tab="handover">交接班表<span class="cnt">${(s.handovers || []).length}</span></button>
      <button class="tab ${active === 'lost' ? 'on' : ''}" data-act="room-tab" data-tab="lost">失物管理<span class="cnt">${(s.lostItems || []).length}</span></button>
    </div>`;
  }
  function handoverHTML() {
    const s = S();
    const list = (s.handovers || []).slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    return `<div class="card"><div class="card-head"><div><h3><span class="ci">${ico('clipboard', 16)}</span> 交接班记录</h3><div class="ch-sub">前台 / 收银班次交接，确保现金与未完成事项有据可查</div></div><button class="btn btn-primary btn-sm" data-act="handover-new">${ico('plus', 13)} 新增交接记录</button></div><div class="card-body">
      <div class="table-wrap"><table class="tbl"><thead><tr><th>日期 / 班次</th><th>交班人 → 接班人</th><th>交接时间</th><th class="right">现金交接</th><th>交接事项</th><th>状态</th></tr></thead><tbody>
        ${list.map((h) => `<tr><td><span class="strong">${shortDate(h.date)}</span><span class="sub">${esc(h.shift)}</span></td><td>${esc(h.from)} → ${esc(h.to)}</td><td>${esc(h.time)}</td><td class="right money">${money(h.cash, 2)}</td><td style="max-width:360px">${esc(h.summary)}</td><td>${h.status === '已交接' ? '<span class="chip chip-green"><i></i>已交接</span>' : '<span class="chip chip-amber"><i></i>待交接</span>'}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="callout mt12">${ico('info', 15)}<span>交接班记录会同步写入操作日志；现金交接金额与收银台「今日已收」相互核对。</span></div>
    </div></div>`;
  }
  function lostHTML() {
    const s = S();
    const list = (s.lostItems || []).slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    return `<div class="card"><div class="card-head"><div><h3><span class="ci">${ico('search', 16)}</span> 失物管理</h3><div class="ch-sub">客房拾获物品登记、保管与认领归还</div></div><button class="btn btn-primary btn-sm" data-act="lost-new">${ico('plus', 13)} 登记失物</button></div><div class="card-body">
      <div class="table-wrap"><table class="tbl"><thead><tr><th>拾获日期</th><th>房间</th><th>物品</th><th>拾获人</th><th>保管人</th><th>状态</th><th>备注</th><th class="right">操作</th></tr></thead><tbody>
        ${list.map((x) => `<tr><td>${shortDate(x.date)}</td><td><span class="room-strong" style="font-size:13px">${esc(x.room)}</span></td><td><span class="strong">${esc(x.item)}</span></td><td>${esc(x.foundBy)}</td><td>${esc(x.keeper)}</td><td>${x.status === '待认领' ? '<span class="chip chip-amber"><i></i>待认领</span>' : '<span class="chip chip-green"><i></i>已归还</span>'}</td><td class="muted">${esc(x.note || '—')}</td><td class="right">${x.status === '待认领' ? `<button class="btn btn-sm btn-ghost" data-act="lost-return" data-id="${x.id}">标记已归还</button>` : '—'}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="callout mt12">${ico('info', 15)}<span>失物登记后请妥善保管；客人认领时在系统中标记「已归还」，并核验身份信息。</span></div>
    </div></div>`;
  }
  function vRooms() {
    const s = S(), ui = U();
    const activeTab = ui.roomTab || 'board';
    if (activeTab === 'handover' || activeTab === 'lost') {
      return `${PMS.pageHead('房态管理', `房务运营 · ${activeTab === 'handover' ? '交接班表' : '失物管理'}`, `<button class="btn btn-ghost" data-act="room-tab" data-tab="board">${ico('arrowLeft', 15)} 返回房态看板</button>`)}${roomTabsHTML(activeTab)}${activeTab === 'handover' ? handoverHTML() : lostHTML()}`;
    }
    const counts = {};
    Object.keys(ROOM_STATUS).forEach((k) => { counts[k] = s.rooms.filter((r) => r.status === k).length; });
    const list = filteredRooms();
    const statDefs = [['vacant_clean', '空净', '#2e9c75'], ['vacant_dirty', '空脏', '#d29635'], ['occupied_clean', '住净', '#2f6fd8'], ['occupied_dirty', '住脏', '#c65b44'], ['maintenance', '维修', '#7c68cf'], ['blocked', '锁定', '#7c8998']];
    const floors = [...new Set(s.rooms.map((r) => r.floor))].sort((a, b) => a - b);
    const sel = ui.selected || [];
    return `
    ${PMS.pageHead('房态管理', `实时房态 · 营业日 ${s.today} ${PMS.util.weekday(s.today)} · 共 ${s.rooms.length} 间客房`, `
      <button class="btn btn-ghost" data-act="room-export">${ico('download', 15)} 导出房态</button>
      <button class="btn ${ui.batch ? 'btn-gold' : 'btn-ghost'}" data-act="room-batch-toggle">${ico(ui.batch ? 'check' : 'filter', 15)} ${ui.batch ? '退出批量操作' : '批量操作'}</button>
      <button class="btn btn-primary" data-act="new-order">${ico('plus', 15)} 新增预订</button>`)}
    ${roomTabsHTML('board')}
    <div class="room-stats">
      ${statDefs.map(([key, label, color]) => `<button class="rstat ${ui.roomStatus === key ? 'on' : ''}" data-act="room-filter" data-status="${key}"><span class="rs-dot" style="background:${color}"></span><span class="rs-main"><span class="rs-label">${label}</span><span class="rs-val">${counts[key]}<small> 间</small></span></span></button>`).join('')}
    </div>
    <div class="card">
      <div class="card-body" style="padding-top:16px">
        <div class="toolbar">
          <span class="input-icon">${ico('search', 14)}<input id="room-search" type="text" placeholder="搜索房号 / 在住客人…" value="${esc(ui.roomQ)}" data-input="room-q"></span>
          <select class="select" data-change="room-floor" aria-label="楼层"><option value="all">全部楼层</option>${floors.map((f) => `<option value="${f}" ${String(ui.roomFloor) === String(f) ? 'selected' : ''}>${f}F</option>`).join('')}</select>
          <select class="select" data-change="room-type" aria-label="房型"><option value="all">全部房型</option>${s.roomTypes.map((t) => `<option value="${t.id}" ${ui.roomType === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
          ${ui.roomStatus !== 'all' ? `<button class="btn btn-sm btn-soft" data-act="room-filter" data-status="${ui.roomStatus}">${ROOM_STATUS[ui.roomStatus].label} ×</button>` : ''}
          <span class="spacer"></span>
          <span class="muted small">显示 ${list.length} / ${s.rooms.length} 间</span>
          <span class="legend-row" style="margin-left:8px"><span><i style="background:#2e9c75"></i>空净</span><span><i style="background:#d69632"></i>空脏</span><span><i style="background:#2f6fd8"></i>住净</span><span><i style="background:#c65b44"></i>住脏</span><span><i style="background:#7c68cf"></i>维修</span><span><i style="background:#7c8998"></i>锁定</span></span>
        </div>
        ${ui.batch ? `<div class="callout blue mb12">${ico('checkCircle', 15)}<span>批量操作已开启：点击房间卡片进行选择，然后使用下方操作条批量置净、置脏或设为维修。</span></div>` : ''}
        ${list.length ? `<div class="room-grid">${list.map((r) => {
          const g = roomGuest(r.no); const t = roomType(r.typeId); const on = sel.includes(r.no);
          return `<button class="room-card ${r.status} ${on ? 'selected' : ''}" data-act="${ui.batch ? 'room-toggle' : 'room-open'}" data-no="${r.no}">
            ${ui.batch ? `<span class="rc-check">${on ? ico('check', 12) : ''}</span>` : ''}
            <div class="rc-top"><span class="rc-no">${r.no}</span>${ui.batch ? '' : `<span class="rc-chip">${ROOM_STATUS[r.status].label}</span>`}</div>
            <div class="rc-type">${esc(t.name)}</div>
            <div class="rc-guest">${g ? esc(g.guest) + ' · ' + shortDate(g.checkOut) + ' 离' : (r.status === 'maintenance' ? '设备检修中，暂不可售' : r.status === 'blocked' ? '房间已锁定，暂不可售' : '当前空置，可安排入住')}</div>
            <div class="rc-foot"><span>${ui.batch ? ROOM_STATUS[r.status].label : money(t.price) + ' / 晚'}</span><span>${g ? esc(g.channel) : (r.status === 'vacant_dirty' ? '待清扫' : r.status === 'vacant_clean' ? '可售' : '停用')}</span></div>
          </button>`;
        }).join('')}</div>` : emptyState('bed', '没有符合条件的房间', '可以调整筛选条件或清空搜索关键词后重试。')}
      </div>
    </div>
    ${ui.batch ? `<div class="batch-bar"><span class="bb-txt">已选择<b>${sel.length}</b>间客房</span><button class="btn btn-sm btn-ghost" data-act="room-batch" data-op="clean">置净</button><button class="btn btn-sm btn-ghost" data-act="room-batch" data-op="dirty">置脏</button><button class="btn btn-sm btn-ghost" data-act="room-batch" data-op="maint">设为维修</button><button class="btn btn-sm btn-ghost" data-act="room-batch" data-op="cancel">取消选择</button></div>` : ''}`;
  }
  PMS.views.rooms = vRooms;

  PMS.acts['room-filter'] = (el) => {
    const k = el.dataset.status;
    U().roomStatus = U().roomStatus === k ? 'all' : k;
    PMS.render();
  };
  PMS.acts['room-batch-toggle'] = () => { U().batch = !U().batch; U().selected = []; PMS.render(); };
  PMS.acts['room-toggle'] = (el) => {
    const no = el.dataset.no; const arr = U().selected;
    const i = arr.indexOf(no); if (i >= 0) arr.splice(i, 1); else arr.push(no);
    PMS.render();
  };
  PMS.acts['room-batch'] = (el) => {
    const op = el.dataset.op, s = S(), sel = U().selected || [];
    if (op === 'cancel') { U().selected = []; PMS.render(); return; }
    if (!sel.length) { toast('请先选择房间', 'warn'); return; }
    let changed = 0;
    sel.forEach((no) => {
      const r = s.rooms.find((x) => x.no === no); if (!r) return;
      if (op === 'clean') {
        if (r.status === 'vacant_dirty') { r.status = 'vacant_clean'; changed += 1; }
        else if (r.status === 'occupied_dirty') { r.status = 'occupied_clean'; changed += 1; }
      } else if (op === 'dirty') {
        if (r.status === 'vacant_clean') { r.status = 'vacant_dirty'; changed += 1; }
        else if (r.status === 'occupied_clean') { r.status = 'occupied_dirty'; changed += 1; }
      } else if (op === 'maint') {
        if (r.status === 'vacant_clean' || r.status === 'vacant_dirty') { r.status = 'maintenance'; changed += 1; }
      }
    });
    U().selected = [];
    if (changed) { logAction('房态管理', `批量${op === 'clean' ? '置净' : op === 'dirty' ? '置脏' : '设为维修'} ${changed} 间客房`); PMS.save(); toast(`已更新 ${changed} 间客房房态`); }
    else toast('所选房间不适合该操作，未作变更', 'warn');
    PMS.render();
  };
  PMS.acts['room-export'] = () => { toast('房态清单已导出（演示）'); };
  PMS.acts['room-tab'] = (el) => { U().roomTab = el.dataset.tab; U().selected = []; U().batch = false; PMS.render(); };
  PMS.acts['handover-new'] = () => {
    modal(`<form data-form="new-handover"><div class="callout blue mb12">${ico('clipboard', 15)}<span>新增一条交接班记录，记录本班次的现金与待跟进事项。</span></div>
      <div class="form-row"><label class="field"><span>班次</span><select name="shift"><option>早班 07:00–15:00</option><option>中班 15:00–23:00</option><option>晚班 23:00–07:00</option></select></label><label class="field"><span>现金交接（元）</span><input type="number" name="cash" min="0" step="0.01" value="0"></label></div>
      <div class="form-row"><label class="field"><span>交班人</span><input type="text" name="from" value="${esc(S().session.user.name)}"></label><label class="field"><span>接班人</span><input type="text" name="to" placeholder="请输入接班人姓名"></label></div>
      <label class="field"><span>交接事项 <em style="color:#c05a4d">*</em></span><textarea name="summary" placeholder="如：待接单、预抵未到、维修房、客人特殊需求等" required></textarea></label>
      <div class="form-err" id="ho-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 保存交接记录</button></div></form>`, { title: '新增交接班记录', size: 'modal-md' });
  };
  PMS.forms['new-handover'] = (f) => {
    const err = document.getElementById('ho-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    if (!f.to.value.trim()) return fail('请输入接班人姓名');
    if (!f.summary.value.trim()) return fail('请填写交接事项');
    const s = S(); s.handovers = s.handovers || [];
    s.handovers.push({ id: 'ho' + Date.now(), date: s.today, shift: f.shift.value, from: f.from.value.trim() || s.session.user.name, to: f.to.value.trim(), time: hourNow(), cash: Number(f.cash.value) || 0, summary: f.summary.value.trim(), status: '已交接' });
    logAction('房态管理', `新增交接班记录（${f.shift.value}，${f.from.value.trim() || s.session.user.name} → ${f.to.value.trim()}）`); PMS.save(); closeModal(); U().roomTab = 'handover'; toast('交接班记录已保存'); PMS.render();
  };
  PMS.acts['lost-new'] = () => {
    modal(`<form data-form="new-lost"><div class="callout blue mb12">${ico('search', 15)}<span>登记客房拾获的物品，便于后续认领与归还。</span></div>
      <div class="form-row"><label class="field"><span>房间号 <em style="color:#c05a4d">*</em></span><input type="text" name="room" placeholder="如 205" required></label><label class="field"><span>物品名称 <em style="color:#c05a4d">*</em></span><input type="text" name="item" placeholder="如 黑色折叠雨伞" required></label></div>
      <div class="form-row"><label class="field"><span>拾获人</span><input type="text" name="foundBy" value="周航"></label><label class="field"><span>保管人</span><input type="text" name="keeper" value="${esc(S().session.user.name)}"></label></div>
      <label class="field"><span>备注</span><input type="text" name="note" placeholder="如 客房清扫时在床头柜拾获"></label>
      <div class="form-err" id="li-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 登记失物</button></div></form>`, { title: '登记失物', size: 'modal-md' });
  };
  PMS.forms['new-lost'] = (f) => {
    const err = document.getElementById('li-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    if (!f.room.value.trim()) return fail('请输入房间号');
    if (!f.item.value.trim()) return fail('请输入物品名称');
    const s = S(); s.lostItems = s.lostItems || [];
    s.lostItems.push({ id: 'li' + Date.now(), date: s.today, room: f.room.value.trim(), item: f.item.value.trim(), foundBy: f.foundBy.value.trim() || '周航', keeper: f.keeper.value.trim() || s.session.user.name, status: '待认领', note: f.note.value.trim() });
    logAction('房态管理', `登记失物「${f.item.value.trim()}」（${f.room.value.trim()} 房）`); PMS.save(); closeModal(); U().roomTab = 'lost'; toast('失物已登记'); PMS.render();
  };
  PMS.acts['lost-return'] = (el) => {
    const x = (S().lostItems || []).find((i) => i.id === el.dataset.id); if (!x) return;
    x.status = '已归还'; logAction('房态管理', `失物「${x.item}」（${x.room} 房）已归还客人`); PMS.save(); toast(`失物「${x.item}」已标记归还`); PMS.render();
  };
  PMS.changes['room-floor'] = (el) => { U().roomFloor = el.value; PMS.render(); };
  PMS.changes['room-type'] = (el) => { U().roomType = el.value; PMS.render(); };
  PMS.changes['room-q'] = (el) => { U().roomQ = el.value; };
  PMS.changes['room-q-input'] = () => {};
  PMS.acts['room-q'] = () => {};
  PMS.changes['room-q'] = (el) => { U().roomQ = el.value; };
  // 输入事件（实时搜索）
  PMS.ui.roomQ = PMS.ui.roomQ || '';
  PMS.changes['__noop'] = () => {};
  PMS.acts['room-open'] = (el) => PMS.openRoomDrawer(el.dataset.no);

  PMS.openRoomDrawer = function (no) {
    const s = S(); const r = s.rooms.find((x) => x.no === no); if (!r) return;
    const t = roomType(r.typeId); const res = roomGuest(no);
    let body = '';
    if (res) {
      body += `<div class="dr-section"><h4>在住客人</h4>
        <div class="flex aic gap8"><span class="avatar">${esc(initials(res.guest))}</span><div><b style="font-size:13px;color:#1b2e42">${esc(res.guest)}</b><div class="small muted">${maskPhone(res.phone)} · ${esc(res.channel)} · ${esc(res.level)}</div></div></div>
        <div class="dr-kv" style="margin-top:11px">
          <div><small>入住 / 离店</small><b>${shortDate(res.checkIn)} → ${shortDate(res.checkOut)}（${res.nights} 晚）</b></div>
          <div><small>订单号</small><b>${res.code}</b></div>
          <div><small>已收 / 未结</small><b>${money(res.paid, 2)} / <span style="color:${res.balance > 0 ? '#b64b40' : '#1d8a5d'}">${money(res.balance, 2)}</span></b></div>
          <div><small>备注</small><b>${esc(res.note || '—')}</b></div>
        </div></div>
        <div class="dr-section"><h4>账单摘要</h4><div class="dr-rows">
          <div class="dr-row"><span class="lbl">${ico('bed', 14)} 房费（${res.nights} 晚 × ${money(t.price)}）</span><span class="amt">${money(res.roomCharge, 2)}</span></div>
          <div class="dr-row"><span class="lbl">${ico('coffee', 14)} 其他消费</span><span class="amt">${money(res.total - res.roomCharge, 2)}</span></div>
          <div class="dr-row"><span class="lbl">已收款</span><span class="amt pos">− ${money(res.paid, 2)}</span></div>
          <div class="dr-row total"><span>未结余额</span><span class="amt">${money(res.balance, 2)}</span></div>
        </div></div>
        <div class="dr-actions"><button class="btn btn-primary" data-act="room-folio" data-id="${res.id}">查看账单</button><button class="btn btn-gold" data-act="checkout-open" data-id="${res.id}">办理退房</button><button class="btn btn-ghost" data-act="room-clean" data-no="${r.no}" data-to="${r.status === 'occupied_clean' ? 'occupied_dirty' : 'occupied_clean'}">${r.status === 'occupied_clean' ? '标记住脏' : '标记住净'}</button></div>
        <div class="dr-note">${ico('info', 13)} 退房后房间会自动置为「空脏」并进入待清扫队列；确认账单无误后再办理退房。</div>`;
    } else {
      body += `<div class="dr-section"><h4>房间信息</h4><div class="dr-kv">
          <div><small>房型</small><b>${esc(t.name)}</b></div><div><small>楼层</small><b>${r.floor}F</b></div>
          <div><small>面积</small><b>${esc(t.size)}</b></div><div><small>床型</small><b>${esc(t.bed)}</b></div>
          <div><small>门市价</small><b>${money(t.price)} / 晚</b></div><div><small>周末价</small><b>${money(t.weekend)} / 晚</b></div>
        </div><p class="small muted" style="margin-top:10px;line-height:1.7">${esc(t.desc)}</p></div>
        <div class="callout ${r.status === 'maintenance' ? 'red' : r.status === 'blocked' ? '' : 'green'}">${ico('info', 15)}<span>${r.status === 'vacant_clean' ? '该房间当前空净，可直接办理散客入住。' : r.status === 'vacant_dirty' ? '该房间为「空脏」，清扫完成并置净后方可安排客人入住。' : r.status === 'maintenance' ? '该房间正在维修，恢复可售后才能安排入住。' : '该房间已被锁定，解锁后可恢复可售状态。'}</span></div>`;
      let acts = '';
      if (r.status === 'vacant_clean') acts = `<button class="btn btn-primary" data-act="room-walkin" data-no="${r.no}">${ico('key', 15)} 办理入住</button><button class="btn btn-ghost" data-act="room-clean" data-no="${r.no}" data-to="vacant_dirty">置脏</button><button class="btn btn-ghost" data-act="room-maint" data-no="${r.no}">设为维修</button><button class="btn btn-ghost" data-act="room-block" data-no="${r.no}">锁定</button>`;
      else if (r.status === 'vacant_dirty') acts = `<button class="btn btn-gold" data-act="room-clean" data-no="${r.no}" data-to="vacant_clean">${ico('check', 15)} 置净</button><button class="btn btn-ghost" data-act="room-maint" data-no="${r.no}">设为维修</button><button class="btn btn-ghost" data-act="room-block" data-no="${r.no}">锁定</button>`;
      else if (r.status === 'maintenance') acts = `<button class="btn btn-primary" data-act="room-maint" data-no="${r.no}">恢复可售</button>`;
      else if (r.status === 'blocked') acts = `<button class="btn btn-primary" data-act="room-block" data-no="${r.no}">解除锁定</button>`;
      body += `<div class="dr-actions">${acts}</div>`;
    }
    drawer(`<div class="dr-head"><div class="rc-big">${r.no}</div><div><h2>${r.no} 房 ${roomStatusChip(r.status)}</h2><div class="dr-sub">${esc(t.name)} · ${r.floor}F · ${money(t.price)} / 晚</div></div></div>${body}`);
  };
  PMS.acts['room-clean'] = (el) => {
    const r = S().rooms.find((x) => x.no === el.dataset.no); if (!r) return;
    r.status = el.dataset.to; logAction('房态管理', `将 ${r.no} 房${r.status === 'vacant_clean' || r.status === 'occupied_clean' ? '置净' : '置脏'}`); PMS.save();
    toast(`${r.no} 房已${r.status === 'vacant_clean' || r.status === 'occupied_clean' ? '置净' : '置脏'}`); PMS.render(); PMS.openRoomDrawer(r.no);
  };
  PMS.acts['room-maint'] = (el) => {
    const r = S().rooms.find((x) => x.no === el.dataset.no); if (!r) return;
    if (r.status === 'maintenance') { r.status = 'vacant_clean'; toast(`${r.no} 房已恢复可售`); }
    else { r.status = 'maintenance'; toast(`${r.no} 房已设为维修`); }
    logAction('房态管理', `${r.no} 房状态变更为「${ROOM_STATUS[r.status].label}」`); PMS.save(); PMS.render(); PMS.openRoomDrawer(r.no);
  };
  PMS.acts['room-block'] = (el) => {
    const r = S().rooms.find((x) => x.no === el.dataset.no); if (!r) return;
    if (r.status === 'blocked') { r.status = 'vacant_clean'; toast(`${r.no} 房已解除锁定`); }
    else { r.status = 'blocked'; toast(`${r.no} 房已锁定`); }
    logAction('房态管理', `${r.no} 房状态变更为「${ROOM_STATUS[r.status].label}」`); PMS.save(); PMS.render(); PMS.openRoomDrawer(r.no);
  };
  PMS.acts['room-folio'] = (el) => { closeDrawer(); PMS.go('cashier'); PMS.pendingOpen = { type: 'folio', id: el.dataset.id }; if (PMS.currentRoute() === 'cashier') PMS.render(); };
  PMS.acts['room-walkin'] = (el) => openWalkin(el.dataset.no);

  // 实时搜索输入（房态）
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'room-search') { U().roomQ = e.target.value; debouncedFocusRender('room-search'); }
    if (e.target && e.target.id === 'order-search') { U().orderQ = e.target.value; debouncedFocusRender('order-search'); }
    if (e.target && e.target.id === 'fd-search') { U().fdQ = e.target.value; debouncedFocusRender('fd-search'); }
  });

  /* ================= 订单管理 ================= */
  const ORDER_TABS = [['all', '全部'], ['pending', '待接单'], ['unassigned', '待分房'], ['confirmed', '已排房'], ['in_house', '在住'], ['checked_out', '已离店'], ['cancelled', '已取消']];
  function orderList() {
    const ui = U(), q = (ui.orderQ || '').trim().toLowerCase();
    return S().reservations.filter((r) => {
      if (ui.orderStatus !== 'all' && r.status !== ui.orderStatus) return false;
      if (ui.orderChannel !== 'all' && r.channel !== ui.orderChannel) return false;
      if (q && !(r.guest.toLowerCase().includes(q) || r.code.toLowerCase().includes(q) || r.phone.includes(q))) return false;
      return true;
    }).sort((a, b) => (a.checkIn < b.checkIn ? -1 : a.checkIn > b.checkIn ? 1 : 0));
  }
  function orderActionBtn(r, sm) {
    if (r.status === 'pending') return `<button class="btn btn-sm btn-gold" data-act="order-accept" data-id="${r.id}">接单</button>`;
    if (r.status === 'unassigned' || r.status === 'confirmed') return `<button class="btn btn-sm btn-primary" data-act="checkin-open" data-id="${r.id}">办理入住</button>`;
    if (r.status === 'in_house') return `<button class="btn btn-sm btn-ghost" data-act="room-folio" data-id="${r.id}">查看账单</button>`;
    return `<button class="btn btn-sm btn-ghost" data-act="order-open" data-id="${r.id}">详情</button>`;
  }
  function vOrders() {
    const s = S(), ui = U();
    const counts = { all: s.reservations.length };
    Object.keys(ORDER_STATUS).forEach((k) => { counts[k] = s.reservations.filter((r) => r.status === k).length; });
    const list = orderList();
    const channels = [...new Set(s.reservations.map((r) => r.channel))];
    return `
    ${PMS.pageHead('订单管理', '预订订单 · 支持接单、排房、入住与取消全流程', `<button class="btn btn-ghost" data-act="order-export">${ico('download', 15)} 导出订单</button><button class="btn btn-primary" data-act="new-order">${ico('plus', 15)} 新增预订</button>`)}
    <div class="tabs">${ORDER_TABS.map(([k, label]) => `<button class="tab ${ui.orderStatus === k ? 'on' : ''}" data-act="order-tab" data-status="${k}">${label}<span class="cnt">${counts[k] || 0}</span></button>`).join('')}</div>
    <div class="card"><div class="card-body" style="padding-top:16px">
      <div class="toolbar">
        <span class="input-icon">${ico('search', 14)}<input id="order-search" type="text" placeholder="搜索客人 / 手机号 / 订单号…" value="${esc(ui.orderQ)}"></span>
        <select class="select" data-change="order-channel" aria-label="渠道"><option value="all">全部渠道</option>${channels.map((c) => `<option value="${c}" ${ui.orderChannel === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        ${ui.orderQ || ui.orderChannel !== 'all' || ui.orderStatus !== 'all' ? `<button class="btn btn-sm btn-soft" data-act="order-clear">清空筛选</button>` : ''}
        <span class="spacer"></span><span class="muted small">共 ${list.length} 条订单</span>
      </div>
      ${list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>订单 / 客人</th><th>渠道</th><th>房型 / 房间</th><th>入住 → 离店</th><th>时长</th><th class="right">订单金额</th><th>状态</th><th class="right">操作</th></tr></thead><tbody>
      ${list.map((r) => `<tr class="clickable" data-act="order-open" data-id="${r.id}">
        <td><div class="guest-cell"><span class="g-av">${esc(initials(r.guest))}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${r.code} · ${maskPhone(r.phone)}</span></div></div></td>
        <td><span class="tag-mini">${esc(r.channel)}</span></td>
        <td>${esc(roomTypeName(r.roomTypeId))}<span class="sub">${r.roomNo ? r.roomNo + ' 房' : '未排房'}</span></td>
        <td class="nowrap">${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}<span class="sub">${PMS.util.weekday(r.checkIn)} 入住</span></td>
        <td class="nowrap">${r.nights} 晚</td>
        <td class="right money">${money(r.total)}<span class="sub">${r.balance > 0 && r.status !== 'cancelled' ? '未结 ' + money(r.balance) : '—'}</span></td>
        <td>${statusChip(r.status)}</td>
        <td class="right nowrap">${orderActionBtn(r)}</td>
      </tr>`).join('')}
      </tbody></table></div>` : emptyState('clipboard', '没有符合条件的订单', '可以调整筛选条件，或点击「新增预订」创建订单。')}
    </div></div>`;
  }
  PMS.views.orders = vOrders;
  PMS.acts['order-tab'] = (el) => { U().orderStatus = el.dataset.status; PMS.render(); };
  PMS.acts['order-clear'] = () => { U().orderStatus = 'all'; U().orderQ = ''; U().orderChannel = 'all'; PMS.render(); };
  PMS.acts['order-channel'] = (el) => { U().orderChannel = el.value; PMS.render(); };
  PMS.acts['order-export'] = () => toast('订单列表已导出（演示）');
  PMS.acts['order-open'] = (el) => PMS.openOrderDrawer(el.dataset.id);

  function orderDrawerHTML(r) {
    const s = S();
    const t = roomType(r.roomTypeId);
    const acts = [];
    if (r.status === 'pending') acts.push(`<button class="btn btn-gold" data-act="order-accept" data-id="${r.id}">${ico('check', 15)} 接单</button>`);
    if (r.status === 'unassigned' || r.status === 'confirmed') acts.push(`<button class="btn btn-ghost" data-act="order-assign" data-id="${r.id}">${ico('bed', 15)} ${r.roomNo ? '更换房间' : '排房'}</button>`, `<button class="btn btn-primary" data-act="checkin-open" data-id="${r.id}">${ico('key', 15)} 办理入住</button>`);
    if (r.status === 'in_house') acts.push(`<button class="btn btn-primary" data-act="room-folio" data-id="${r.id}">查看账单</button>`, `<button class="btn btn-gold" data-act="checkout-open" data-id="${r.id}">办理退房</button>`);
    if (r.status === 'checked_out') acts.push(`<button class="btn btn-primary" data-act="room-folio" data-id="${r.id}">查看账单</button>`);
    if (['pending', 'unassigned', 'confirmed'].includes(r.status)) acts.push(`<button class="btn btn-ghost" data-act="order-cancel" data-id="${r.id}">取消预订</button>`);
    return `<div class="dr-head"><span class="rc-big">${esc(initials(r.guest))}</span><div><h2>${esc(r.guest)} ${statusChip(r.status)}</h2><div class="dr-sub">${r.code} · ${esc(r.channel)} · 下单 ${esc(r.createdAt)}</div></div></div>
      <div class="dr-section"><h4>预订信息</h4><div class="dr-kv">
        <div><small>入住 → 离店</small><b>${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}（${r.nights} 晚）</b></div>
        <div><small>房型</small><b>${esc(t.name)} · ${money(t.price)}/晚</b></div>
        <div><small>房间</small><b>${r.roomNo ? r.roomNo + ' 房' : '未排房'}</b></div>
        <div><small>入住人数</small><b>${r.adults} 成人${r.children ? ' · ' + r.children + ' 儿童' : ''}</b></div>
        <div><small>客人手机</small><b>${maskPhone(r.phone)}</b></div>
        <div><small>客源等级</small><b>${esc(r.level)}</b></div>
      </div>${r.note ? `<div class="dr-note">${ico('info', 13)} 备注：${esc(r.note)}</div>` : ''}</div>
      <div class="dr-section"><h4>费用概况</h4><div class="dr-rows">
        <div class="dr-row"><span class="lbl">房费（${r.nights} 晚 × ${money(t.price)}）</span><span class="amt">${money(r.roomCharge, 2)}</span></div>
        <div class="dr-row"><span class="lbl">其他消费</span><span class="amt">${money(r.total - r.roomCharge, 2)}</span></div>
        <div class="dr-row"><span class="lbl">已收款</span><span class="amt pos">− ${money(r.paid, 2)}</span></div>
        <div class="dr-row total"><span>${r.status === 'cancelled' ? '订单金额' : '未结余额'}</span><span class="amt">${money(r.status === 'cancelled' ? r.total : r.balance, 2)}</span></div>
      </div></div>
      <div class="dr-actions">${acts.join('')}</div>
      ${r.status === 'cancelled' ? `<div class="dr-note">该订单已取消，房间已释放。</div>` : ''}
      ${r.status === 'pending' ? `<div class="dr-note">${ico('info', 13)} 接单后订单进入「待分房」，请为客人分配合适的空净房。</div>` : ''}`;
  }
  PMS.openOrderDrawer = function (id) {
    const r = S().reservations.find((x) => x.id === id); if (!r) return;
    drawer(orderDrawerHTML(r));
  };
  PMS.acts['order-accept'] = (el) => {
    const r = S().reservations.find((x) => x.id === el.dataset.id); if (!r) return;
    r.status = 'unassigned'; logAction('订单管理', `接单 ${r.code}（${r.channel} · ${r.guest}）`); PMS.save();
    toast(`已接单：${r.guest}，请为客人排房`); PMS.render(); PMS.openOrderDrawer(r.id);
  };
  PMS.acts['order-cancel'] = (el) => {
    const r = S().reservations.find((x) => x.id === el.dataset.id); if (!r) return;
    confirmDialog({ head: '取消预订', title: `确认取消 ${r.guest} 的订单？`, text: `订单 ${r.code}（${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}）取消后不可恢复，房间将被释放。`, okText: '确认取消', danger: true, onOk: () => {
      r.status = 'cancelled'; logAction('订单管理', `取消订单 ${r.code}（${r.guest}）`); PMS.save(); closeDrawer(); toast('订单已取消'); PMS.render();
    } });
  };
  PMS.acts['order-assign'] = (el) => openAssign(el.dataset.id);
  function openAssign(id) {
    const r = S().reservations.find((x) => x.id === id); if (!r) return;
    const typeRooms = S().rooms.filter((x) => x.typeId === r.roomTypeId && (x.status === 'vacant_clean' || x.no === r.roomNo));
    if (!typeRooms.length) { toast('该房型暂无空净房，请先处理房态', 'warn'); return; }
    modal(`<form data-form="assign-room"><input type="hidden" name="id" value="${r.id}">
      <div class="callout blue mb12">${ico('info', 15)}<span>为 <b>${esc(r.guest)}</b> 分配 <b>${esc(roomTypeName(r.roomTypeId))}</b> 房间（${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}）</span></div>
      <label class="field"><span>选择房间</span><select name="roomNo" required>${typeRooms.map((x) => `<option value="${x.no}" ${r.roomNo === x.no ? 'selected' : ''}>${x.no} 房 · ${x.floor}F</option>`).join('')}</select><div class="form-hint">仅显示该房型的空净房；排房后订单状态变为「已排房」。</div></label>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">确认排房</button></div></form>`, { title: '排房 · ' + r.guest });
  }
  PMS.forms['assign-room'] = (f) => {
    const r = S().reservations.find((x) => x.id === f.id.value); if (!r) return;
    const no = f.roomNo.value; r.roomNo = no; r.status = 'confirmed';
    logAction('订单管理', `为 ${r.guest}（${r.code}）排房 ${no}`); PMS.save(); closeModal(); toast(`已为 ${r.guest} 排房 ${no}`); PMS.render(); PMS.openOrderDrawer(r.id);
  };

  // 新增预订
  PMS.acts['new-order'] = () => openNewOrder();
  function openNewOrder() {
    const s = S();
    const srcs = s.sources.filter((x) => x.enabled).map((x) => x.name);
    const ci = s.today, co = dtAdd(s.today, 1);
    modal(`<form data-form="new-order">
      <div class="callout blue mb12">${ico('sparkles', 15)}<span>新预订默认为「待接单」，接单后可继续排房、办理入住。</span></div>
      <div class="form-row"><label class="field"><span>客人姓名 <em style="color:#c05a4d">*</em></span><input type="text" name="guest" placeholder="请输入客人姓名" required><div class="form-err" id="no-err" hidden></div></label>
      <label class="field"><span>手机号码 <em style="color:#c05a4d">*</em></span><input type="tel" name="phone" maxlength="11" placeholder="11 位手机号" required></label></div>
      <div class="form-row"><label class="field"><span>客源渠道</span><select name="channel">${srcs.map((x) => `<option ${x === '携程' ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="field"><span>房型 <em style="color:#c05a4d">*</em></span><select name="typeId">${s.roomTypes.map((t) => `<option value="${t.id}">${esc(t.name)} · ${money(t.price)}/晚</option>`).join('')}</select></label></div>
      <div class="form-row"><label class="field"><span>入住日期</span><input type="date" name="checkIn" value="${ci}" min="${s.today}"></label><label class="field"><span>离店日期</span><input type="date" name="checkOut" value="${co}" min="${dtAdd(s.today, 1)}"></label></div>
      <label class="field"><span>备注</span><input type="text" name="note" placeholder="如：高楼层无烟房 / 需要加床"></label>
      <div class="form-hint" style="margin-bottom:6px">提交后系统将按所选房型的门市价自动计算房费，可在订单详情中继续接单、排房。</div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 创建预订</button></div>
    </form>`, { title: '新增预订', size: 'modal-md' });
    setTimeout(() => { const g = document.querySelector('form[data-form="new-order"] input[name=guest]'); if (g) g.focus(); }, 80);
  }
  function makeReservation(o) {
    const s = S(); const t = roomType(o.typeId); const n = PMS.util.nights(o.checkIn, o.checkOut);
    const roomCharge = t.price * n;
    const res = {
      id: 'res' + Date.now() + Math.floor(Math.random() * 99), code: 'YQ-' + o.checkIn.slice(5).replace('-', '') + '-' + String(s.reservations.length + 1).padStart(3, '0'),
      guest: o.guest, phone: o.phone, channel: o.channel, roomTypeId: o.typeId, roomNo: o.roomNo || null,
      checkIn: o.checkIn, checkOut: o.checkOut, nights: n, adults: o.adults == null ? 2 : o.adults, children: o.children || 0,
      status: o.status || 'pending', roomCharge, extras: o.extras || [],
      payments: o.payments || [], total: roomCharge + (o.extras || []).reduce((a, b) => a + b.amount, 0),
      paid: o.paid || 0, balance: 0, level: o.channel === '会员' ? '黑金会员' : o.channel === '协议' ? '协议客户' : '普通客人',
      note: o.note || '', createdAt: s.today + ' ' + hourNow(), checkedOutAt: null
    };
    res.paid = res.payments.reduce((a, b) => a + b.amount, 0);
    res.balance = res.total - res.paid;
    s.reservations.push(res);
    return res;
  }
  PMS.makeReservation = makeReservation;
  PMS.forms['new-order'] = (f) => {
    const guest = f.guest.value.trim(), phone = f.phone.value.trim();
    const err = document.getElementById('no-err');
    const fail = (m) => { err.textContent = m; err.hidden = false; };
    if (!guest) return fail('请输入客人姓名');
    if (!/^1\d{10}$/.test(phone)) return fail('请输入正确的 11 位手机号');
    if (f.checkOut.value <= f.checkIn.value) return fail('离店日期必须晚于入住日期');
    if (f.checkIn.value < S().today) return fail('入住日期不能早于今天');
    const res = makeReservation({ guest, phone, channel: f.channel.value, typeId: f.typeId.value, checkIn: f.checkIn.value, checkOut: f.checkOut.value, status: 'pending', note: f.note.value.trim() });
    logAction('订单管理', `新增预订 ${res.code}（${res.channel} · ${guest}）`); PMS.save(); closeModal(); toast(`预订已创建：${guest}（${res.code}）`);
    U().orderStatus = 'all'; U().orderQ = ''; U().orderChannel = 'all';
    PMS.pendingOpen = { type: 'res', id: res.id };
    if (PMS.currentRoute() === 'orders') PMS.render(); else PMS.go('orders');
  };

  /* ================= 前台接待 ================= */
  function vFrontdesk() {
    const s = S(), ui = U(); const q = (ui.fdQ || '').trim();
    const arrivals = s.reservations.filter((r) => r.checkIn === s.today && ['pending', 'unassigned', 'confirmed'].includes(r.status)).filter((r) => !q || r.guest.includes(q) || r.phone.includes(q) || (r.roomNo || '').includes(q));
    const inhouse = s.reservations.filter((r) => r.status === 'in_house').filter((r) => !q || r.guest.includes(q) || r.phone.includes(q) || (r.roomNo || '').includes(q)).sort((a, b) => (a.roomNo || '').localeCompare(b.roomNo || ''));
    const departs = s.reservations.filter((r) => r.status === 'in_house' && r.checkOut === s.today).filter((r) => !q || r.guest.includes(q) || r.phone.includes(q) || (r.roomNo || '').includes(q)).sort((a, b) => (a.roomNo || '').localeCompare(b.roomNo || ''));
    const tabs = [['arrivals', '今日预抵', arrivals.length, ico('arrowDown', 14)], ['inhouse', '在住客人', inhouse.length, ico('bed', 14)], ['departures', '今日预离', departs.length, ico('arrowUp', 14)]];
    const tab = ui.fdTab || 'arrivals';
    let table = '';
    if (tab === 'arrivals') {
      table = arrivals.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>客人</th><th>渠道</th><th>房型 / 房间</th><th>入住 → 离店</th><th>状态</th><th>操作</th></tr></thead><tbody>
        ${arrivals.map((r) => `<tr class="clickable" data-act="order-open" data-id="${r.id}">
          <td><div class="guest-cell"><span class="g-av">${esc(initials(r.guest))}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${maskPhone(r.phone)} · ${r.code}</span></div></div></td>
          <td><span class="tag-mini">${esc(r.channel)}</span></td>
          <td>${esc(roomTypeName(r.roomTypeId))}<span class="sub">${r.roomNo ? r.roomNo + ' 房（已排房）' : '尚未排房'}</span></td>
          <td class="nowrap">${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}<span class="sub">${r.nights} 晚</span></td>
          <td>${statusChip(r.status)}</td>
          <td class="nowrap">${r.status === 'pending' ? `<button class="btn btn-sm btn-gold" data-act="order-accept" data-id="${r.id}">接单</button> ` : ''}<button class="btn btn-sm btn-primary" data-act="checkin-open" data-id="${r.id}">办理入住</button></td>
        </tr>`).join('')}</tbody></table></div>` : emptyState('bell', '暂无符合条件的预抵客人', '');
    } else if (tab === 'inhouse') {
      table = inhouse.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>房间</th><th>客人</th><th>房型</th><th>入住 → 离店</th><th>剩余</th><th class="right">未结余额</th><th>操作</th></tr></thead><tbody>
        ${inhouse.map((r) => `<tr class="clickable" data-act="order-open" data-id="${r.id}">
          <td><span class="room-strong">${r.roomNo || '—'}</span></td>
          <td><div class="guest-cell"><span class="g-av">${esc(initials(r.guest))}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${maskPhone(r.phone)} · ${esc(r.channel)}</span></div></div></td>
          <td>${esc(roomTypeName(r.roomTypeId))}</td><td class="nowrap">${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}<span class="sub">${r.nights} 晚</span></td>
          <td>${r.checkOut === s.today ? '<span class="chip chip-amber"><i></i>今日预离</span>' : `${PMS.util.nights(s.today, r.checkOut)} 晚`}</td>
          <td class="right money ${r.balance > 0 ? 'red' : ''}">${money(r.balance, 2)}</td>
          <td class="nowrap"><button class="btn btn-sm btn-ghost" data-act="room-folio" data-id="${r.id}">查看账单</button> <button class="btn btn-sm btn-gold" data-act="checkout-open" data-id="${r.id}">退房</button></td>
        </tr>`).join('')}</tbody></table></div>` : emptyState('bed', '暂无在住客人', '');
    } else {
      table = departs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>房间</th><th>客人</th><th>房型</th><th>离店日期</th><th class="right">未结余额</th><th>操作</th></tr></thead><tbody>
        ${departs.map((r) => `<tr class="clickable" data-act="order-open" data-id="${r.id}">
          <td><span class="room-strong">${r.roomNo || '—'}</span></td>
          <td><div class="guest-cell"><span class="g-av">${esc(initials(r.guest))}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${maskPhone(r.phone)} · ${esc(r.channel)}</span></div></div></td>
          <td>${esc(roomTypeName(r.roomTypeId))}</td><td class="nowrap">${shortDate(r.checkOut)} ${PMS.util.weekday(r.checkOut)}<span class="sub">${r.nights} 晚</span></td>
          <td class="right money ${r.balance > 0 ? 'red' : ''}">${money(r.balance, 2)}</td>
          <td class="nowrap"><button class="btn btn-sm btn-ghost" data-act="room-folio" data-id="${r.id}">查看账单</button> <button class="btn btn-sm btn-gold" data-act="checkout-open" data-id="${r.id}">结账退房</button></td>
        </tr>`).join('')}</tbody></table></div>` : emptyState('key', '今日暂无预离客人', '');
    }
    return `
    ${PMS.pageHead('前台接待', '预抵接待 · 在住服务 · 预离退房', `<button class="btn btn-primary" data-act="new-order">${ico('plus', 15)} 新增预订</button>`)}
    <div class="grid-2e mb16">
      <div class="kpi" style="margin:0"><div class="kpi-top"><span>今日预抵客人</span><span class="kpi-ico">${ico('arrowDown', 15)}</span></div><div class="kpi-val">${S().reservations.filter((r) => r.checkIn === s.today && ['pending', 'unassigned', 'confirmed'].includes(r.status)).length}<small>位</small></div><div class="kpi-foot"><span>待接单 ${S().reservations.filter((r) => r.checkIn === s.today && r.status === 'pending').length} 位 · 待排房 ${S().reservations.filter((r) => r.checkIn === s.today && r.status === 'unassigned').length} 位</span><span class="delta-up">预抵</span></div></div>
      <div class="kpi" style="margin:0"><div class="kpi-top"><span>今日预离客人</span><span class="kpi-ico">${ico('arrowUp', 15)}</span></div><div class="kpi-val">${S().reservations.filter((r) => r.status === 'in_house' && r.checkOut === s.today).length}<small>位</small></div><div class="kpi-foot"><span>请提前核对账单并办理退房</span><span class="delta-down">预离</span></div></div>
    </div>
    <div class="card"><div class="card-body" style="padding-top:14px">
      <div class="toolbar">
        <div class="seg">${tabs.map(([k, label, cnt, ic]) => `<button class="${tab === k ? 'on' : ''}" data-act="fd-tab" data-tab="${k}">${ic} ${label} ${cnt}</button>`).join('')}</div>
        <span class="input-icon" style="margin-left:6px">${ico('search', 14)}<input id="fd-search" type="text" placeholder="搜索客人 / 手机号 / 房号…" value="${esc(ui.fdQ)}"></span>
        ${ui.fdQ ? `<button class="btn btn-sm btn-soft" data-act="fd-clear">清空</button>` : ''}
        <span class="spacer"></span><span class="muted small">营业日 ${s.today} ${PMS.util.weekday(s.today)}</span>
      </div>
      ${table}
    </div></div>`;
  }
  PMS.views.frontdesk = vFrontdesk;
  PMS.acts['fd-tab'] = (el) => { U().fdTab = el.dataset.tab; PMS.render(); };
  PMS.acts['fd-clear'] = () => { U().fdQ = ''; PMS.render(); };

  /* ================= 办理入住 ================= */
  PMS.acts['checkin-open'] = (el) => PMS.openCheckin(el.dataset.id);
  PMS.openCheckin = function (id) {
    const s = S(); const r = s.reservations.find((x) => x.id === id); if (!r) return;
    const t = roomType(r.roomTypeId);
    const rooms = s.rooms.filter((x) => x.typeId === r.roomTypeId && (x.status === 'vacant_clean' || x.no === r.roomNo));
    const methods = s.paymentMethods.filter((x) => x.enabled).map((x) => x.name);
    if (!rooms.length) {
      modal(`<div class="callout red">${ico('alert', 16)}<span>「${esc(t.name)}」当前没有空净房，无法办理入住。请先在「房态管理」中置净、恢复可售，或为客人更换房型。</span></div><div class="modal-foot"><button class="btn btn-ghost" data-act="close-modal">知道了</button></div>`, { title: '暂无可用房间', size: 'modal-sm' });
      return;
    }
    modal(`<form data-form="checkin"><input type="hidden" name="id" value="${r.id}">
      <div class="flex aic gap8 mb12"><span class="avatar">${esc(initials(r.guest))}</span><div><b style="font-size:14px;color:#1b2e42">${esc(r.guest)}</b><div class="small muted">${maskPhone(r.phone)} · ${esc(r.channel)} · ${esc(r.level)}</div></div><span class="chip chip-gold" style="margin-left:auto">${esc(t.name)}</span></div>
      <div class="callout blue mb12">${ico('info', 15)}<span>入住 ${shortDate(r.checkIn)} → 离店 ${shortDate(r.checkOut)}（${r.nights} 晚），房费 ${money(r.roomCharge)}。办理入住后房间状态将变为「住净」。</span></div>
      <div class="form-row"><label class="field"><span>分配房间</span><select name="roomNo" required>${rooms.map((x) => `<option value="${x.no}" ${r.roomNo === x.no ? 'selected' : ''}>${x.no} 房 · ${x.floor}F · ${esc(t.name)}</option>`).join('')}</select></label>
      <label class="field"><span>预收押金（元）</span><input type="number" name="deposit" min="0" step="50" value="500"></label></div>
      <div class="form-row"><label class="field"><span>押金支付方式</span><select name="method">${methods.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label>
      <label class="field"><span>入住备注</span><input type="text" name="remark" placeholder="如：客人预计 20:00 到店"></label></div>
      <div class="form-hint" style="margin-bottom:6px">押金将计入客人账单的已收款，退房时统一结算。</div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('key', 15)} 确认办理入住</button></div>
    </form>`, { title: '办理入住 · ' + r.guest, size: 'modal-md' });
  };
  PMS.forms['checkin'] = (f) => {
    const s = S(); const r = s.reservations.find((x) => x.id === f.id.value); if (!r) return;
    const no = f.roomNo.value; const room = s.rooms.find((x) => x.no === no); if (!room) return;
    const dep = Math.max(0, Number(f.deposit.value || 0));
    r.roomNo = no; r.status = 'in_house'; room.status = 'occupied_clean';
    if (dep > 0) {
      r.payments.push({ method: f.method.value, amount: dep, at: s.today + ' ' + hourNow() });
      r.paid = r.payments.reduce((a, b) => a + b.amount, 0); r.balance = r.total - r.paid;
    }
    if (f.remark.value.trim()) r.note = (r.note ? r.note + '；' : '') + '入住备注：' + f.remark.value.trim();
    logAction('前台接待', `为 ${r.guest} 办理入住，房间 ${no}，押金 ${money(dep)}`); PMS.save(); closeModal(); closeDrawer(); toast(`入住成功：${r.guest} → ${no} 房`); PMS.render();
  };

  /* ================= 办理退房 ================= */
  PMS.acts['checkout-open'] = (el) => openCheckout(el.dataset.id);
  function openCheckout(id) {
    const s = S(); const r = s.reservations.find((x) => x.id === id); if (!r) return;
    const room = s.rooms.find((x) => x.no === r.roomNo);
    const methods = s.paymentMethods.filter((x) => x.enabled).map((x) => x.name);
    const bal = Math.max(0, r.balance);
    modal(`<form data-form="checkout"><input type="hidden" name="id" value="${r.id}">
      <div class="flex aic gap8 mb12"><span class="avatar">${esc(initials(r.guest))}</span><div><b style="font-size:14px;color:#1b2e42">${esc(r.guest)}</b><div class="small muted">${r.roomNo || '—'} 房 · ${esc(roomTypeName(r.roomTypeId))} · ${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}</div></div></div>
      <div class="dr-rows" style="background:#fbf9f4;border:1px solid #f0ebe0;border-radius:11px;padding:8px 12px">
        <div class="dr-row"><span class="lbl">房费（${r.nights} 晚）</span><span class="amt">${money(r.roomCharge, 2)}</span></div>
        <div class="dr-row"><span class="lbl">其他消费</span><span class="amt">${money(r.total - r.roomCharge, 2)}</span></div>
        <div class="dr-row"><span class="lbl">已收款</span><span class="amt pos">− ${money(r.paid, 2)}</span></div>
        <div class="dr-row total"><span>未结余额</span><span class="amt">${money(bal, 2)}</span></div>
      </div>
      ${bal > 0 ? `<div class="form-row mt12"><label class="field"><span>本次收款（元）</span><input type="number" name="amount" min="${bal}" step="0.01" value="${bal}"></label><label class="field"><span>支付方式</span><select name="method">${methods.map((x) => `<option ${x === '微信支付' ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div><div class="form-hint" style="margin-bottom:6px">需要先结清全部余额才能办理退房。收款后将自动完成结账并释放房间。</div>` : `<div class="callout green mt12">${ico('checkCircle', 15)}<span>该账单已结清，可直接办理退房。退房后房间将自动置为「空脏」。</span></div>`}
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-gold" type="submit">${bal > 0 ? '收款并退房' : '确认办理退房'}</button></div>
    </form>`, { title: '办理退房 · ' + (r.roomNo || '') + ' 房', size: 'modal-md' });
  }
  PMS.forms['checkout'] = (f) => {
    const s = S(); const r = s.reservations.find((x) => x.id === f.id.value); if (!r) return;
    let bal = Math.max(0, r.balance);
    if (bal > 0) {
      const amt = Number(f.amount.value || 0);
      if (!(amt >= bal - 0.001)) { toast('收款金额不足，无法退房', 'err'); return; }
      r.payments.push({ method: f.method.value, amount: amt, at: s.today + ' ' + hourNow() });
      r.paid = r.payments.reduce((a, b) => a + b.amount, 0); r.balance = r.total - r.paid;
      logAction('收银账务', `为 ${r.roomNo || ''} 房 ${r.guest} 收款 ${money(amt, 2)}（${f.method.value}）`);
    }
    const room = s.rooms.find((x) => x.no === r.roomNo);
    r.status = 'checked_out'; r.checkedOutAt = s.today + ' ' + hourNow();
    if (room) { room.status = 'vacant_dirty'; }
    logAction('前台接待', `为 ${r.guest} 办理退房，${r.roomNo || ''} 房已置脏`); PMS.save(); closeModal(); closeDrawer(); toast(`退房成功：${r.roomNo || ''} 房已置脏，待清扫`); PMS.render();
  };
  PMS.openCheckout = openCheckout;

  /* ================= 散客入住 ================= */
  function openWalkin(no) {
    const s = S(); const room = s.rooms.find((x) => x.no === no); if (!room) return;
    const t = roomType(room.typeId);
    const srcs = s.sources.filter((x) => x.enabled).map((x) => x.name);
    modal(`<form data-form="walkin"><input type="hidden" name="roomNo" value="${no}">
      <div class="callout blue mb12">${ico('key', 15)}<span>散客入住：<b>${no} 房</b> · ${esc(t.name)} · ${money(t.price)}/晚。提交后房间自动变为「住净」。</span></div>
      <div class="form-row"><label class="field"><span>客人姓名 <em style="color:#c05a4d">*</em></span><input type="text" name="guest" placeholder="请输入客人姓名" required><div class="form-err" id="wi-err" hidden></div></label>
      <label class="field"><span>手机号码 <em style="color:#c05a4d">*</em></span><input type="tel" name="phone" maxlength="11" placeholder="11 位手机号" required></label></div>
      <div class="form-row"><label class="field"><span>入住日期</span><input type="date" name="checkIn" value="${s.today}" min="${s.today}"></label>
      <label class="field"><span>离店日期</span><input type="date" name="checkOut" value="${dtAdd(s.today, 1)}" min="${dtAdd(s.today, 1)}"></label></div>
      <div class="form-row"><label class="field"><span>客源渠道</span><select name="channel">${srcs.map((x) => `<option ${x === '上门客' ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="field"><span>预收押金（元）</span><input type="number" name="deposit" min="0" step="50" value="500"></label></div>
      <label class="field"><span>备注</span><input type="text" name="note" placeholder="选填"></label>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('key', 15)} 办理入住</button></div>
    </form>`, { title: '散客入住 · ' + no + ' 房', size: 'modal-md' });
  }
  PMS.forms['walkin'] = (f) => {
    const s = S(); const no = f.roomNo.value; const room = s.rooms.find((x) => x.no === no); if (!room) return;
    const err = document.getElementById('wi-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const guest = f.guest.value.trim(), phone = f.phone.value.trim();
    if (!guest) return fail('请输入客人姓名');
    if (!/^1\d{10}$/.test(phone)) return fail('请输入正确的 11 位手机号');
    if (f.checkOut.value <= f.checkIn.value) return fail('离店日期必须晚于入住日期');
    const deposit = Math.max(0, Number(f.deposit.value || 0));
    const payments = deposit > 0 ? [{ method: '微信支付', amount: deposit, at: s.today + ' ' + hourNow() }] : [];
    const res = makeReservation({ guest, phone, channel: f.channel.value, typeId: room.typeId, checkIn: f.checkIn.value, checkOut: f.checkOut.value, roomNo: no, status: 'in_house', note: f.note.value.trim(), payments, paid: deposit });
    room.status = 'occupied_clean';
    logAction('前台接待', `散客入住：${guest} → ${no} 房，押金 ${money(deposit)}`); PMS.save(); closeModal(); toast(`入住成功：${guest} → ${no} 房`); PMS.render(); PMS.openRoomDrawer(no);
  };
  PMS.acts['checkout-open'] = (el) => openCheckout(el.dataset.id);

})();
