/* 云栖 PMS · 视图：收银账务 / 夜审 / 报表 / 会议室 / 客户 / 系统设置 */
(function () {
  const PMS = window.PMS;
  const { ico, toast, modal, closeModal, drawer, closeDrawer, confirmDialog } = PMS;
  const { esc, money, maskPhone, initials, roomTypeName, roomType, shortDate, dateLabel, weekday, addDays, nights } = PMS.util;
  const { ROOM_STATUS, ORDER_STATUS, statusChip, roomStatusChip, computeKPIs, logAction } = PMS;
  const { areaChart, donutChart, barChart } = PMS.charts;
  const S = () => PMS.state;
  const U = () => PMS.ui;

  /* ==================== 收银账务 ==================== */
  if (!U().cashierTab) U().cashierTab = 'in_house';
  function folioList() {
    const ui = U(), q = (ui.cashierQ || '').trim().toLowerCase();
    return S().reservations.filter((r) => ['in_house', 'checked_out'].includes(r.status))
      .filter((r) => ui.cashierTab === 'all' ? true : ui.cashierTab === 'in_house' ? r.status === 'in_house' : r.status === 'checked_out')
      .filter((r) => !q || r.guest.toLowerCase().includes(q) || r.code.toLowerCase().includes(q) || (r.roomNo || '').includes(q))
      .sort((a, b) => (a.roomNo || '').localeCompare(b.roomNo || ''));
  }
  function vCashier() {
    const s = S(), ui = U();
    const inhouse = s.reservations.filter((r) => r.status === 'in_house');
    const closed = s.reservations.filter((r) => r.status === 'checked_out');
    const list = folioList();
    const openTotal = inhouse.reduce((a, r) => a + r.balance, 0);
    let paidToday = 0;
    [...inhouse, ...closed].forEach((r) => r.payments.forEach((p) => { if (p.at && p.at.startsWith(s.today)) paidToday += p.amount; }));
    return `
    ${PMS.pageHead('收银账务', '账单明细 · 收款 · 结账退房', `<button class="btn btn-ghost" data-act="cashier-export">${ico('download', 15)} 导出对账单</button>`)}
    <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr)">
      <div class="kpi"><div class="kpi-top"><span>在住未结总额</span><span class="kpi-ico">${ico('wallet', 15)}</span></div><div class="kpi-val">${money(openTotal)}</div><div class="kpi-foot"><span>共 ${inhouse.length} 张在住账单</span></div></div>
      <div class="kpi"><div class="kpi-top"><span>今日已收</span><span class="kpi-ico">${ico('card', 15)}</span></div><div class="kpi-val">${money(paidToday)}</div><div class="kpi-foot"><span>含押金与结账收款</span></div></div>
      <div class="kpi"><div class="kpi-top"><span>在住账单</span><span class="kpi-ico">${ico('clipboard', 15)}</span></div><div class="kpi-val">${inhouse.length}<small>张</small></div><div class="kpi-foot"><span>待结算客人</span></div></div>
      <div class="kpi"><div class="kpi-top"><span>今日已退房</span><span class="kpi-ico">${ico('checkCircle', 15)}</span></div><div class="kpi-val">${s.reservations.filter((r) => r.status === 'checked_out' && r.checkedOutAt && r.checkedOutAt.startsWith(s.today)).length}<small>间</small></div><div class="kpi-foot"><span>房态已自动置脏</span></div></div>
    </div>
    <div class="card"><div class="card-body" style="padding-top:14px">
      <div class="toolbar">
        <div class="seg"><button class="${ui.cashierTab === 'in_house' ? 'on' : ''}" data-act="cashier-tab" data-tab="in_house">在住账单 ${inhouse.length}</button><button class="${ui.cashierTab === 'checked_out' ? 'on' : ''}" data-act="cashier-tab" data-tab="checked_out">已离店 ${closed.length}</button><button class="${ui.cashierTab === 'all' ? 'on' : ''}" data-act="cashier-tab" data-tab="all">全部</button></div>
        <span class="input-icon" style="margin-left:6px">${ico('search', 14)}<input id="cashier-search" type="text" placeholder="搜索客人 / 订单号 / 房号…" value="${esc(ui.cashierQ)}"></span>
        ${ui.cashierQ ? `<button class="btn btn-sm btn-soft" data-act="cashier-clear">清空</button>` : ''}
        <span class="spacer"></span><span class="muted small">共 ${list.length} 张账单</span>
      </div>
      ${list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>房间 / 客人</th><th>房型</th><th>入住 → 离店</th><th class="right">房费</th><th class="right">其他消费</th><th class="right">已收</th><th class="right">未结</th><th>状态</th><th class="right">操作</th></tr></thead><tbody>
      ${list.map((r) => `<tr class="clickable" data-act="folio-open" data-id="${r.id}">
        <td><div class="guest-cell"><span class="g-av">${r.roomNo || '—'}</span><div><span class="strong">${esc(r.guest)}</span><span class="sub">${r.code} · ${maskPhone(r.phone)}</span></div></div></td>
        <td>${esc(roomTypeName(r.roomTypeId))}</td>
        <td class="nowrap">${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}<span class="sub">${r.nights} 晚</span></td>
        <td class="right money">${money(r.roomCharge, 2)}</td><td class="right money">${money(r.total - r.roomCharge, 2)}</td>
        <td class="right money">${money(r.paid, 2)}</td><td class="right money ${r.balance > 0 ? 'red' : ''}">${money(r.balance, 2)}</td>
        <td>${r.status === 'in_house' ? '<span class="chip chip-blue"><i></i>在住</span>' : '<span class="chip chip-gray"><i></i>已结清</span>'}</td>
        <td class="right"><button class="btn btn-sm btn-ghost" data-act="folio-open" data-id="${r.id}">查看账单</button></td></tr>`).join('')}
      </tbody></table></div>` : `<div class="empty-state"><div class="e-ico">${ico('wallet', 24)}</div><b>暂无符合条件的账单</b><span>可以切换账单状态或清空搜索条件。</span></div>`}
    </div></div>`;
  }
  PMS.views.cashier = vCashier;
  PMS.acts['cashier-tab'] = (el) => { U().cashierTab = el.dataset.tab; PMS.render(); };
  PMS.acts['cashier-clear'] = () => { U().cashierQ = ''; PMS.render(); };
  PMS.acts['cashier-export'] = () => toast('对账单已导出（演示）');
  PMS.acts['folio-open'] = (el) => PMS.openFolio(el.dataset.id);
  PMS.openFolio = function (id) {
    const s = S(); const r = s.reservations.find((x) => x.id === id); if (!r) return;
    const t = roomType(r.roomTypeId);
    const extras = r.extras || [];
    drawer(`<div class="dr-head"><div class="rc-big">${r.roomNo || '—'}</div><div><h2>${esc(r.guest)} ${statusChip(r.status)}</h2><div class="dr-sub">${r.code} · ${esc(t.name)} · ${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}（${r.nights} 晚）</div></div></div>
      <div class="dr-section"><h4>客人信息</h4><div class="dr-kv">
        <div><small>手机</small><b>${maskPhone(r.phone)}</b></div><div><small>渠道 / 等级</small><b>${esc(r.channel)} · ${esc(r.level)}</b></div>
        <div><small>房间</small><b>${r.roomNo ? r.roomNo + ' 房' : '—'}</b></div><div><small>备注</small><b>${esc(r.note || '—')}</b></div>
      </div></div>
      <div class="dr-section"><h4>消费明细</h4><div class="dr-rows">
        <div class="dr-row"><span class="lbl">${ico('bed', 14)} 房费（${r.nights} 晚 × ${money(t.price)}）</span><span class="amt">${money(r.roomCharge, 2)}</span></div>
        ${extras.map((e) => `<div class="dr-row"><span class="lbl">${ico('coffee', 14)} ${esc(e.name)}</span><span class="amt">${money(e.amount, 2)}</span></div>`).join('')}
        <div class="dr-row total"><span>消费合计</span><span class="amt">${money(r.total, 2)}</span></div>
      </div></div>
      <div class="dr-section"><h4>支付记录</h4>${r.payments.length ? `<div class="dr-rows">${r.payments.map((p) => `<div class="dr-row"><span class="lbl">${ico('card', 14)} ${esc(p.method)}<span class="small muted" style="margin-left:4px">${esc(p.at || '')}</span></span><span class="amt pos">− ${money(p.amount, 2)}</span></div>`).join('')}</div>` : `<div class="small muted" style="padding:6px 0">暂无支付记录</div>`}</div>
      <div class="bill-total"><div><small>已收合计</small><b>${money(r.paid, 2)}</b></div><div class="bt-r"><small>${r.balance > 0 ? '未结余额' : '账单状态'}</small><b>${r.balance > 0 ? money(r.balance, 2) : '已结清'}</b></div></div>
      <div class="dr-actions">
        ${r.status === 'in_house' ? `<button class="btn btn-ghost" data-act="folio-add-extra" data-id="${r.id}">${ico('plus', 15)} 添加消费</button>` : ''}
        ${r.balance > 0 ? `<button class="btn btn-primary" data-act="folio-pay" data-id="${r.id}">${ico('wallet', 15)} 收款</button>` : ''}
        ${r.status === 'in_house' ? `<button class="btn btn-gold" data-act="checkout-open" data-id="${r.id}">${ico('key', 15)} 结账退房</button>` : `<button class="btn btn-ghost" data-act="bill-print" data-id="${r.id}">${ico('print', 15)} 打印账单</button>`}
      </div>
      ${r.status === 'checked_out' ? `<div class="dr-note">该账单已结清，退房时间 ${esc(r.checkedOutAt || '—')}，房间已转为「空脏」。</div>` : `<div class="dr-note">${ico('info', 13)} 可先添加消费或收款；余额结清后点击「结账退房」即可完成退房并将房间置脏。</div>`}`);
  };
  PMS.acts['bill-print'] = () => toast('账单已发送至打印机（演示）');
  PMS.acts['folio-add-extra'] = (el) => {
    const r = S().reservations.find((x) => x.id === el.dataset.id); if (!r) return;
    modal(`<form data-form="add-extra"><input type="hidden" name="id" value="${r.id}">
      <div class="callout blue mb12">${ico('info', 15)}<span>为 <b>${r.roomNo || ''} 房 · ${esc(r.guest)}</b> 添加一笔消费，金额将计入账单。</span></div>
      <div class="form-row"><label class="field"><span>消费项目</span><select name="name"><option>餐饮消费</option><option>迷你吧</option><option>会议室</option><option>洗衣服务</option><option>私汤套餐</option><option>其他消费</option></select></label><label class="field"><span>金额（元）<em style="color:#c05a4d">*</em></span><input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label></div>
      <label class="field"><span>备注</span><input type="text" name="note" placeholder="选填"></label>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">确认添加</button></div></form>`, { title: '添加消费', size: 'modal-sm' });
  };
  PMS.forms['add-extra'] = (f) => {
    const r = S().reservations.find((x) => x.id === f.id.value); if (!r) return;
    const amt = Number(f.amount.value);
    if (!(amt > 0)) { toast('请输入大于 0 的金额', 'warn'); return; }
    r.extras.push({ name: f.name.value + (f.note.value.trim() ? '（' + f.note.value.trim() + '）' : ''), amount: amt });
    r.total = r.roomCharge + r.extras.reduce((a, b) => a + b.amount, 0);
    r.balance = r.total - r.paid;
    logAction('收银账务', `为 ${r.roomNo || ''} 房 ${r.guest} 添加消费 ${money(amt, 2)}（${f.name.value}）`);
    PMS.save(); closeModal(); toast('消费已添加'); PMS.render(); PMS.openFolio(r.id);
  };
  PMS.acts['folio-pay'] = (el) => {
    const r = S().reservations.find((x) => x.id === el.dataset.id); if (!r) return;
    const methods = S().paymentMethods.filter((x) => x.enabled).map((x) => x.name);
    const bal = Math.max(0, r.balance);
    modal(`<form data-form="add-payment"><input type="hidden" name="id" value="${r.id}">
      <div class="bill-total" style="margin-top:0"><div><small>${r.roomNo || ''} 房 · ${esc(r.guest)} · 未结余额</small><b>${money(bal, 2)}</b></div><div class="bt-r"><small>已收</small><b>${money(r.paid, 2)}</b></div></div>
      <div class="form-row mt12"><label class="field"><span>收款金额（元）</span><input type="number" name="amount" min="0.01" step="0.01" value="${bal}"></label><label class="field"><span>支付方式</span><select name="method">${methods.map((x) => `<option ${x === '微信支付' ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
      <div class="form-hint">支持分次收款；收款金额超过未结余额的部分将记为溢价。收款后余额会自动更新。</div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('wallet', 15)} 确认收款</button></div></form>`, { title: '收款 · ' + (r.roomNo || '') + ' 房', size: 'modal-md' });
  };
  PMS.forms['add-payment'] = (f) => {
    const r = S().reservations.find((x) => x.id === f.id.value); if (!r) return;
    const amt = Number(f.amount.value);
    if (!(amt > 0)) { toast('请输入大于 0 的收款金额', 'warn'); return; }
    r.payments.push({ method: f.method.value, amount: amt, at: S().today + ' ' + nowHHMM() });
    r.paid = r.payments.reduce((a, b) => a + b.amount, 0); r.balance = r.total - r.paid;
    logAction('收银账务', `为 ${r.roomNo || ''} 房 ${r.guest} 收款 ${money(amt, 2)}（${f.method.value}）`);
    PMS.save(); closeModal(); toast(`收款成功：${money(amt, 2)}（${f.method.value}）`); PMS.render(); PMS.openFolio(r.id);
  };
  function nowHHMM() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'cashier-search') { U().cashierQ = e.target.value; const el = e.target; clearTimeout(window.__cashT); window.__cashT = setTimeout(() => { PMS.render(); const n = document.getElementById('cashier-search'); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (x) {} } }, 150); }
  });

  /* ==================== 夜审中心 ==================== */
  function auditStats() {
    const s = S();
    const inhouse = s.reservations.filter((r) => r.status === 'in_house');
    const pending = s.reservations.filter((r) => r.status === 'pending');
    const arrivals = s.reservations.filter((r) => r.checkIn === s.today && ['pending', 'unassigned', 'confirmed'].includes(r.status));
    const departures = s.reservations.filter((r) => r.status === 'in_house' && r.checkOut === s.today);
    const methodMap = {};
    [...inhouse, ...s.reservations.filter((r) => r.status === 'checked_out')].forEach((r) => r.payments.forEach((p) => { if (p.at && p.at.startsWith(s.today)) { if (!methodMap[p.method]) methodMap[p.method] = { count: 0, amount: 0 }; methodMap[p.method].count += 1; methodMap[p.method].amount += p.amount; } }));
    const methods = Object.entries(methodMap).map(([name, v]) => ({ name, ...v }));
    return { inhouse, pending, arrivals, departures, methods, paidToday: methods.reduce((a, b) => a + b.amount, 0), roomTotal: inhouse.reduce((a, r) => a + r.roomCharge, 0), balanceTotal: inhouse.reduce((a, r) => a + r.balance, 0) };
  }
  function vNightaudit() {
    const s = S(), ui = U(); const st = auditStats();
    const step = ui.auditRunning ? 4 : Math.max(1, Math.min(4, Number(ui.auditStep) || 1));
    const steps = [['营业日确认', '核对营业日期'], ['前置业务检查', '未接单 / 未到 / 未离'], ['收支与入住核对', '收支汇总 / 在住明细'], ['执行夜审', '结转营业日']];
    const hero = `<div class="audit-hero"><div><h2>${s.nightAudit.done ? '本营业日夜审已完成' : '夜审工作台'}</h2><p>${s.nightAudit.done ? `营业日 ${shortDate(s.today)} 已结转，下一营业日为 ${shortDate(addDays(s.today, 1))}。` : '夜审会核对当日所有在住账单、收款与未处理业务，并生成营业日报。'}</p></div><div class="audit-hero-right"><div class="audit-date"><small>营业日</small><b>${shortDate(s.today)} ${weekday(s.today)}</b></div><div class="audit-date"><small>状态</small><b>${s.nightAudit.done ? '已审 ✓' : '待夜审'}</b></div></div></div>
      <div class="audit-steps">${steps.map(([t, d], i) => { const n = i + 1; const cls = s.nightAudit.done ? 'done' : (n === step ? 'on' : n < step ? 'done' : ''); return `<button class="audit-step ${cls}" data-act="audit-step" data-step="${n}"><span class="as-num">${n < step && !s.nightAudit.done ? ico('check', 13) : n}</span><span><b>${t}</b><small>${d}</small></span></button>`; }).join('')}</div>`;

    if (s.nightAudit.done && !ui.auditRunning) {
      return `${PMS.pageHead('夜审中心', '营业日核对与结转', `<button class="btn btn-ghost" data-act="audit-reset">${ico('refresh', 15)} 重新演示夜审</button>`)}${hero}
        <div class="grid-2">
          <div class="card"><div class="card-body"><div class="audit-success"><div class="as-ring">${ico('check', 30)}</div><h3>夜审完成，营业日已结转</h3><p>营业日 ${s.today} 已完成夜审并生成营业日报，系统数据已锁定。</p><div class="audit-stats"><div><small>在住账单</small><b>${st.inhouse.length} 间</b></div><div><small>今日收款</small><b>${money(st.paidToday)}</b></div><div><small>在住房费</small><b>${money(st.roomTotal)}</b></div><div><small>结转营业日</small><b>${shortDate(addDays(s.today, 1))}</b></div></div><div class="dr-actions" style="justify-content:center;margin-top:18px"><button class="btn btn-primary" data-act="audit-report">${ico('chart', 15)} 查看营业报表</button><button class="btn btn-ghost" data-act="audit-reset">${ico('refresh', 15)} 重新演示夜审</button></div><div class="callout" style="text-align:left;margin-top:16px">${ico('info', 15)}<span>夜审结果已写入操作日志；可在「系统设置 → 操作日志」查看本次夜审记录。</span></div></div></div></div>
          <div class="card"><div class="card-head"><h3><span class="ci">${ico('clipboard', 16)}</span> 夜审摘要</h3></div><div class="card-body"><div class="dr-rows">
            <div class="dr-row"><span class="lbl">未接订单</span><span class="amt">${st.pending.length} 笔</span></div>
            <div class="dr-row"><span class="lbl">应到未到</span><span class="amt">${st.arrivals.length} 位</span></div>
            <div class="dr-row"><span class="lbl">应离未离</span><span class="amt">${st.departures.length} 间</span></div>
            <div class="dr-row"><span class="lbl">今日收款合计</span><span class="amt">${money(st.paidToday, 2)}</span></div>
            <div class="dr-row"><span class="lbl">在住未结合计</span><span class="amt">${money(st.balanceTotal, 2)}</span></div>
            <div class="dr-row total"><span>夜审时间</span><span class="amt" style="font-size:13px">${esc(s.nightAudit.auditedAt || '—')}</span></div>
          </div></div></div>
        </div>`;
    }

    let body = '';
    if (ui.auditRunning) {
      body = `<div class="card"><div class="card-body"><div class="audit-progress"><div class="ap-ring"></div><h3 style="font-family:var(--serif);font-size:21px;color:#1b2e42;margin-bottom:4px">正在执行夜审…</h3><p class="small muted">请稍候，夜审完成后将自动更新营业日与报表。</p><div class="ap-list">
        ${['核对在住账单与房费', '汇总各支付方式收支', '结转营业日并生成营业日报', '写入夜审日志'].map((t, i) => `<div class="ap-item" id="ap-${i}">${ico('clock', 15)}<span>${t}</span></div>`).join('')}
      </div></div></div></div>`;
    } else if (step === 1) {
      body = `<div class="grid-2">
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('moon', 16)}</span> 第 1 步 · 确认营业日</h3></div><div class="card-body">
          <div class="dr-kv">
            <div><small>营业日</small><b>${s.today} ${weekday(s.today)}</b></div><div><small>营业时段</small><b>00:00 — 24:00</b></div>
            <div><small>在住房间</small><b>${st.inhouse.length} 间</b></div><div><small>今日预抵</small><b>${st.arrivals.length} 位</b></div>
            <div><small>今日预离</small><b>${st.departures.length} 间</b></div><div><small>待接订单</small><b>${st.pending.length} 笔</b></div>
          </div>
          <div class="callout mt12">${ico('info', 15)}<span>请确认当前营业日为 <b>${s.today}</b>。夜审完成后营业日将结转至 <b>${addDays(s.today, 1)}</b>，并生成营业日报。</span></div>
          <div class="dr-actions"><button class="btn btn-primary" data-act="audit-step" data-step="2">确认营业日，开始检查 ${ico('arrowRight', 15)}</button></div>
        </div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('sparkles', 16)}</span> 夜审前必读</h3></div><div class="card-body"><div class="todo-list">
          <div class="todo-item"><span class="todo-ico">${ico('clipboard', 15)}</span><span class="todo-main"><b>先处理未接订单</b><small>待接单 ${st.pending.length} 笔，避免漏单</small></span></div>
          <div class="todo-item"><span class="todo-ico">${ico('bell', 15)}</span><span class="todo-main"><b>核对预抵与预离</b><small>预抵 ${st.arrivals.length} 位 · 预离 ${st.departures.length} 间</small></span></div>
          <div class="todo-item"><span class="todo-ico">${ico('wallet', 15)}</span><span class="todo-main"><b>核对在住账单</b><small>在住 ${st.inhouse.length} 间 · 未结 ${money(st.balanceTotal, 2)}</small></span></div>
        </div><div class="dr-note">夜审不会自动替客人退房；未离店客人会继续保留在住状态，其未结余额将结转至下一营业日。</div></div></div>
      </div>`;
    } else if (step === 2) {
      const cards = [
        { key: 'pending', n: st.pending.length, label: '应接未接订单', desc: 'OTA / 前台新订单尚未接单。请及时接单，避免客人到店无房。', ic: 'clipboard', go: 'pending' },
        { key: 'arrivals', n: st.arrivals.length, label: '应到未到客人', desc: '今日预抵但尚未办理入住。请核对到店时间与房间安排。', ic: 'bell', go: 'arrivals' },
        { key: 'departures', n: st.departures.length, label: '应离未离客人', desc: '今日预离但仍在住。请核对账单并办理退房或续住。', ic: 'key', go: 'departures' }
      ];
      body = `<div class="audit-3">${cards.map((c) => `<div class="audit-card"><span class="ac-ico">${ico(c.ic, 17)}</span><span class="ac-val">${c.n}</span><span class="ac-label">${c.label}</span><span class="ac-desc">${c.desc}</span><button class="btn btn-sm btn-ghost" data-act="audit-go" data-go="${c.go}" data-step="2">去处理 ${ico('arrowRight', 12)}</button></div>`).join('')}</div>
        <div class="card"><div class="card-body">
          <div class="callout ${st.pending.length + st.arrivals.length + st.departures.length ? '' : 'green'}">${ico(st.pending.length + st.arrivals.length + st.departures.length ? 'alert' : 'checkCircle', 16)}<span>${st.pending.length + st.arrivals.length + st.departures.length ? `当前仍有 <b>${st.pending.length + st.arrivals.length + st.departures.length}</b> 项前置业务未处理。可以继续下一步，但建议先处理完毕后再执行夜审。` : '前置业务已全部处理完毕，可以进入收支核对。'}</span></div>
          <div class="dr-actions"><button class="btn btn-ghost" data-act="audit-step" data-step="1">${ico('arrowLeft', 15)} 上一步</button><button class="btn btn-primary" data-act="audit-next" data-step="3">下一步：收支与入住核对 ${ico('arrowRight', 15)}</button></div>
        </div></div>`;
    } else if (step === 3) {
      body = `<div class="grid-2">
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('wallet', 16)}</span> 今日收支汇总</h3><span class="tag-mini">按支付方式</span></div><div class="card-body">
          <div class="table-wrap"><table class="tbl"><thead><tr><th>支付方式</th><th class="right">笔数</th><th class="right">收款金额</th></tr></thead><tbody>
            ${st.methods.length ? st.methods.map((m) => `<tr><td><span class="tag-mini">${esc(m.name)}</span></td><td class="right">${m.count}</td><td class="right money">${money(m.amount, 2)}</td></tr>`).join('') : `<tr><td colspan="3" class="center muted">今日暂无收款记录</td></tr>`}
            <tr><td class="strong">合计</td><td class="right">${st.methods.reduce((a, b) => a + b.count, 0)}</td><td class="right money">${money(st.paidToday, 2)}</td></tr>
          </tbody></table></div>
          <div class="callout mt12">${ico('info', 15)}<span>统计范围：今日（${shortDate(s.today)}）所有在住与已离店账单的收款记录，包含入住押金与结账收款。</span></div>
        </div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('bed', 16)}</span> 在住明细</h3><span class="tag-mini">${st.inhouse.length} 间</span></div><div class="card-body">
          <div class="table-wrap" style="max-height:390px;overflow:auto"><table class="tbl"><thead><tr><th>房号</th><th>客人</th><th>晚数</th><th class="right">未结</th></tr></thead><tbody>
            ${st.inhouse.slice().sort((a, b) => (a.roomNo || '').localeCompare(b.roomNo || '')).map((r) => `<tr><td><span class="room-strong" style="font-size:13px">${r.roomNo}</span></td><td>${esc(r.guest)}</td><td>${r.nights} 晚</td><td class="right money ${r.balance > 0 ? 'red' : ''}">${money(r.balance, 2)}</td></tr>`).join('')}
          </tbody></table></div>
          <div class="dr-row total"><span>在住房费合计</span><span class="amt">${money(st.roomTotal, 2)}</span></div>
          <div class="dr-row"><span class="lbl">在住未结合计</span><span class="amt">${money(st.balanceTotal, 2)}</span></div>
        </div></div>
      </div>
      <div class="card mt12"><div class="card-body"><div class="flex between aic"><span class="small muted">核对无误后即可进入最后一步执行夜审。</span><div class="flex gap8"><button class="btn btn-ghost" data-act="audit-step" data-step="2">${ico('arrowLeft', 15)} 上一步</button><button class="btn btn-primary" data-act="audit-step" data-step="4">下一步：执行夜审 ${ico('arrowRight', 15)}</button></div></div></div></div>`;
    } else {
      const pendingTotal = st.pending.length + st.arrivals.length + st.departures.length;
      body = `<div class="grid-2">
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('moon', 16)}</span> 第 4 步 · 执行夜审</h3></div><div class="card-body">
          <div class="dr-kv">
            <div><small>营业日</small><b>${s.today} ${weekday(s.today)}</b></div><div><small>结转后营业日</small><b>${addDays(s.today, 1)} ${weekday(addDays(s.today, 1))}</b></div>
            <div><small>在住账单</small><b>${st.inhouse.length} 间 · 房费 ${money(st.roomTotal, 2)}</b></div><div><small>今日收款</small><b>${money(st.paidToday, 2)}</b></div>
            <div><small>未结余额</small><b>${money(st.balanceTotal, 2)}</b></div><div><small>未处理业务</small><b>${pendingTotal} 项</b></div>
          </div>
          ${pendingTotal ? `<div class="callout red mt12">${ico('alert', 15)}<span>仍有 <b>${pendingTotal}</b> 项前置业务未处理（未接订单 ${st.pending.length} / 应到未到 ${st.arrivals.length} / 应离未离 ${st.departures.length}）。继续夜审不会自动处理这些业务，建议返回上一步处理。</span></div>` : `<div class="callout green mt12">${ico('checkCircle', 15)}<span>所有前置业务已处理完毕，可以执行夜审。</span></div>`}
          <div class="callout mt12">${ico('info', 15)}<span>夜审将执行：① 核对在住账单与房费；② 汇总各支付方式收款；③ 结转营业日至 <b>${addDays(s.today, 1)}</b> 并生成营业日报；④ 写入夜审日志。</span></div>
          <div class="dr-actions"><button class="btn btn-ghost" data-act="audit-step" data-step="3">${ico('arrowLeft', 15)} 上一步</button><button class="btn btn-gold" data-act="audit-run">${ico('moon', 15)} 确认执行夜审</button></div>
        </div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('checkCircle', 16)}</span> 夜审检查清单</h3></div><div class="card-body"><div class="todo-list">
          <div class="todo-item"><span class="todo-ico">${st.pending.length ? ico('alert', 15) : ico('check', 15)}</span><span class="todo-main"><b>订单已全部接单</b><small>待接订单 ${st.pending.length} 笔</small></span><span class="tag-mini">${st.pending.length ? '待处理' : '通过'}</span></div>
          <div class="todo-item"><span class="todo-ico">${st.arrivals.length ? ico('alert', 15) : ico('check', 15)}</span><span class="todo-main"><b>预抵客人已办理入住</b><small>应到未到 ${st.arrivals.length} 位</small></span><span class="tag-mini">${st.arrivals.length ? '待处理' : '通过'}</span></div>
          <div class="todo-item"><span class="todo-ico">${st.departures.length ? ico('alert', 15) : ico('check', 15)}</span><span class="todo-main"><b>预离客人已办理退房</b><small>应离未离 ${st.departures.length} 间</small></span><span class="tag-mini">${st.departures.length ? '待处理' : '通过'}</span></div>
          <div class="todo-item"><span class="todo-ico">${ico('check', 15)}</span><span class="todo-main"><b>在住账单已核对</b><small>${st.inhouse.length} 间 · 未结 ${money(st.balanceTotal, 2)}</small></span><span class="tag-mini">已核对</span></div>
        </div></div></div>
      </div>`;
    }
    return `${PMS.pageHead('夜审中心', '营业日核对与结转', s.nightAudit.done ? `<button class="btn btn-ghost" data-act="audit-reset">${ico('refresh', 15)} 重新演示夜审</button>` : `<span class="tag-mini">${ico('clock', 12)} 营业日 ${s.today}</span>`)}${hero}${body}`;
  }
  PMS.views.nightaudit = vNightaudit;
  PMS.acts['audit-step'] = (el) => { U().auditStep = Number(el.dataset.step); U().auditRunning = false; PMS.render(); };
  PMS.acts['audit-next'] = (el) => {
    const st = auditStats(); const pending = st.pending.length + st.arrivals.length + st.departures.length;
    if (pending) toast(`仍有 ${pending} 项前置业务未处理，可继续但请留意`, 'warn');
    U().auditStep = Number(el.dataset.step); PMS.render();
  };
  PMS.acts['audit-go'] = (el) => {
    const g = el.dataset.go; U().auditStep = Number(el.dataset.step || 2);
    if (g === 'pending') { U().orderStatus = 'pending'; U().orderQ = ''; U().orderChannel = 'all'; PMS.go('orders'); }
    else if (g === 'arrivals') { U().fdTab = 'arrivals'; U().fdQ = ''; PMS.go('frontdesk'); }
    else { U().fdTab = 'departures'; U().fdQ = ''; PMS.go('frontdesk'); }
    if (PMS.currentRoute() === 'orders' || PMS.currentRoute() === 'frontdesk') PMS.render();
  };
  PMS.acts['audit-run'] = () => {
    const st = auditStats(); const pendingTotal = st.pending.length + st.arrivals.length + st.departures.length;
    confirmDialog({ head: '执行夜审', title: '确认执行夜审？', text: `将结转营业日 ${S().today} 至 ${addDays(S().today, 1)}，并生成营业日报。${pendingTotal ? `当前仍有 ${pendingTotal} 项前置业务未处理。` : '所有前置业务均已处理。'}`, okText: '开始夜审', onOk: () => {
      U().auditRunning = true; U().auditStep = 4; PMS.render();
      const items = [0, 1, 2, 3];
      items.forEach((i, idx) => setTimeout(() => { const el = document.getElementById('ap-' + i); if (el) { el.classList.add('done'); el.innerHTML = ico('checkCircle', 15) + '<span>' + el.textContent + '</span>'; } }, 420 + idx * 430));
      setTimeout(() => {
        const s = S(); s.nightAudit.done = true; s.nightAudit.auditedAt = s.today + ' ' + nowHHMM();
        logAction('夜审中心', `完成 ${s.today} 营业日夜审：在住 ${st.inhouse.length} 间，今日收款 ${money(st.paidToday, 2)}，营业日结转至 ${addDays(s.today, 1)}`);
        const n = s.notifications.find((x) => x.id === 'n1'); if (n) n.read = true;
        U().auditRunning = false; U().auditStep = 4; PMS.save(); PMS.render(); toast(`夜审完成：营业日已结转至 ${shortDate(addDays(s.today, 1))}`);
      }, 2200);
    } });
  };
  PMS.acts['audit-reset'] = () => {
    confirmDialog({ head: '重新演示夜审', title: '重置夜审状态？', text: '将把夜审恢复为待执行状态，便于重新演示；已产生的订单与收款数据保持不变。', okText: '重置夜审', onOk: () => { const s = S(); s.nightAudit.done = false; s.nightAudit.auditedAt = null; U().auditStep = 1; U().auditRunning = false; PMS.save(); PMS.render(); toast('夜审状态已重置为待执行'); } });
  };
  PMS.acts['audit-report'] = () => { U().reportTab = 'ops'; U().reportRange = 7; PMS.go('reports'); if (PMS.currentRoute() === 'reports') PMS.render(); };

  /* ==================== 报表中心 ==================== */
  const RANGE_LABELS = { 7: '近 7 天', 30: '近 30 天', month: '本月' };
  function reportSeries() {
    const s = S(), range = U().reportRange;
    return range === 'month' ? s.series.filter((x) => x.date >= s.today.slice(0, 8) + '01') : s.series.slice(-Number(range || 7));
  }
  function sumBy(arr, fn) { return arr.reduce((a, b) => a + fn(b), 0); }
  function repKpis(items) { return `<div class="rep-kpis">${items.map((x) => `<div class="rep-kpi"><small>${x[0]}</small><b>${x[1]}</b><span>${x[2] || ''}</span></div>`).join('')}</div>`; }
  function reportTabs(ui) {
    const tabs = [['ops', '运营报表'], ['source', '客源分析'], ['breakfast', '早餐明细'], ['guesttype', '客类统计'], ['yoy', '客类同比'], ['forecast', '住房预测'], ['bookings', '预订统计'], ['roomtype', '房型分析']];
    return `<div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${ui.reportTab === k ? 'on' : ''}" data-act="report-tab" data-tab="${k}">${l}</button>`).join('')}</div>`;
  }
  function vReports() {
    const s = S(), ui = U();
    if (!['ops', 'source', 'breakfast', 'guesttype', 'yoy', 'forecast', 'bookings', 'roomtype'].includes(ui.reportTab)) ui.reportTab = 'ops';
    const arr = reportSeries();
    const days = arr.length;
    const totalRevenue = sumBy(arr, (x) => x.revenue);
    const roomRev = sumBy(arr, (x) => x.roomRev);
    const sold = sumBy(arr, (x) => x.roomsSold);
    const avgOcc = days ? sumBy(arr, (x) => x.occ) / days : 0;
    const adr = sold ? Math.round(roomRev / sold) : 0;
    const revpar = days ? Math.round(totalRevenue / (days * 48)) : 0;
    const commonKpis = repKpis([['房费收入', money(roomRev), `${RANGE_LABELS[ui.reportRange]} · 客房收入`], ['平均出租率', avgOcc.toFixed(1) + '%', `已售 ${sold} 间夜`], ['平均房价 ADR', money(adr), '房费收入 ÷ 已售间夜'], ['每间可售房收入 RevPAR', money(revpar), '含其他收入的综合收益']]);
    let content = '';
    if (ui.reportTab === 'ops') {
      const chart = areaChart({ id: 'rep-occ', labels: arr.map((x) => shortDate(x.date)), series: [{ values: arr.map((x) => x.occ), color: '#2f6f68', name: '出租率 %' }], yMax: 100, yFormat: (v) => Math.round(v) + '%' });
      const revChart = barChart({ labels: arr.slice(-7).map((x) => shortDate(x.date)), values: arr.slice(-7).map((x) => Math.round(x.revenue / 1000)), color: '#c9a25c', barFormat: (v) => v + 'k', yFormat: (v) => Math.round(v) + 'k' });
      content = `${commonKpis}
        <div class="grid-2e mb16"><div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 出租率走势</h3><span class="tag-mini">${RANGE_LABELS[ui.reportRange]}</span></div><div class="card-body">${chart}</div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 近 7 天营业收入（千元）</h3></div><div class="card-body">${revChart}</div></div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('clipboard', 16)}</span> 经营日报明细</h3><span class="tag-mini">共 ${days} 天</span></div><div class="card-body"><div class="table-wrap" style="max-height:430px;overflow:auto"><table class="tbl"><thead><tr><th>日期</th><th class="right">出租率</th><th class="right">已售间夜</th><th class="right">平均房价</th><th class="right">RevPAR</th><th class="right">房费收入</th><th class="right">其他收入</th><th class="right">营业收入</th></tr></thead><tbody>
          ${arr.slice().reverse().map((x) => `<tr><td class="nowrap">${x.date.slice(5)} ${weekday(x.date)}</td><td class="right">${x.occ}%</td><td class="right">${x.roomsSold}</td><td class="right money">${money(x.adr)}</td><td class="right money">${money(x.revpar)}</td><td class="right money">${money(x.roomRev)}</td><td class="right money">${money(x.otherRev)}</td><td class="right money strong">${money(x.revenue)}</td></tr>`).join('')}
        </tbody></table></div></div></div>`;
    } else if (ui.reportTab === 'source') {
      const m = {};
      s.reservations.filter((r) => r.status !== 'cancelled').forEach((r) => { if (!m[r.channel]) m[r.channel] = { count: 0, nights: 0, revenue: 0 }; m[r.channel].count += 1; m[r.channel].nights += r.nights; m[r.channel].revenue += r.total; });
      const list = Object.entries(m).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.revenue - a.revenue);
      const total = sumBy(list, (x) => x.revenue) || 1;
      const COLORS = ['#c9a25c', '#2f6f68', '#2e6fd8', '#8e7ad6', '#d0913d', '#3b9c78', '#c65b44', '#7c8998', '#7a9cba'];
      const items = list.slice(0, 6).map((x, i) => ({ label: x.name, value: x.revenue, color: COLORS[i % COLORS.length] }));
      const restVal = list.slice(6).reduce((a, b) => a + b.revenue, 0);
      if (restVal) items.push({ label: '其他', value: restVal, color: COLORS[7] });
      const donut = donutChart(items, '房费收入', money(total).replace('¥', '') + '');
      const bars = barChart({ labels: list.slice(0, 7).map((x) => x.name), values: list.slice(0, 7).map((x) => x.count), color: '#2e6fd8', yFormat: (v) => Math.round(v) });
      const ota = list.filter((x) => ['携程', '美团', '飞猪', '同程'].includes(x.name)).reduce((a, b) => a + b.count, 0);
      content = `${repKpis([['有效订单', s.reservations.filter((r) => r.status !== 'cancelled').length + ' 单', '不含已取消'], ['最大客源', list[0] ? list[0].name : '—', list[0] ? `占 ${((list[0].revenue / total) * 100).toFixed(1)}%` : ''], ['OTA 订单', ota + ' 单', '携程 / 美团 / 飞猪 / 同程'], ['渠道数量', list.length + ' 个', '含直客、协议等']])}
        <div class="grid-2e mb16"><div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 各渠道收入占比</h3></div><div class="card-body">${donut}</div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 各渠道订单量</h3></div><div class="card-body">${bars}</div></div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('clipboard', 16)}</span> 客源渠道明细</h3></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>渠道</th><th class="right">订单数</th><th class="right">间夜数</th><th class="right">消费金额</th><th class="right">收入占比</th></tr></thead><tbody>
          ${list.map((x, i) => `<tr><td><span class="tag-mini">${esc(x.name)}</span></td><td class="right">${x.count}</td><td class="right">${x.nights}</td><td class="right money">${money(x.revenue)}</td><td class="right">${((x.revenue / total) * 100).toFixed(1)}%</td></tr>`).join('')}
        </tbody></table></div></div></div>`;
    } else if (ui.reportTab === 'breakfast') {
      const inhouse = s.reservations.filter((r) => r.status === 'in_house');
      const rows = inhouse.map((r) => ({ room: r.roomNo, guest: r.guest, type: roomTypeName(r.roomTypeId), n: r.adults + r.children, price: 38, amount: (r.adults + r.children) * 38 })).sort((a, b) => (a.room || '').localeCompare(b.room || ''));
      const totalN = sumBy(rows, (x) => x.n), totalAmt = sumBy(rows, (x) => x.amount);
      content = `${repKpis([['今日早餐份数', totalN + ' 份', '按在住客人人数统计'], ['早餐金额', money(totalAmt), '按 ¥38 / 份计算'], ['用早房间', rows.length + ' 间', '在住房客'], ['平均每间', rows.length ? (totalN / rows.length).toFixed(1) + ' 份' : '0 份', '早餐份数 ÷ 用早房间']])}
        <div class="card"><div class="card-head"><div><h3><span class="ci">${ico('coffee', 16)}</span> 今日早餐明细</h3><div class="ch-sub">按在住房客自动统计，可在早餐券管理中按房型配置</div></div><span class="tag-mini">${rows.length} 间</span></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>房间</th><th>客人</th><th>房型</th><th class="right">早餐份数</th><th class="right">单价</th><th class="right">金额</th></tr></thead><tbody>
          ${rows.map((x) => `<tr><td><span class="room-strong" style="font-size:13px">${x.room || '—'}</span></td><td>${esc(x.guest)}</td><td>${esc(x.type)}</td><td class="right">${x.n} 份</td><td class="right">${money(x.price)}</td><td class="right money">${money(x.amount)}</td></tr>`).join('')}
          <tr><td class="strong" colspan="3">合计</td><td class="right strong">${totalN} 份</td><td></td><td class="right money strong">${money(totalAmt)}</td></tr>
        </tbody></table></div></div></div>`;
    } else if (ui.reportTab === 'guesttype') {
      const m = {};
      s.reservations.filter((r) => r.status !== 'cancelled').forEach((r) => {
        if (!m[r.level]) m[r.level] = { orders: 0, nights: 0, revenue: 0, people: new Set() };
        m[r.level].orders += 1; m[r.level].nights += r.nights; m[r.level].revenue += r.total; m[r.level].people.add(r.guest);
      });
      const list = Object.entries(m).map(([name, v]) => ({ name, orders: v.orders, nights: v.nights, revenue: v.revenue, people: v.people.size })).sort((a, b) => b.revenue - a.revenue);
      const total = sumBy(list, (x) => x.revenue) || 1;
      const COLORS = ['#c9a25c', '#2f6f68', '#2e6fd8', '#8e7ad6', '#d0913d'];
      const donut = donutChart(list.map((x, i) => ({ label: x.name, value: x.revenue, color: COLORS[i % COLORS.length] })), '消费金额', money(total).replace('¥', ''));
      content = `${repKpis([['客类数量', list.length + ' 类', '按客人等级划分'], ['客人总数', s.guests.length + ' 位', '去重后客人档案'], ['最高贡献', list[0] ? list[0].name : '—', list[0] ? `${list[0].revenue} 元` : ''], ['客单价', money(Math.round(total / Math.max(1, s.reservations.filter((r) => r.status !== 'cancelled').length))), '消费金额 ÷ 有效订单']])}
        <div class="grid-2"><div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 客类消费占比</h3></div><div class="card-body">${donut}</div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('users', 16)}</span> 客类统计明细</h3></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>客类</th><th class="right">客人数</th><th class="right">订单数</th><th class="right">间夜数</th><th class="right">消费金额</th><th class="right">占比</th></tr></thead><tbody>
          ${list.map((x) => `<tr><td><span class="tag-mini">${esc(x.name)}</span></td><td class="right">${x.people}</td><td class="right">${x.orders}</td><td class="right">${x.nights}</td><td class="right money">${money(x.revenue)}</td><td class="right">${((x.revenue / total) * 100).toFixed(1)}%</td></tr>`).join('')}
        </tbody></table></div></div></div></div>`;
    } else if (ui.reportTab === 'forecast') {
      const f = s.forecast;
      const chart = areaChart({ id: 'rep-fc', labels: f.map((x) => shortDate(x.date)), series: [{ values: f.map((x) => x.occ), color: '#2e6fd8', name: '预测出租率 %' }], yMax: 100, yFormat: (v) => Math.round(v) + '%' });
      content = `${repKpis([['未来 7 天平均出租率', (sumBy(f, (x) => x.occ) / f.length).toFixed(1) + '%', '基于当前预订与历史趋势'], ['预测房费收入', money(sumBy(f, (x) => x.revenue)), '未来 7 天预计'], ['最高出租日', f.slice().sort((a, b) => b.occ - a.occ)[0].date.slice(5), f.slice().sort((a, b) => b.occ - a.occ)[0].occ + '%'], ['可售房晚', '336 间夜', '48 间 × 7 天']])}
        <div class="card mb16"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 未来 7 天出租率预测</h3></div><div class="card-body">${chart}</div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('clipboard', 16)}</span> 住房预测表</h3></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>日期</th><th class="right">可售房</th><th class="right">预计售出</th><th class="right">预测出租率</th><th class="right">预测平均房价</th><th class="right">预测房费收入</th></tr></thead><tbody>
          ${f.map((x) => `<tr><td class="nowrap">${x.date.slice(5)} ${weekday(x.date)}</td><td class="right">48</td><td class="right">${x.roomsSold}</td><td class="right">${x.occ}%</td><td class="right money">${money(x.adr)}</td><td class="right money">${money(x.revenue)}</td></tr>`).join('')}
        </tbody></table></div></div></div>`;
    } else if (ui.reportTab === 'yoy') {
      const m = {};
      s.reservations.filter((r) => r.status !== 'cancelled').forEach((r) => { if (!m[r.level]) m[r.level] = { nights: 0, revenue: 0 }; m[r.level].nights += r.nights; m[r.level].revenue += r.total; });
      const list = Object.entries(m).map(([name, v]) => ({ name, nights: v.nights, revenue: v.revenue })).sort((a, b) => b.nights - a.nights);
      list.forEach((x, i) => { x.lastNights = Math.max(1, Math.round(x.nights * (0.72 + 0.06 * i))); x.lastRevenue = Math.max(1, Math.round(x.revenue * (0.68 + 0.07 * i))); x.nightYoY = Math.round((x.nights / x.lastNights - 1) * 100); x.revYoY = Math.round((x.revenue / x.lastRevenue - 1) * 100); });
      const totalNights = sumBy(list, (x) => x.nights), lastTotal = sumBy(list, (x) => x.lastNights), totalRev = sumBy(list, (x) => x.revenue), lastRev = sumBy(list, (x) => x.lastRevenue);
      const chart = areaChart({ id: 'rep-yoy', labels: list.map((x) => x.name), series: [{ values: list.map((x) => x.nights), color: '#2f6f68', name: '本期间夜' }, { values: list.map((x) => x.lastNights), color: '#c9a25c', name: '去年同期间夜' }], yFormat: (v) => Math.round(v) });
      const best = list.slice().sort((a, b) => b.nightYoY - a.nightYoY)[0];
      content = `${repKpis([['本期间夜合计', totalNights + ' 间夜', '有效订单口径'], ['去年同期间夜', lastTotal + ' 间夜', '同比基数'], ['间夜同比', (totalNights >= lastTotal ? '+' : '') + Math.round((totalNights / lastTotal - 1) * 100) + '%', '本期 vs 去年同期'], ['增长最快客类', best ? best.name : '—', best ? (best.nightYoY >= 0 ? '+' : '') + best.nightYoY + '%' : '']])}
        <div class="grid-2"><div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 客类间夜同比</h3><span class="tag-mini">本期 vs 去年同期间夜</span></div><div class="card-body">${chart}</div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('clipboard', 16)}</span> 客类同比统计明细</h3></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>客类</th><th class="right">本期间夜</th><th class="right">去年同期间夜</th><th class="right">间夜同比</th><th class="right">本期收入</th><th class="right">收入同比</th></tr></thead><tbody>
          ${list.map((x) => `<tr><td><span class="tag-mini">${esc(x.name)}</span></td><td class="right">${x.nights}</td><td class="right">${x.lastNights}</td><td class="right ${x.nightYoY >= 0 ? 'delta-up' : 'delta-down'}">${x.nightYoY >= 0 ? '+' : ''}${x.nightYoY}%</td><td class="right money">${money(x.revenue)}</td><td class="right ${x.revYoY >= 0 ? 'delta-up' : 'delta-down'}">${x.revYoY >= 0 ? '+' : ''}${x.revYoY}%</td></tr>`).join('')}
          <tr><td class="strong">合计</td><td class="right strong">${totalNights}</td><td class="right">${lastTotal}</td><td class="right">${(totalNights >= lastTotal ? '+' : '') + Math.round((totalNights / lastTotal - 1) * 100)}%</td><td class="right money strong">${money(totalRev)}</td><td class="right">${(totalRev >= lastRev ? '+' : '') + Math.round((totalRev / lastRev - 1) * 100)}%</td></tr>
        </tbody></table></div><div class="callout mt12">${ico('info', 15)}<span>去年同期数据为演示用同比基数（按客类模拟）；本期数据来自当前有效订单。</span></div></div></div></div>`;
    } else if (ui.reportTab === 'bookings') {
      const active = s.reservations.filter((r) => r.status !== 'cancelled');
      const days = Array.from({ length: 7 }, (_, i) => addDays(s.today, i));
      const rows = days.map((d) => {
        const staying = active.filter((r) => r.checkIn <= d && r.checkOut > d);
        return { date: d, arr: active.filter((r) => r.checkIn === d).length, nights: staying.length, revenue: staying.reduce((a, r) => a + Math.round(r.roomCharge / r.nights), 0), occ: Math.round((staying.length / s.rooms.length) * 1000) / 10 };
      });
      const chMap = {}; active.filter((r) => r.checkIn >= s.today).forEach((r) => { chMap[r.channel] = (chMap[r.channel] || 0) + 1; });
      const chList = Object.entries(chMap).sort((a, b) => b[1] - a[1]);
      const bars = barChart({ labels: chList.slice(0, 7).map((x) => x[0]), values: chList.slice(0, 7).map((x) => x[1]), color: '#2e6fd8', yFormat: (v) => Math.round(v) });
      content = `${repKpis([['今日预抵订单', active.filter((r) => r.checkIn === s.today).length + ' 单', '含待接单、待分房、已排房'], ['未来 7 天预订间夜', sumBy(rows, (x) => x.nights) + ' 间夜', '含今日至未来 6 天'], ['待接单 / 待分房', s.reservations.filter((r) => r.status === 'pending').length + ' / ' + s.reservations.filter((r) => r.status === 'unassigned').length, '需前台跟进'], ['今日预计出租率', rows[0].occ + '%', '按当前在住与预订测算']])}
        <div class="grid-2"><div class="card"><div class="card-head"><h3><span class="ci">${ico('clipboard', 16)}</span> 未来 7 天预订统计</h3><span class="tag-mini">按入住日期</span></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>日期</th><th class="right">预抵订单</th><th class="right">在住 / 预订间夜</th><th class="right">预计出租率</th><th class="right">预计房费收入</th></tr></thead><tbody>
          ${rows.map((x) => `<tr><td class="nowrap">${x.date.slice(5)} ${weekday(x.date)}${x.date === s.today ? ' · 今天' : ''}</td><td class="right">${x.arr}</td><td class="right">${x.nights}</td><td class="right">${x.occ}%</td><td class="right money">${money(x.revenue)}</td></tr>`).join('')}
        </tbody></table></div></div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 今日及未来预订渠道</h3></div><div class="card-body">${bars}</div></div></div>`;
    } else {
      const m = {};
      s.reservations.filter((r) => r.status !== 'cancelled').forEach((r) => { if (!m[r.roomTypeId]) m[r.roomTypeId] = { orders: 0, nights: 0, revenue: 0 }; m[r.roomTypeId].orders += 1; m[r.roomTypeId].nights += r.nights; m[r.roomTypeId].revenue += r.total; });
      const list = s.roomTypes.map((t) => ({ id: t.id, name: t.name, price: t.price, pool: t.pool, ...(m[t.id] || { orders: 0, nights: 0, revenue: 0 }) })).sort((a, b) => b.revenue - a.revenue);
      const totalRev = sumBy(list, (x) => x.revenue) || 1; const totalNights = sumBy(list, (x) => x.nights) || 1;
      const bars = barChart({ labels: list.map((x) => x.name), values: list.map((x) => x.nights), color: '#8e7ad6', yFormat: (v) => Math.round(v) });
      content = `${repKpis([['房型收入冠军', list[0].name, money(list[0].revenue)], ['最高出租房型', list.slice().sort((a, b) => b.nights - a.nights)[0].name, list.slice().sort((a, b) => b.nights - a.nights)[0].nights + ' 间夜'], ['房型数量', list.length + ' 种', '共 ' + s.rooms.length + ' 间客房'], ['平均房价', money(adr), '全部房型加权']])}
        <div class="grid-2"><div class="card"><div class="card-head"><h3><span class="ci">${ico('chart', 16)}</span> 各房型间夜贡献</h3></div><div class="card-body">${bars}</div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('bed', 16)}</span> 房型分析明细</h3></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>房型</th><th class="right">房量</th><th class="right">订单</th><th class="right">间夜</th><th class="right">房费收入</th><th class="right">收入占比</th></tr></thead><tbody>
          ${list.map((x) => `<tr><td>${esc(x.name)}<span class="sub">${money(x.price)} / 晚</span></td><td class="right">${x.pool}</td><td class="right">${x.orders}</td><td class="right">${x.nights}</td><td class="right money">${money(x.revenue)}</td><td class="right">${((x.revenue / totalRev) * 100).toFixed(1)}%</td></tr>`).join('')}
        </tbody></table></div></div></div></div>`;
    }
    return `${PMS.pageHead('报表中心', '经营数据 · 客源分析 · 预测与房型分析', `<button class="btn btn-ghost" data-act="report-export">${ico('download', 15)} 导出报表</button>`)}
      <div class="flex between aic wrap" style="gap:10px;margin-bottom:12px"><div class="seg">${[['7', '近 7 天'], ['30', '近 30 天'], ['month', '本月']].map(([k, l]) => `<button class="${String(ui.reportRange) === k ? 'on' : ''}" data-act="report-range" data-range="${k}">${l}</button>`).join('')}</div><span class="small muted">${ico('clock', 13)} 数据更新于 ${s.today} 09:00　·　演示数据</span></div>
      ${reportTabs(ui)}${content}`;
  }
  PMS.views.reports = vReports;
  PMS.acts['report-tab'] = (el) => { U().reportTab = el.dataset.tab; PMS.render(); };
  PMS.acts['report-range'] = (el) => { const v = el.dataset.range; U().reportRange = v === 'month' ? 'month' : Number(v); PMS.render(); };
  PMS.acts['report-export'] = () => toast('报表已导出（演示）');

  /* ==================== 会议室 ==================== */
  const HOUR_START = 9, HOUR_END = 18;
  const pad2 = (n) => String(n).padStart(2, '0');
  const hourLabel = (h) => pad2(h) + ':00';
  function mondayOf(date) { const d = new Date(date + 'T00:00:00'); return addDays(date, -((d.getDay() + 6) % 7)); }
  function monthMatrix(date) {
    const d = new Date(date + 'T00:00:00'); const y = d.getFullYear(), mo = d.getMonth();
    const first = y + '-' + pad2(mo + 1) + '-01'; const start = mondayOf(first);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }
  function meetingRoomName(id) { const r = S().meetingRooms.find((x) => x.id === id); return r ? r.name : '—'; }
  function mtPrice(m) { const r = S().meetingRooms.find((x) => x.id === m.roomId); const h = (parseInt(m.end) - parseInt(m.start)); return (r ? r.price : 0) * h; }
  function vMeeting() {
    const s = S(), ui = U(); const view = ui.meetingView || 'day'; const date = ui.meetingDate || s.today;
    let label = '';
    let main = '';
    if (view === 'day') {
      label = `${date.slice(5)} ${weekday(date)}`;
      const dayList = s.meetings.filter((m) => m.date === date);
      let grid = `<div class="mt-day"><div></div>${Array.from({ length: HOUR_END - HOUR_START }, (_, i) => `<div class="mt-head">${hourLabel(HOUR_START + i)}</div>`).join('')}`;
      s.meetingRooms.forEach((rm, ri) => {
        grid += `<div class="mt-room-label"><b>${esc(rm.name)}</b><small>${rm.capacity}人·${rm.floor}·${money(rm.price)}/时</small></div>`;
        const list = dayList.filter((m) => m.roomId === rm.id).sort((a, b) => a.start.localeCompare(b.start));
        const covered = new Set(); list.forEach((m) => { for (let h = parseInt(m.start); h < parseInt(m.end); h++) covered.add(h); });
        let h = HOUR_START;
        while (h < HOUR_END) {
          const b = list.find((m) => parseInt(m.start) === h);
          if (b) {
            const span = parseInt(b.end) - parseInt(b.start);
            grid += `<button class="mt-blk m${ri + 1}" style="grid-column:span ${span}" data-act="meeting-open" data-id="${b.id}"><b>${esc(b.title)}</b><small>${b.start}–${b.end} · ${esc(b.applicant)}</small></button>`;
            h = parseInt(b.end);
          } else if (covered.has(h)) { h += 1; }
          else { grid += `<button class="mt-cell free" data-act="meeting-new" data-date="${date}" data-room="${rm.id}" data-start="${hourLabel(h)}" title="新增预订">＋</button>`; h += 1; }
        }
      });
      grid += `</div>`;
      main = `<div class="card"><div class="card-head"><div><h3><span class="ci">${ico('calendar', 16)}</span> ${date.slice(5)} ${weekday(date)} · 会议室日程</h3><div class="ch-sub">点击空白时段可快速新增预订，点击色块查看预订详情</div></div><span class="tag-mini">${dayList.length} 场预订</span></div><div class="card-body">${grid}<div class="callout mt12">${ico('info', 15)}<span>可预订时段 09:00 — 18:00，预约时长为 1 小时起；同一会议室同一时段不可重复预订。</span></div></div></div>`;
    } else if (view === 'week') {
      const start = mondayOf(date); const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      label = `${start.slice(5)} — ${days[6].slice(5)}`;
      let grid = `<div class="mt-week"><div></div>${days.map((d) => `<div class="mt-head ${d === s.today ? 'strong' : ''}">${d.slice(5)} ${weekday(d)}</div>`).join('')}`;
      s.meetingRooms.forEach((rm) => {
        grid += `<div class="mt-room-label"><b>${esc(rm.name)}</b><small>${rm.capacity}人·${rm.floor}·${money(rm.price)}/时</small></div>`;
        days.forEach((d) => {
          const list = s.meetings.filter((m) => m.roomId === rm.id && m.date === d).sort((a, b) => a.start.localeCompare(b.start));
          grid += `<div class="wk-col ${d === s.today ? 'today' : ''}" data-act="meeting-new" data-date="${d}" data-room="${rm.id}" title="点击空白区域新增预订">${list.length ? list.map((b) => `<button class="wk-bk" data-act="meeting-open" data-id="${b.id}">${esc(b.title)}<small>${b.start}–${b.end} · ${esc(b.applicant)}</small></button>`).join('') : `<span class="small muted" style="opacity:.6">＋ 添加预订</span>`}</div>`;
        });
      });
      grid += `</div>`;
      main = `<div class="card"><div class="card-head"><div><h3><span class="ci">${ico('calendar', 16)}</span> 会议室周视图</h3><div class="ch-sub">${start.slice(5)} — ${days[6].slice(5)} · 点击预订可查看详情，点击空白区域可新增预订</div></div><span class="tag-mini">${s.meetings.filter((m) => m.date >= start && m.date <= days[6]).length} 场预订</span></div><div class="card-body">${grid}</div></div>`;
    } else {
      const d = new Date(date + 'T00:00:00'); const y = d.getFullYear(), mo = d.getMonth();
      label = `${y} 年 ${mo + 1} 月`;
      const days = monthMatrix(date);
      const wk = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
      let grid = `<div class="mt-month">${wk.map((x) => `<div class="mt-mh">${x}</div>`).join('')}`;
      days.forEach((dd) => {
        const inM = dd.slice(0, 7) === date.slice(0, 7);
        const ddList = s.meetings.filter((m) => m.date === dd);
        grid += `<button class="mt-md ${inM ? '' : 'other'} ${dd === s.today ? 'today' : ''}" data-act="meeting-day" data-date="${dd}"><span class="md-day">${parseInt(dd.slice(8), 10)}</span>${inM ? ddList.slice(0, 2).map((b) => `<span class="md-bk">${esc(b.title)}</span>`).join('') : ''}${inM && ddList.length > 2 ? `<span class="md-more">+${ddList.length - 2} 场</span>` : ''}</button>`;
      });
      grid += `</div>`;
      main = `<div class="card"><div class="card-head"><div><h3><span class="ci">${ico('calendar', 16)}</span> 会议室月视图</h3><div class="ch-sub">${y} 年 ${mo + 1} 月 · 点击日期可查看当日会议安排</div></div><span class="tag-mini">${s.meetings.filter((m) => m.date.slice(0, 7) === date.slice(0, 7)).length} 场预订</span></div><div class="card-body">${grid}</div></div>`;
    }
    const side = `<div class="mt-side">
      <div class="card"><div class="card-head"><h3><span class="ci">${ico('door', 16)}</span> 会议室资源</h3></div><div class="card-body" style="display:grid;gap:8px">
        ${s.meetingRooms.map((rm) => `<div class="mt-room-card"><span class="mr-ico">${ico('calendar', 16)}</span><div style="flex:1;min-width:0"><b>${esc(rm.name)} · ${rm.capacity} 人</b><small>${rm.floor} · ${esc(rm.desc)}</small></div><span class="mr-price">${money(rm.price)}<small style="font-family:var(--font);font-size:9px;color:#9aa5af"> /时</small></span></div>`).join('')}
      </div></div>
      <div class="card"><div class="card-head"><h3><span class="ci">${ico('sparkles', 16)}</span> 预订须知</h3></div><div class="card-body"><div class="dr-rows">
        <div class="dr-row"><span class="lbl">可预订时段</span><span class="amt" style="font-size:12px">09:00 — 18:00</span></div>
        <div class="dr-row"><span class="lbl">最短时长</span><span class="amt" style="font-size:12px">1 小时</span></div>
        <div class="dr-row"><span class="lbl">计费方式</span><span class="amt" style="font-size:12px">按小时计费</span></div>
        <div class="dr-row"><span class="lbl">今日预订</span><span class="amt" style="font-size:12px">${s.meetings.filter((m) => m.date === s.today).length} 场</span></div>
      </div><div class="dr-note">会议室费用可在客人账单中以「会议室」消费项目入账。</div></div></div>
    </div>`;
    return `${PMS.pageHead('会议室', '会议室预订 · 日 / 周 / 月三种视图', `<button class="btn btn-primary" data-act="meeting-new">${ico('plus', 15)} 新增会议室预订</button>`)}
      <div class="flex between aic wrap mb12" style="gap:10px">
        <div class="flex aic gap8"><div class="seg">${[['day', '日视图'], ['week', '周视图'], ['month', '月视图']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-act="meeting-view" data-view="${k}">${l}</button>`).join('')}</div>
          <button class="icon-btn light" data-act="meeting-nav" data-dir="-1" title="上一页">${ico('chevronLeft', 17)}</button>
          <b style="font-family:var(--serif);font-size:15px;color:#1c3044;min-width:150px;text-align:center">${label}</b>
          <button class="icon-btn light" data-act="meeting-nav" data-dir="1" title="下一页">${ico('chevronRight', 17)}</button>
          <button class="btn btn-sm btn-ghost" data-act="meeting-today">回到今天</button></div>
        <span class="small muted">${ico('clock', 13)} 营业日 ${s.today} ${weekday(s.today)}</span>
      </div>
      <div class="mt-layout">${main}${side}</div>`;
  }
  PMS.views.meeting = vMeeting;
  PMS.acts['meeting-view'] = (el) => { U().meetingView = el.dataset.view; PMS.render(); };
  PMS.acts['meeting-nav'] = (el) => {
    const dir = Number(el.dataset.dir), view = U().meetingView || 'day', cur = U().meetingDate || S().today;
    let nd;
    if (view === 'week') nd = addDays(cur, 7 * dir);
    else if (view === 'month') { const d = new Date(cur + 'T00:00:00'); d.setDate(1); d.setMonth(d.getMonth() + dir); nd = d.toISOString().slice(0, 10); }
    else nd = addDays(cur, dir);
    U().meetingDate = nd; PMS.render();
  };
  PMS.acts['meeting-today'] = () => { U().meetingDate = S().today; U().meetingView = 'day'; PMS.render(); };
  PMS.acts['meeting-day'] = (el) => { U().meetingDate = el.dataset.date; U().meetingView = 'day'; PMS.render(); };
  PMS.acts['meeting-open'] = (el) => {
    const m = S().meetings.find((x) => x.id === el.dataset.id); if (!m) return;
    const rm = S().meetingRooms.find((x) => x.id === m.roomId);
    const hrs = parseInt(m.end) - parseInt(m.start);
    modal(`<div class="flex aic gap8 mb12"><span class="avatar">${esc(initials(m.applicant))}</span><div><b style="font-size:14px;color:#1b2e42">${esc(m.title)}</b><div class="small muted">${esc(m.applicant)} · ${esc(rm.name)}</div></div><span class="chip chip-blue" style="margin-left:auto"><i></i>已确认</span></div>
      <div class="dr-kv"><div><small>日期</small><b>${m.date.slice(5)} ${weekday(m.date)}</b></div><div><small>时间</small><b>${m.start} — ${m.end}（${hrs} 小时）</b></div><div><small>会议室</small><b>${esc(rm.name)} · ${rm.floor} · ${rm.capacity} 人</b></div><div><small>费用</small><b>${money(hrs * rm.price)}（${money(rm.price)}/时）</b></div></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-act="close-modal">关闭</button><button class="btn btn-danger" data-act="meeting-cancel" data-id="${m.id}">取消预订</button></div>`, { title: '会议室预订详情', size: 'modal-md' });
  };
  PMS.acts['meeting-cancel'] = (el) => {
    const m = S().meetings.find((x) => x.id === el.dataset.id); if (!m) return;
    confirmDialog({ head: '取消会议室预订', title: `确认取消「${m.title}」？`, text: `将释放 ${m.date.slice(5)} ${m.start}–${m.end} 的 ${meetingRoomName(m.roomId)} 时段。`, okText: '确认取消', danger: true, onOk: () => {
      const s = S(); const i = s.meetings.findIndex((x) => x.id === m.id); if (i >= 0) s.meetings.splice(i, 1);
      logAction('会议室', `取消会议室预订「${m.title}」（${meetingRoomName(m.roomId)} · ${m.date.slice(5)} ${m.start}–${m.end}）`); PMS.save(); closeModal(); toast('会议室预订已取消'); PMS.render();
    } });
  };
  PMS.acts['meeting-new'] = (el) => openMeetingNew(el.dataset);
  function hourOptions(from, to) { let o = ''; for (let h = from; h <= to; h++) o += `<option value="${hourLabel(h)}">${hourLabel(h)}</option>`; return o; }
  function openMeetingNew(ds) {
    ds = ds || {}; const s = S();
    const date = ds.date || U().meetingDate || s.today;
    const roomId = ds.room || s.meetingRooms[0].id;
    const start = ds.start || '09:00';
    let end = hourLabel(Math.min(HOUR_END, parseInt(start) + 1));
    modal(`<form data-form="new-meeting">
      <div class="form-row"><label class="field"><span>会议室</span><select name="roomId">${s.meetingRooms.map((r) => `<option value="${r.id}" ${r.id === roomId ? 'selected' : ''}>${esc(r.name)} · ${r.capacity} 人 · ${money(r.price)}/时</option>`).join('')}</select></label>
      <label class="field"><span>日期</span><input type="date" name="date" value="${date}"></label></div>
      <div class="form-row-3"><label class="field"><span>开始时间</span><select name="start">${hourOptions(HOUR_START, HOUR_END - 1)}</select></label><label class="field"><span>结束时间</span><select name="end">${hourOptions(HOUR_START + 1, HOUR_END)}</select></label></div>
      <label class="field"><span>会议主题 <em style="color:#c05a4d">*</em></span><input type="text" name="title" placeholder="如：年度渠道合作洽谈" required><div class="form-err" id="mt-err" hidden></div></label>
      <label class="field"><span>申请人</span><input type="text" name="applicant" value="${esc(s.session.user.name)}"></label>
      <div class="form-hint" style="margin-bottom:6px">可预订时段 09:00 — 18:00；提交前系统会自动检查该会议室在该时段是否已被预订。</div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 确认预订</button></div>
    </form>`, { title: '新增会议室预订', size: 'modal-md' });
    setTimeout(() => { const f = document.querySelector('form[data-form="new-meeting"]'); if (f) { const st = f.start; if (st) st.value = start; const en = f.end; if (en) en.value = end; } }, 40);
  }
  PMS.forms['new-meeting'] = (f) => {
    const err = document.getElementById('mt-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const title = f.title.value.trim(); if (!title) return fail('请输入会议主题');
    if (f.end.value <= f.start.value) return fail('结束时间必须晚于开始时间');
    const date = f.date.value, roomId = f.roomId.value, start = f.start.value, end = f.end.value;
    const overlap = S().meetings.some((m) => m.roomId === roomId && m.date === date && start < m.end && end > m.start);
    if (overlap) return fail('该会议室在所选时段已有预订，请更换时间或会议室');
    if (date < S().today) return fail('不能预订过去的日期');
    const m = { id: 'mt' + Date.now(), date, roomId, start, end, title, applicant: f.applicant.value.trim() || S().session.user.name, status: 'confirmed' };
    S().meetings.push(m);
    logAction('会议室', `创建会议室预订「${title}」（${meetingRoomName(roomId)} · ${date.slice(5)} ${start}–${end}）`);
    PMS.save(); closeModal(); U().meetingDate = date; PMS.render(); toast(`会议室预订成功：${meetingRoomName(roomId)} ${date.slice(5)} ${start}–${end}`);
  };

  /* ==================== 客户管理 ==================== */
  function vGuests() {
    const s = S(), ui = U(); const q = (ui.guestQ || '').trim().toLowerCase();
    const list = s.guests.filter((g) => !q || g.name.toLowerCase().includes(q) || g.phone.includes(q) || g.level.includes(q)).sort((a, b) => b.totalSpend - a.totalSpend);
    const levelColors = { '黑金会员': 'chip-gold', '协议客户': 'chip-blue', '银卡会员': 'chip-gray', '普通客人': 'chip-gray' };
    return `${PMS.pageHead('客户管理', '客人档案 · 常客维护与消费记录', `<button class="btn btn-primary" data-act="guest-new">${ico('plus', 15)} 新增客户</button>`)}
      <div class="card"><div class="card-body" style="padding-top:16px">
        <div class="toolbar"><span class="input-icon">${ico('search', 14)}<input id="guest-search" type="text" placeholder="搜索客人姓名 / 手机号 / 等级…" value="${esc(ui.guestQ)}"></span><span class="spacer"></span><span class="muted small">共 ${list.length} 位客人档案</span></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>客人</th><th>手机号</th><th>客类</th><th>来源</th><th class="right">入住次数</th><th class="right">累计间夜</th><th class="right">累计消费</th><th>偏好</th><th class="right">操作</th></tr></thead><tbody>
          ${list.length ? list.map((g) => `<tr class="clickable" data-act="guest-open" data-id="${g.id}">
            <td><div class="guest-cell"><span class="g-av">${esc(initials(g.name))}</span><div><span class="strong">${esc(g.name)}</span><span class="sub">最近入住 ${g.lastStay ? g.lastStay.slice(5) : '—'}</span></div></div></td>
            <td>${maskPhone(g.phone)}</td><td><span class="chip ${levelColors[g.level] || 'chip-gray'}"><i></i>${esc(g.level)}</span></td><td><span class="tag-mini">${esc(g.source)}</span></td>
            <td class="right">${g.stays}</td><td class="right">${g.nights}</td><td class="right money">${money(g.totalSpend)}</td><td class="muted">${esc(g.prefer || '—')}</td>
            <td class="right"><button class="btn btn-sm btn-ghost" data-act="guest-open" data-id="${g.id}">档案</button></td></tr>`).join('') : `<tr><td colspan="9"><div class="empty-state"><div class="e-ico">${ico('users', 24)}</div><b>没有找到客人</b><span>请调整搜索关键词</span></div></td></tr>`}
        </tbody></table></div>
      </div></div>`;
  }
  PMS.views.guests = vGuests;
  PMS.acts['guest-open'] = (el) => PMS.openGuestDrawer(el.dataset.id);
  PMS.openGuestDrawer = function (id) {
    const g = S().guests.find((x) => x.id === id); if (!g) return;
    const hist = S().reservations.filter((r) => r.guest === g.name).sort((a, b) => (a.checkIn < b.checkIn ? 1 : -1));
    drawer(`<div class="dr-head"><span class="avatar lg">${esc(initials(g.name))}</span><div><h2>${esc(g.name)} <span class="chip chip-gold"><i></i>${esc(g.level)}</span></h2><div class="dr-sub">${maskPhone(g.phone)} · 来源 ${esc(g.source)} · 最近入住 ${g.lastStay ? g.lastStay.slice(5) : '—'}</div></div></div>
      <div class="dr-section"><h4>档案概览</h4><div class="dr-kv">
        <div><small>累计入住</small><b>${g.stays} 次 · ${g.nights} 间夜</b></div><div><small>累计消费</small><b>${money(g.totalSpend)}</b></div>
        <div><small>常客偏好</small><b>${esc(g.prefer || '—')}</b></div><div><small>客类</small><b>${esc(g.level)}</b></div>
      </div></div>
      <div class="dr-section"><h4>入住记录（${hist.length}）</h4><div class="dr-rows">
        ${hist.map((r) => `<div class="dr-row"><span class="lbl">${ico('bed', 14)} <span><b style="font-size:11.5px">${r.roomNo || '—'} 房 · ${esc(roomTypeName(r.roomTypeId))}</b><span class="small muted" style="display:block">${r.code} · ${shortDate(r.checkIn)} → ${shortDate(r.checkOut)}</span></span></span><span class="amt">${money(r.total)} ${statusChip(r.status)}</span></div>`).join('')}
      </div></div>
      <div class="dr-actions"><button class="btn btn-primary" data-act="guest-book" data-id="${g.id}">${ico('plus', 15)} 为客人新建预订</button><button class="btn btn-ghost" data-act="guest-edit" data-id="${g.id}">编辑偏好</button></div>
      <div class="dr-note">${ico('info', 13)} 客史档案会自动汇总该客人的所有订单；新建预订时会自动匹配客人信息。</div>`);
  };
  PMS.acts['guest-book'] = (el) => { closeDrawer(); U().orderStatus = 'all'; PMS.go('orders'); if (PMS.currentRoute() === 'orders') PMS.render(); setTimeout(() => { const b = document.querySelector('[data-act="new-order"]'); if (b) b.click(); }, 60); };
  PMS.acts['guest-edit'] = (el) => {
    const g = S().guests.find((x) => x.id === el.dataset.id); if (!g) return;
    modal(`<form data-form="edit-guest"><input type="hidden" name="id" value="${g.id}"><label class="field"><span>常客偏好</span><input type="text" name="prefer" value="${esc(g.prefer || '')}" placeholder="如：高楼层无烟房、喜欢荞麦枕"></label><div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">保存</button></div></form>`, { title: '编辑客人偏好', size: 'modal-sm' });
  };
  PMS.forms['edit-guest'] = (f) => { const g = S().guests.find((x) => x.id === f.id.value); if (!g) return; g.prefer = f.prefer.value.trim(); logAction('客户管理', `更新客人「${g.name}」偏好`); PMS.save(); closeModal(); toast('客人偏好已更新'); PMS.render(); PMS.openGuestDrawer(g.id); };
  PMS.acts['guest-new'] = () => {
    modal(`<form data-form="new-guest"><div class="form-row"><label class="field"><span>客人姓名 <em style="color:#c05a4d">*</em></span><input type="text" name="name" placeholder="姓名" required></label><label class="field"><span>手机号 <em style="color:#c05a4d">*</em></span><input type="tel" name="phone" maxlength="11" placeholder="11 位手机号" required></label></div>
      <div class="form-row"><label class="field"><span>客类</span><select name="level"><option>普通客人</option><option>银卡会员</option><option>金卡会员</option><option>黑金会员</option><option>协议客户</option></select></label><label class="field"><span>来源</span><select name="source">${S().sources.filter((x) => x.enabled).map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label></div>
      <label class="field"><span>常客偏好</span><input type="text" name="prefer" placeholder="如：高楼层、无烟房"></label><div class="form-err" id="ng-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 保存客户</button></div></form>`, { title: '新增客户', size: 'modal-md' });
  };
  PMS.forms['new-guest'] = (f) => {
    const err = document.getElementById('ng-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const name = f.name.value.trim(), phone = f.phone.value.trim();
    if (!name) return fail('请输入客人姓名');
    if (!/^1\d{10}$/.test(phone)) return fail('请输入正确的 11 位手机号');
    if (S().guests.some((g) => g.phone === phone)) return fail('该手机号已存在客户档案');
    const g = { id: 'g' + Date.now(), name, phone, level: f.level.value, source: f.source.value, stays: 0, totalSpend: 0, nights: 0, lastStay: '', prefer: f.prefer.value.trim(), note: '' };
    S().guests.push(g); logAction('客户管理', `新增客户档案「${name}」`); PMS.save(); closeModal(); toast('客户档案已创建'); PMS.render();
  };
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'guest-search') { U().guestQ = e.target.value; const el = e.target; clearTimeout(window.__guestT); window.__guestT = setTimeout(() => { PMS.render(); const n = document.getElementById('guest-search'); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (x) {} } }, 150); }
  });

  /* ==================== 系统设置 ==================== */
  const MODULES = ['房态管理', '订单管理', '前台接待', '收银账务', '夜审中心', '报表中心', '会议室', '客户管理', '系统设置'];
  function vSettings() {
    const s = S(), ui = U();
    const tabs = [['roomtypes', '房型与房间', ico('bed', 15), s.roomTypes.length], ['rates', '价格管理', ico('wallet', 15), s.roomTypes.length], ['staff', '员工与角色', ico('users', 15), s.staff.length], ['pay', '支付方式', ico('card', 15), s.paymentMethods.length], ['source', '客人来源', ico('arrowDown', 15), s.sources.length], ['features', '个性功能库', ico('sparkles', 15), s.features.length], ['stores', '门店管理', ico('building', 15), (s.stores || []).length], ['logs', '操作日志', ico('clipboard', 15), s.logs.length]];
    let body = '';
    if (ui.settingsTab === 'roomtypes') {
      body = `<div class="card"><div class="card-head"><h3><span class="ci">${ico('bed', 16)}</span> 房型与房间配置</h3><span class="tag-mini">${s.rooms.length} 间客房 · ${s.roomTypes.length} 种房型</span></div><div class="card-body">
        <div class="table-wrap"><table class="tbl"><thead><tr><th>房型</th><th>楼层</th><th class="right">房量</th><th>面积</th><th>床型</th><th class="right">平日价</th><th class="right">周末价</th><th class="right">节假日价</th><th class="right">操作</th></tr></thead><tbody>
        ${s.roomTypes.map((t) => `<tr><td><div class="flex aic gap8"><span class="g-av">${ico('bed', 13)}</span><div><span class="strong">${esc(t.name)}</span><span class="sub">${esc(t.desc)}</span></div></div></td><td>${t.floor}F</td><td class="right">${t.pool} 间</td><td>${esc(t.size)}</td><td>${esc(t.bed)}</td><td class="right money">${money(t.price)}</td><td class="right money">${money(t.weekend)}</td><td class="right money">${money(t.holiday)}</td><td class="right"><button class="btn btn-sm btn-ghost" data-act="rate-edit" data-id="${t.id}">${ico('edit', 12)} 编辑</button></td></tr>`).join('')}
        </tbody></table></div>
        <div class="callout mt12">${ico('info', 15)}<span>房型价格修改后会立即生效于新订单；已产生的在住账单按入住时的价格结算。房间号可在「房态管理」中查看。</span></div>
      </div></div>`;
    } else if (ui.settingsTab === 'rates') {
      const days = Array.from({ length: 7 }, (_, i) => addDays(s.today, i));
      body = `<div class="card"><div class="card-head"><h3><span class="ci">${ico('wallet', 16)}</span> 价格体系</h3><span class="tag-mini">平日价 / 周末价 / 节假日价</span></div><div class="card-body">
        <div class="table-wrap"><table class="tbl"><thead><tr><th>房型</th><th class="right">平日价</th><th class="right">周末价</th><th class="right">节假日价</th><th class="right">周末上浮</th><th class="right">操作</th></tr></thead><tbody>
        ${s.roomTypes.map((t) => `<tr><td><span class="strong">${esc(t.name)}</span><span class="sub">${t.pool} 间 · ${esc(t.bed)}</span></td><td class="right money">${money(t.price)}</td><td class="right money">${money(t.weekend)}</td><td class="right money">${money(t.holiday)}</td><td class="right">${Math.round((t.weekend / t.price - 1) * 100)}%</td><td class="right"><button class="btn btn-sm btn-ghost" data-act="rate-edit" data-id="${t.id}">${ico('edit', 12)} 调价</button></td></tr>`).join('')}
        </tbody></table></div>
        <h3 style="font-size:12.5px;color:#1c3044;margin:16px 0 8px">未来 7 天价格日历</h3>
        <div class="quick-grid" style="grid-template-columns:repeat(7,1fr)">${days.map((d) => { const wk = new Date(d + 'T00:00:00').getDay(); const isWk = wk === 0 || wk === 6; return `<div style="border:1px solid var(--line);border-radius:12px;padding:9px 10px;background:${d === s.today ? '#fffdf7' : '#fff'}"><small style="font-size:10px;color:#8a96a4;display:block">${d.slice(5)} ${weekday(d)}${d === s.today ? ' · 今天' : ''}</small><b style="font-family:var(--serif);font-size:15px;color:#1c3044;display:block;margin-top:3px">${money(isWk ? s.roomTypes[0].weekend : s.roomTypes[0].price)}<span style="font-family:var(--font);font-size:9.5px;color:#8a96a4;font-weight:400"> 起</span></b></div>`; }).join('')}</div>
        <div class="callout mt12">${ico('info', 15)}<span>价格日历展示「云栖大床房」的价格示例；所有房型均按平日 / 周末 / 节假日三档价格自动计费。</span></div>
      </div></div>`;
    } else if (ui.settingsTab === 'staff') {
      body = `<div class="card mb16"><div class="card-head"><h3><span class="ci">${ico('users', 16)}</span> 员工账号</h3><button class="btn btn-sm btn-primary" data-act="staff-new">${ico('plus', 13)} 新增员工</button></div><div class="card-body">
        <div class="table-wrap"><table class="tbl"><thead><tr><th>员工</th><th>登录账号</th><th>角色</th><th>部门</th><th>手机号</th><th>状态</th><th class="right">操作</th></tr></thead><tbody>
        ${s.staff.map((x) => `<tr><td><div class="guest-cell"><span class="g-av">${esc(initials(x.name))}</span><div><span class="strong">${esc(x.name)}</span><span class="sub">入职 ${x.joined || '—'}</span></div></div></td><td>${esc(x.account)}</td><td><span class="tag-mini">${esc(x.role)}</span></td><td>${esc(x.dept)}</td><td>${maskPhone(x.phone)}</td><td>${x.status === 'active' ? '<span class="chip chip-green"><i></i>启用</span>' : '<span class="chip chip-red"><i></i>已停用</span>'}</td><td class="right"><button class="btn btn-sm btn-ghost" data-act="staff-toggle" data-id="${x.id}">${x.status === 'active' ? '停用' : '启用'}</button></td></tr>`).join('')}
        </tbody></table></div></div></div>
        <div class="card"><div class="card-head"><h3><span class="ci">${ico('lock', 16)}</span> 角色与授权</h3><div class="flex aic gap8"><span class="tag-mini">${s.roles.length} 个角色</span><button class="btn btn-sm btn-ghost" data-act="role-new">${ico('plus', 12)} 新增角色</button></div></div><div class="card-body"><div class="role-grid">${s.roles.map((r) => `<div class="role-card"><div class="rc-top"><b>${esc(r.name)}</b><span class="flex aic gap8"><button class="link-btn" data-act="role-edit" data-id="${r.id}">编辑权限</button><button class="link-btn" data-act="role-delete" data-id="${r.id}" style="color:#b04a40">删除</button></span></div><small>${esc(r.desc)}</small><div class="perm-tags">${r.perms.map((p) => `<span class="perm-tag">${esc(p)}</span>`).join('')}</div></div>`).join('')}</div></div></div>`;
    } else if (ui.settingsTab === 'pay') {
      body = `<div class="card"><div class="card-head"><h3><span class="ci">${ico('card', 16)}</span> 支付方式</h3><span class="tag-mini">启用后可用于收银收款</span></div><div class="card-body">
        ${s.paymentMethods.map((p) => `<div class="config-row"><span class="kpi-ico">${ico('card', 15)}</span><div class="cr-main"><b>${esc(p.name)}</b><small>${esc(p.desc)} · 手续费 ${esc(p.fee)}</small></div><button class="toggle ${p.enabled ? 'on' : ''}" data-act="pay-toggle" data-id="${p.id}" aria-label="切换${esc(p.name)}"></button></div>`).join('')}
        <div class="callout mt12">${ico('info', 15)}<span>收银台「收款」弹窗只会显示已启用的支付方式；请至少保留一种启用中的支付方式。</span></div>
      </div></div>`;
    } else if (ui.settingsTab === 'source') {
      body = `<div class="card"><div class="card-head"><h3><span class="ci">${ico('arrowDown', 16)}</span> 客人来源 / 客源渠道</h3><button class="btn btn-sm btn-primary" data-act="source-new">${ico('plus', 13)} 新增来源</button></div><div class="card-body">
        ${s.sources.map((p) => `<div class="config-row"><span class="kpi-ico">${ico('users', 15)}</span><div class="cr-main"><b>${esc(p.name)}</b><small>佣金比例 ${esc(p.commission)} · ${p.enabled ? '可用于新订单' : '已停用'}</small></div><button class="toggle ${p.enabled ? 'on' : ''}" data-act="source-toggle" data-id="${p.id}" aria-label="切换${esc(p.name)}"></button></div>`).join('')}
        <div class="callout mt12">${ico('info', 15)}<span>客人来源同时用于「新增预订」的渠道选择与报表中心的客源分析。</span></div>
      </div></div>`;
    } else if (ui.settingsTab === 'features') {
      body = `<div class="card"><div class="card-head"><h3><span class="ci">${ico('sparkles', 16)}</span> 个性功能库</h3><span class="tag-mini">按酒店经营需要开启</span></div><div class="card-body"><div class="feat-grid">
        ${s.features.map((x) => `<div class="feat-card"><span class="fc-ico">${ico(x.enabled ? 'spark' : 'lock', 15)}</span><div><b>${esc(x.name)}</b><small>${esc(x.desc)}</small></div><button class="toggle fc-tog ${x.enabled ? 'on' : ''}" data-act="feature-toggle" data-key="${x.key}" aria-label="切换${esc(x.name)}"></button></div>`).join('')}
      </div><div class="callout mt12">${ico('info', 15)}<span>已开启的个性功能会参与前台业务流程：例如关闭「早餐券管理」后，早餐明细报表将不再统计。</span></div></div></div>`;
    } else if (ui.settingsTab === 'stores') {
      body = `<div class="card"><div class="card-head"><h3><span class="ci">${ico('building', 16)}</span> 门店管理</h3><button class="btn btn-sm btn-primary" data-act="store-new">${ico('plus', 13)} 新增门店</button></div><div class="card-body">
        <div class="table-wrap"><table class="tbl"><thead><tr><th>门店</th><th>地址</th><th class="right">客房数</th><th>店长</th><th>联系电话</th><th>开业时间</th><th>状态</th></tr></thead><tbody>
        ${(s.stores || []).map((st) => `<tr><td><div class="flex aic gap8"><span class="g-av">${ico('building', 13)}</span><div><span class="strong">${esc(st.name)}</span><span class="sub">编号 ${esc(st.id)}</span></div></div></td><td>${esc(st.address)}</td><td class="right">${st.rooms} 间</td><td>${esc(st.manager)}</td><td>${esc(st.phone || '—')}</td><td>${esc(st.opened || '—')}</td><td>${st.status === 'active' ? '<span class="chip chip-green"><i></i>营业中</span>' : '<span class="chip chip-gray"><i></i>筹备中</span>'}</td></tr>`).join('')}
        </tbody></table></div>
        <div class="callout mt12">${ico('info', 15)}<span>当前登录门店为「云栖酒店 · 栖云路店」；新增门店后可在此统一查看门店信息。</span></div>
      </div></div>`;
    } else {
      body = `<div class="card"><div class="card-head"><div><h3><span class="ci">${ico('clipboard', 16)}</span> 操作日志</h3><div class="ch-sub">记录登录账号在前台、收银、夜审与设置中的所有关键操作</div></div><button class="btn btn-sm btn-ghost" data-act="logs-export">${ico('download', 13)} 导出日志</button></div><div class="card-body"><div class="table-wrap" style="max-height:540px;overflow:auto"><table class="tbl"><thead><tr><th>时间</th><th>操作人</th><th>模块</th><th>操作内容</th><th>IP</th></tr></thead><tbody>
        ${s.logs.slice(0, 40).map((l) => `<tr><td class="nowrap">${esc(l.time)}</td><td><span class="tag-mini">${esc(l.user)}</span></td><td>${esc(l.module)}</td><td>${esc(l.action)}</td><td class="muted">${esc(l.ip)}</td></tr>`).join('')}
        </tbody></table></div></div></div>`;
    }
    return `${PMS.pageHead('系统设置', '房型房间 · 价格 · 员工角色 · 支付 · 来源 · 功能 · 日志', `<button class="btn btn-ghost" data-act="settings-export">${ico('download', 15)} 导出配置</button>`)}
      <div class="settings-grid"><div class="set-nav">${tabs.map(([k, l, ic, cnt]) => `<button class="${ui.settingsTab === k ? 'on' : ''}" data-act="settings-tab" data-tab="${k}">${ic} ${l}<span class="sn-count">${cnt}</span></button>`).join('')}</div><div>${body}</div></div>`;
  }
  PMS.views.settings = vSettings;
  PMS.acts['settings-tab'] = (el) => { U().settingsTab = el.dataset.tab; PMS.render(); };
  PMS.acts['settings-export'] = () => toast('系统配置已导出（演示）');
  PMS.acts['store-new'] = () => {
    modal(`<form data-form="new-store"><div class="callout blue mb12">${ico('building', 15)}<span>新增一家门店，保存后可在「门店管理」列表中查看。</span></div>
      <label class="field"><span>门店名称 <em style="color:#c05a4d">*</em></span><input type="text" name="name" placeholder="如：云栖酒店 · 高铁站店" required></label>
      <label class="field"><span>门店地址 <em style="color:#c05a4d">*</em></span><input type="text" name="address" placeholder="省 / 市 / 区 / 街道门牌" required></label>
      <div class="form-row-3"><label class="field"><span>客房数</span><input type="number" name="rooms" min="1" value="40"></label><label class="field"><span>店长</span><input type="text" name="manager" value="${esc(S().session.user.name)}"></label><label class="field"><span>联系电话</span><input type="text" name="phone" placeholder="区号-电话"></label></div>
      <div class="form-err" id="st-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 保存门店</button></div></form>`, { title: '新增门店', size: 'modal-md' });
  };
  PMS.forms['new-store'] = (f) => {
    const err = document.getElementById('st-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const name = f.name.value.trim(), address = f.address.value.trim();
    if (!name) return fail('请输入门店名称');
    if (!address) return fail('请输入门店地址');
    const s = S(); s.stores = s.stores || [];
    if (s.stores.some((x) => x.name === name)) return fail('该门店名称已存在');
    s.stores.push({ id: 'st' + Date.now(), name, short: name, address, rooms: Math.max(1, Number(f.rooms.value) || 40), manager: f.manager.value.trim() || s.session.user.name, phone: f.phone.value.trim() || '—', opened: s.today, status: 'active' });
    logAction('系统设置', `新增门店「${name}」（${address}）`); PMS.save(); closeModal(); toast(`门店「${name}」已创建`); PMS.render();
  };
  PMS.acts['logs-export'] = () => toast('操作日志已导出（演示）');
  PMS.acts['rate-edit'] = (el) => {
    const t = S().roomTypes.find((x) => x.id === el.dataset.id); if (!t) return;
    modal(`<form data-form="edit-rate"><input type="hidden" name="id" value="${t.id}"><div class="callout blue mb12">${ico('wallet', 15)}<span>调整 <b>${esc(t.name)}</b> 的门市价格，保存后立即生效。</span></div>
      <div class="form-row-3"><label class="field"><span>平日价（元）</span><input type="number" name="price" min="1" step="1" value="${t.price}"></label><label class="field"><span>周末价（元）</span><input type="number" name="weekend" min="1" step="1" value="${t.weekend}"></label><label class="field"><span>节假日价（元）</span><input type="number" name="holiday" min="1" step="1" value="${t.holiday}"></label></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">保存价格</button></div></form>`, { title: '价格调整 · ' + t.name, size: 'modal-sm' });
  };
  PMS.forms['edit-rate'] = (f) => {
    const t = S().roomTypes.find((x) => x.id === f.id.value); if (!t) return;
    const a = Number(f.price.value), b = Number(f.weekend.value), c = Number(f.holiday.value);
    if (!(a > 0) || !(b > 0) || !(c > 0)) { toast('价格必须大于 0', 'warn'); return; }
    t.price = Math.round(a); t.weekend = Math.round(b); t.holiday = Math.round(c);
    logAction('系统设置', `调整 ${t.name} 价格：平日 ${money(t.price)} / 周末 ${money(t.weekend)} / 节假日 ${money(t.holiday)}`); PMS.save(); closeModal(); toast(`${t.name} 价格已更新`); PMS.render();
  };
  PMS.acts['pay-toggle'] = (el) => {
    const p = S().paymentMethods.find((x) => x.id === el.dataset.id); if (!p) return;
    if (p.enabled && S().paymentMethods.filter((x) => x.enabled).length <= 1) { toast('请至少保留一种启用的支付方式', 'warn'); return; }
    p.enabled = !p.enabled; logAction('系统设置', `${p.enabled ? '启用' : '停用'}支付方式「${p.name}」`); PMS.save(); toast(`${p.name} 已${p.enabled ? '启用' : '停用'}`); PMS.render();
  };
  PMS.acts['source-toggle'] = (el) => {
    const p = S().sources.find((x) => x.id === el.dataset.id); if (!p) return;
    p.enabled = !p.enabled; logAction('系统设置', `${p.enabled ? '启用' : '停用'}客人来源「${p.name}」`); PMS.save(); toast(`${p.name} 已${p.enabled ? '启用' : '停用'}`); PMS.render();
  };
  PMS.acts['feature-toggle'] = (el) => {
    const p = S().features.find((x) => x.key === el.dataset.key); if (!p) return;
    p.enabled = !p.enabled; logAction('系统设置', `${p.enabled ? '开启' : '关闭'}个性功能「${p.name}」`); PMS.save(); toast(`${p.name} 已${p.enabled ? '开启' : '关闭'}`); PMS.render();
  };
  PMS.acts['source-new'] = () => {
    modal(`<form data-form="new-source"><label class="field"><span>来源名称 <em style="color:#c05a4d">*</em></span><input type="text" name="name" placeholder="如：小红书 / 抖音 / 旅行社" required></label><label class="field"><span>佣金比例</span><input type="text" name="commission" value="0%" placeholder="如 8%"></label><div class="form-err" id="ns-err" hidden></div><div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">保存</button></div></form>`, { title: '新增客人来源', size: 'modal-sm' });
  };
  PMS.forms['new-source'] = (f) => {
    const name = f.name.value.trim(); const err = document.getElementById('ns-err');
    if (!name) { err.textContent = '请输入来源名称'; err.hidden = false; return; }
    if (S().sources.some((x) => x.name === name)) { err.textContent = '该来源已存在'; err.hidden = false; return; }
    S().sources.push({ id: 'src' + Date.now(), name, enabled: true, commission: f.commission.value.trim() || '0%' });
    logAction('系统设置', `新增客人来源「${name}」`); PMS.save(); closeModal(); toast('客人来源已新增'); PMS.render();
  };
  PMS.acts['staff-toggle'] = (el) => {
    const x = S().staff.find((s2) => s2.id === el.dataset.id); if (!x) return;
    if (x.account === S().session.user.account) { toast('不能停用当前登录账号', 'warn'); return; }
    x.status = x.status === 'active' ? 'disabled' : 'active';
    logAction('系统设置', `${x.status === 'active' ? '启用' : '停用'}员工账号「${x.name}」`); PMS.save(); toast(`账号「${x.name}」已${x.status === 'active' ? '启用' : '停用'}`); PMS.render();
  };
  PMS.acts['staff-new'] = () => {
    const roles = S().roles.map((r) => r.name);
    modal(`<form data-form="new-staff"><div class="form-row"><label class="field"><span>员工姓名 <em style="color:#c05a4d">*</em></span><input type="text" name="name" required></label><label class="field"><span>登录账号 <em style="color:#c05a4d">*</em></span><input type="text" name="account" placeholder="字母 / 数字" required></label></div><div class="form-row"><label class="field"><span>角色</span><select name="role">${roles.map((r) => `<option ${r === '前台接待' ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label><label class="field"><span>部门</span><input type="text" name="dept" value="前厅部"></label></div><label class="field"><span>手机号</span><input type="tel" name="phone" maxlength="11" placeholder="11 位手机号"></label><div class="form-err" id="nst-err" hidden></div><div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">保存员工</button></div></form>`, { title: '新增员工', size: 'modal-md' });
  };
  PMS.forms['new-staff'] = (f) => {
    const name = f.name.value.trim(), account = f.account.value.trim(); const err = document.getElementById('nst-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    if (!name) return fail('请输入员工姓名');
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(account)) return fail('登录账号为 3–16 位字母、数字或下划线');
    if (S().staff.some((x) => x.account === account)) return fail('该登录账号已存在');
    S().staff.push({ id: 's' + Date.now(), name, role: f.role.value, dept: f.dept.value.trim() || '前厅部', phone: f.phone.value.trim() || '13800000000', account, status: 'active', joined: S().today });
    logAction('系统设置', `新增员工「${name}」并分配角色「${f.role.value}」`); PMS.save(); closeModal(); toast(`员工「${name}」已创建`); PMS.render();
  };
  PMS.acts['role-new'] = () => {
    modal(`<form data-form="new-role"><div class="callout blue mb12">${ico('lock', 15)}<span>创建一个新角色并勾选可访问的模块；保存后可在新增员工时选择该角色。</span></div>
      <div class="form-row"><label class="field"><span>角色名称 <em style="color:#c05a4d">*</em></span><input type="text" name="name" placeholder="如：夜班主管" required></label><label class="field"><span>角色说明</span><input type="text" name="desc" placeholder="一句话描述该角色职责"></label></div>
      <div class="form-row" style="grid-template-columns:1fr 1fr;gap:4px 12px">${MODULES.map((m) => `<label class="check" style="font-size:12px;padding:6px 2px"><input type="checkbox" name="perm" value="${esc(m)}" ${['房态管理', '前台接待', '订单管理'].includes(m) ? 'checked' : ''}><span>${esc(m)}</span></label>`).join('')}</div>
      <div class="form-err" id="nr-err" hidden></div>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">${ico('check', 15)} 保存角色</button></div></form>`, { title: '新增角色', size: 'modal-md' });
  };
  PMS.forms['new-role'] = (f) => {
    const err = document.getElementById('nr-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
    const name = f.name.value.trim();
    if (!name) return fail('请输入角色名称');
    if (S().roles.some((r) => r.name === name)) return fail('该角色名称已存在');
    const perms = [...f.querySelectorAll('input[name="perm"]:checked')].map((x) => x.value);
    if (!perms.length) return fail('请至少勾选一个模块');
    S().roles.push({ id: 'r' + Date.now(), name, desc: f.desc.value.trim() || '自定义角色', perms: perms.length === MODULES.length ? ['全部模块'] : perms });
    logAction('系统设置', `新增角色「${name}」并完成模块授权`); PMS.save(); closeModal(); toast(`角色「${name}」已创建`); PMS.render();
  };
  PMS.acts['role-delete'] = (el) => {
    const r = S().roles.find((x) => x.id === el.dataset.id); if (!r) return;
    const used = S().staff.filter((x) => x.role === r.name);
    if (used.length) { toast(`该角色下的员工（${used.map((x) => x.name).join('、')}）请先调整角色`, 'warn'); return; }
    confirmDialog({ head: '删除角色', title: `确认删除角色「${r.name}」？`, text: '删除后无法恢复，该角色的模块授权将一并移除。', okText: '确认删除', danger: true, onOk: () => {
      const s = S(); s.roles = s.roles.filter((x) => x.id !== r.id); logAction('系统设置', `删除角色「${r.name}」`); PMS.save(); toast(`角色「${r.name}」已删除`); PMS.render();
    } });
  };
  PMS.acts['role-edit'] = (el) => {
    const r = S().roles.find((x) => x.id === el.dataset.id); if (!r) return;
    const cur = r.perms.includes('全部模块') ? MODULES.slice() : r.perms;
    modal(`<form data-form="edit-role"><input type="hidden" name="id" value="${r.id}"><div class="callout blue mb12">${ico('lock', 15)}<span>为角色 <b>${esc(r.name)}</b> 勾选可访问的模块（角色授权）。</span></div><div class="form-row" style="grid-template-columns:1fr 1fr;gap:4px 12px">${MODULES.map((m) => `<label class="check" style="font-size:12px;padding:6px 2px"><input type="checkbox" name="perm" value="${esc(m)}" ${cur.includes(m) ? 'checked' : ''}><span>${esc(m)}</span></label>`).join('')}</div><div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" type="submit">保存授权</button></div></form>`, { title: '角色授权 · ' + r.name, size: 'modal-md' });
  };
  PMS.forms['edit-role'] = (f) => {
    const r = S().roles.find((x) => x.id === f.id.value); if (!r) return;
    const perms = [...f.querySelectorAll('input[name="perm"]:checked')].map((x) => x.value);
    if (!perms.length) { toast('请至少选择一个模块', 'warn'); return; }
    r.perms = perms.length === MODULES.length ? ['全部模块'] : perms;
    logAction('系统设置', `更新角色「${r.name}」的模块授权`); PMS.save(); closeModal(); toast(`角色「${r.name}」授权已更新`); PMS.render();
  };
})();
