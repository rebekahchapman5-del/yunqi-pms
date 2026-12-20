/* 云栖 PMS · 演示数据（全新原创课设作品，非此前作业图片） */
(function () {
  const TODAY = '2026-12-20';
  const iso = (md) => (md.length === 5 ? '2026-' + md : md);
  const md = (date) => date.slice(5);
  const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function addDays(date, n) {
    const d = new Date(iso(date) + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function nights(a, b) {
    return Math.round((new Date(iso(b) + 'T00:00:00') - new Date(iso(a) + 'T00:00:00')) / 86400000);
  }
  function weekday(date) { return WEEK[new Date(iso(date) + 'T00:00:00').getDay()]; }
  function seeded(i) {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  const ROOM_TYPES = [
    { id: 'rt1', name: '云栖大床房', prefix: '2', floor: 2, pool: 12, price: 468, weekend: 528, holiday: 628, size: '32㎡', bed: '1.8m 大床', desc: '原木与暖白基调，安静朝内。' },
    { id: 'rt2', name: '云栖双床房', prefix: '3', floor: 3, pool: 12, price: 498, weekend: 558, holiday: 658, size: '35㎡', bed: '1.2m 双床', desc: '适合结伴出行，双台盆干湿分离。' },
    { id: 'rt3', name: '观景大床房', prefix: '5', floor: 5, pool: 8, price: 588, weekend: 668, holiday: 788, size: '42㎡', bed: '2.0m 大床', desc: '整面落地窗，俯瞰城市天际线。' },
    { id: 'rt4', name: '庭院汤屋', prefix: '6', floor: 6, pool: 8, price: 888, weekend: 998, holiday: 1188, size: '58㎡', bed: '2.0m 大床', desc: '独立私汤庭院，一房一院一汤。' },
    { id: 'rt5', name: '云栖套房', prefix: '8', floor: 8, pool: 4, price: 1288, weekend: 1488, holiday: 1688, size: '86㎡', bed: '2.0m 大床', desc: '独立会客厅与行政酒廊礼遇。' },
    { id: 'rt6', name: '亲子家庭房', prefix: '9', floor: 9, pool: 6, price: 788, weekend: 888, holiday: 988, size: '48㎡', bed: '1.8m + 1.2m', desc: '帐篷床与儿童洗漱包，亲子友好。' }
  ];
  const typeById = (id) => ROOM_TYPES.find((t) => t.id === id);

  /* ---------- 房态 ---------- */
  const rooms = [];
  ROOM_TYPES.forEach((t) => {
    for (let i = 1; i <= t.pool; i++) {
      rooms.push({ no: t.prefix + String(i).padStart(2, '0'), typeId: t.id, floor: t.floor, status: 'vacant_clean' });
    }
  });
  const roomByNo = (no) => rooms.find((r) => r.no === no);

  const IN_HOUSE = [
    ['201', 'rt1', '陈曦', '携程', '12-19', '12-21'],
    ['203', 'rt1', '林夏', '直客', '12-18', '12-21'],
    ['205', 'rt1', '周明', '飞猪', '12-20', '12-22'],
    ['208', 'rt1', '王涵', '团队', '12-17', '12-21'],
    ['211', 'rt1', '廖雪', '会员', '12-19', '12-22'],
    ['212', 'rt1', '刘畅', '美团', '12-18', '12-20'],
    ['301', 'rt2', '赵一诺', '上门客', '12-20', '12-22'],
    ['303', 'rt2', '孙悦', '携程', '12-20', '12-23'],
    ['306', 'rt2', '何安', '同程', '12-19', '12-21'],
    ['309', 'rt2', '郑可', '直客', '12-20', '12-21'],
    ['311', 'rt2', '杨帆', '协议', '12-18', '12-20'],
    ['312', 'rt2', '许愿', '美团', '12-20', '12-21'],
    ['501', 'rt3', '顾南', '携程', '12-19', '12-21'],
    ['502', 'rt3', '苏木', '飞猪', '12-18', '12-22'],
    ['503', 'rt3', '江晚', '美团', '12-20', '12-23'],
    ['505', 'rt3', '陆知', '直客', '12-19', '12-20'],
    ['507', 'rt3', '沈听', '携程', '12-20', '12-21'],
    ['601', 'rt4', '温言', '携程', '12-19', '12-21'],
    ['602', 'rt4', '许星', '飞猪', '12-20', '12-22'],
    ['605', 'rt4', '叶青', '同程', '12-19', '12-21'],
    ['607', 'rt4', '唐梨', '美团', '12-20', '12-21'],
    ['608', 'rt4', '顾念', '直客', '12-18', '12-20'],
    ['801', 'rt5', '沈清', '协议', '12-19', '12-22'],
    ['802', 'rt5', '云端', '会员', '12-18', '12-21'],
    ['803', 'rt5', '林深', '携程', '12-20', '12-21'],
    ['901', 'rt6', '苏糖', '美团', '12-19', '12-21'],
    ['902', 'rt6', '江月', '飞猪', '12-20', '12-22'],
    ['905', 'rt6', '陈安', '直客', '12-18', '12-20']
  ];
  const ARRIVALS = [
    ['吴桐', '携程', 'rt1', null, '12-20', '12-22', 'pending'],
    ['沈星', '飞猪', 'rt4', '603', '12-20', '12-21', 'confirmed'],
    ['唐糖', '直客', 'rt6', '904', '12-20', '12-22', 'confirmed'],
    ['顾北', '美团', 'rt3', null, '12-20', '12-23', 'pending'],
    ['白露', '上门客', 'rt2', '302', '12-20', '12-21', 'confirmed'],
    ['江予', '携程', 'rt1', null, '12-20', '12-21', 'unassigned'],
    ['宋晚', '飞猪', 'rt3', '504', '12-20', '12-22', 'confirmed']
  ];
  const FUTURE = [
    ['宋知', '飞猪', 'rt3', null, '12-21', '12-23', 'unassigned'],
    ['陆沉', '直客', 'rt5', null, '12-22', '12-24', 'pending'],
    ['苏念', '美团', 'rt2', null, '12-21', '12-22', 'unassigned'],
    ['叶知秋', '携程', 'rt1', null, '12-23', '12-26', 'pending'],
    ['顾清', '同程', 'rt4', null, '12-22', '12-23', 'unassigned']
  ];
  const CHECKED_OUT = [
    ['夏川', '携程', 'rt1', '206', '12-17', '12-20'],
    ['程安', '直客', 'rt4', '606', '12-18', '12-20'],
    ['叶秋', '美团', 'rt6', '903', '12-18', '12-20']
  ];
  const CANCELLED = [
    ['方圆', '携程', 'rt2', null, '12-21', '12-22'],
    ['周舟', '飞猪', 'rt1', null, '12-22', '12-23']
  ];

  const DIRTY = ['206', '305', '508', '606', '903'];
  const MAINT = ['210', '604'];
  const BLOCK = ['804'];
  IN_HOUSE.forEach((it) => { roomByNo(it[0]).status = 'occupied_clean'; });
  DIRTY.forEach((no) => { roomByNo(no).status = 'vacant_dirty'; });
  MAINT.forEach((no) => { roomByNo(no).status = 'maintenance'; });
  BLOCK.forEach((no) => { roomByNo(no).status = 'blocked'; });

  /* ---------- 预订 / 订单 ---------- */
  const CH_PREFIX = ['138', '139', '137', '186', '135', '133', '150', '158', '177', '189'];
  function phoneFor(i) {
    const tail = String((i * 7919 + 12345) % 100000000).padStart(8, '0');
    return CH_PREFIX[i % CH_PREFIX.length] + tail;
  }
  function levelFor(ch, i) {
    if (ch === '会员') return '黑金会员';
    if (ch === '协议') return '协议客户';
    if (i % 4 === 0) return '银卡会员';
    return '普通客人';
  }
  const NOTES = ['高楼层、无烟房', '安静房间，远离电梯', '需要提前准备婴儿床', '对枕头敏感，已备乳胶枕', '常客，偏好 05 尾号房', ''];
  let seq = 0;
  const reservations = [];
  function addRes(o) {
    seq += 1;
    const t = typeById(o.typeId);
    const n = nights(o.checkIn, o.checkOut);
    const roomCharge = t.price * n;
    const extras = o.extras || [];
    const extraTotal = extras.reduce((s, e) => s + e.amount, 0);
    const total = roomCharge + extraTotal;
    const payments = o.payments || [];
    const paid = payments.reduce((s, p) => s + p.amount, 0);
    reservations.push({
      id: 'res' + seq,
      code: 'YQ-' + md(o.checkIn).replace('-', '') + '-' + String(seq).padStart(3, '0'),
      guest: o.guest,
      phone: o.phone || phoneFor(seq),
      channel: o.channel,
      roomTypeId: o.typeId,
      roomNo: o.roomNo || null,
      checkIn: iso(o.checkIn),
      checkOut: iso(o.checkOut),
      nights: n,
      adults: o.adults == null ? 2 : o.adults,
      children: o.children == null ? 0 : o.children,
      status: o.status,
      roomCharge,
      extras,
      payments,
      total,
      paid,
      balance: total - paid,
      level: levelFor(o.channel, seq),
      note: o.note != null ? o.note : NOTES[seq % NOTES.length],
      createdAt: o.createdAt || (iso(o.checkIn) + ' 11:20'),
      checkedOutAt: o.checkedOutAt || null
    });
  }

  IN_HOUSE.forEach((it, i) => {
    const [room, typeId, guest, ch, ci, co] = it;
    const t = typeById(typeId);
    const n = nights(ci, co);
    const roomCharge = t.price * n;
    const extras = [];
    if (i % 4 === 0) extras.push({ name: '餐饮消费', amount: 68 + (i * 37) % 160 });
    if (i % 5 === 0) extras.push({ name: '迷你吧', amount: 28 + (i * 11) % 36 });
    if (i % 7 === 0) extras.push({ name: '会议室', amount: 380 });
    if (i % 6 === 0) extras.push({ name: '私汤套餐', amount: 198 });
    const payments = [];
    if (i % 5 === 0) payments.push({ method: '银行卡', amount: roomCharge, at: iso(ci) + ' 14:10' });
    else if (i % 5 === 1) payments.push({ method: '微信支付', amount: Math.round(roomCharge * 0.5), at: iso(ci) + ' 14:20' });
    else if (i % 5 === 2) payments.push({ method: '支付宝', amount: Math.round(roomCharge * 0.6), at: iso(ci) + ' 14:30' });
    else if (i % 5 === 3) payments.push({ method: '现金', amount: Math.round(roomCharge * 0.3), at: iso(ci) + ' 14:40' });
    else payments.push({ method: '微信支付', amount: roomCharge, at: iso(ci) + ' 14:50' });
    addRes({
      roomNo: room, typeId, guest, channel: ch, checkIn: ci, checkOut: co, status: 'in_house',
      extras, payments, adults: typeId === 'rt6' ? 2 : 2, children: typeId === 'rt6' ? 1 : 0,
      note: NOTES[i % NOTES.length]
    });
  });
  ARRIVALS.forEach((it, i) => {
    const [guest, ch, typeId, roomNo, ci, co, status] = it;
    addRes({ roomNo, typeId, guest, channel: ch, checkIn: ci, checkOut: co, status, note: NOTES[i % NOTES.length] });
  });
  FUTURE.forEach((it, i) => {
    const [guest, ch, typeId, roomNo, ci, co, status] = it;
    addRes({ roomNo, typeId, guest, channel: ch, checkIn: ci, checkOut: co, status, note: NOTES[(i + 2) % NOTES.length] });
  });
  CHECKED_OUT.forEach((it, i) => {
    const [guest, ch, typeId, roomNo, ci, co] = it;
    const t = typeById(typeId);
    const n = nights(ci, co);
    const roomCharge = t.price * n;
    const extras = i === 0 ? [{ name: '餐饮消费', amount: 158 }, { name: '迷你吧', amount: 36 }] : [];
    const total = roomCharge + extras.reduce((s, e) => s + e.amount, 0);
    addRes({
      roomNo, typeId, guest, channel: ch, checkIn: ci, checkOut: co, status: 'checked_out',
      extras, payments: [{ method: i === 0 ? '微信支付' : '现金', amount: total, at: iso(co) + ' 11:40' }],
      checkedOutAt: iso(co) + ' 11:40', note: ''
    });
  });
  CANCELLED.forEach((it, i) => {
    const [guest, ch, typeId, roomNo, ci, co] = it;
    addRes({ roomNo, typeId, guest, channel: ch, checkIn: ci, checkOut: co, status: 'cancelled', note: '客人行程变更，已取消' });
  });

  /* ---------- 客人档案 ---------- */
  const PREFERENCES = ['高楼层、无烟房', '安静房间，远离电梯', '喜欢荞麦枕', '偏好 05 尾号房', '早餐需无麸质', '常带儿童出行'];
  const guestMap = {};
  const guests = [];
  reservations.forEach((r, i) => {
    if (!guestMap[r.guest]) {
      const g = {
        id: 'g' + (guests.length + 1), name: r.guest, phone: r.phone, level: r.level,
        source: r.channel, stays: 0, totalSpend: 0, nights: 0, lastStay: '', prefer: PREFERENCES[guests.length % PREFERENCES.length], note: ''
      };
      guestMap[r.guest] = g; guests.push(g);
    }
    const g = guestMap[r.guest];
    g.stays += 1;
    g.nights += r.nights;
    if (r.status === 'in_house' || r.status === 'checked_out') g.totalSpend += r.total;
    if (!g.lastStay || r.checkOut > g.lastStay) g.lastStay = r.checkOut;
  });

  /* ---------- 会议室 ---------- */
  const meetingRooms = [
    { id: 'mr1', name: '云栖厅', capacity: 12, floor: '3F', price: 280, desc: '12 人董事会议室，配 75 寸会议屏' },
    { id: 'mr2', name: '听雨厅', capacity: 8, floor: '3F', price: 180, desc: '8 人洽谈室，临窗安静' },
    { id: 'mr3', name: '松风厅', capacity: 20, floor: '2F', price: 480, desc: '20 人培训 / 发布会厅，可摆 U 型桌' }
  ];
  const meetings = [
    ['12-20', 'mr1', '09:00', '11:00', '年度渠道合作洽谈', '陈曦'],
    ['12-20', 'mr2', '10:00', '12:00', '前厅部周例会', '程晓'],
    ['12-20', 'mr3', '14:00', '17:00', '供应商评审会', '沈清'],
    ['12-20', 'mr1', '15:00', '18:00', '新品发布会彩排', '林深'],
    ['12-20', 'mr2', '14:00', '16:00', '客户回访沟通', '白露'],
    ['12-21', 'mr1', '09:30', '12:00', '年度预算评审会', '赵敏'],
    ['12-21', 'mr3', '13:30', '16:00', '集团视频会议', '林深'],
    ['12-21', 'mr2', '15:00', '17:00', '新员工培训分享', '苏糖'],
    ['12-22', 'mr2', '09:00', '11:00', '部门晨会', '程晓'],
    ['12-22', 'mr3', '10:00', '12:00', '客户答谢会筹备', '陈曦'],
    ['12-22', 'mr1', '14:00', '18:00', '季度经营分析会', '赵敏'],
    ['12-23', 'mr1', '10:00', '12:00', '品牌视觉评审', '林夏'],
    ['12-23', 'mr2', '14:00', '16:00', '实习生面试', '王涵'],
    ['12-24', 'mr3', '16:00', '18:00', '平安夜客户沙龙', '陈曦']
  ].map((a, i) => ({ id: 'mt' + (i + 1), date: iso(a[0]), roomId: a[1], start: a[2], end: a[3], title: a[4], applicant: a[5], status: 'confirmed' }));

  /* ---------- 员工 / 角色 / 配置 ---------- */
  const staff = [
    { id: 's1', name: '邹聚锐', role: '前厅经理', dept: '前厅部', phone: '13800001001', account: 'zoujurui', status: 'active', joined: '2024-03-01' },
    { id: 's2', name: '程晓', role: '前台接待', dept: '前厅部', phone: '13800001002', account: 'chengxiao', status: 'active', joined: '2024-06-12' },
    { id: 's3', name: '林可', role: '收银员', dept: '财务部', phone: '13800001003', account: 'linke', status: 'active', joined: '2024-08-20' },
    { id: 's4', name: '许宁', role: '夜审员', dept: '财务部', phone: '13800001004', account: 'xuning', status: 'active', joined: '2024-09-01' },
    { id: 's5', name: '周航', role: '客房主管', dept: '客房部', phone: '13800001005', account: 'zhouhang', status: 'active', joined: '2024-04-15' },
    { id: 's6', name: '沈清', role: '销售经理', dept: '市场部', phone: '13800001006', account: 'shenqing', status: 'active', joined: '2024-05-06' },
    { id: 's7', name: '赵敏', role: '总经理', dept: '总经办', phone: '13800001007', account: 'zhaomin', status: 'active', joined: '2023-11-01' },
    { id: 's8', name: '王涵', role: '前台接待', dept: '前厅部', phone: '13800001008', account: 'wanghan', status: 'disabled', joined: '2025-02-10' }
  ];
  const roles = [
    { id: 'r1', name: '前厅经理', desc: '前厅全流程管理，可查看经营数据', perms: ['房态管理', '订单管理', '前台接待', '收银账务', '夜审中心', '报表中心', '客户管理', '会议室'] },
    { id: 'r2', name: '前台接待', desc: '办理预订、入住、退房与换房', perms: ['房态管理', '订单管理', '前台接待', '客户管理'] },
    { id: 'r3', name: '收银员', desc: '账单、收款、结账与报表', perms: ['收银账务', '报表中心'] },
    { id: 'r4', name: '夜审员', desc: '执行夜审与日结', perms: ['夜审中心', '报表中心'] },
    { id: 'r5', name: '客房主管', desc: '房态维护与清洁任务', perms: ['房态管理'] },
    { id: 'r6', name: '销售经理', desc: '协议、团队与会议室', perms: ['订单管理', '会议室', '客户管理', '报表中心'] },
    { id: 'r7', name: '总经理', desc: '全部模块只读与审批', perms: ['全部模块'] }
  ];
  const paymentMethods = [
    { id: 'pm1', name: '现金', enabled: true, fee: '0%', desc: '前台现金收付' },
    { id: 'pm2', name: '微信支付', enabled: true, fee: '0.38%', desc: '扫码支付，实时到账' },
    { id: 'pm3', name: '支付宝', enabled: true, fee: '0.38%', desc: '扫码支付，实时到账' },
    { id: 'pm4', name: '银行卡', enabled: true, fee: '0.60%', desc: 'POS 刷卡 / 插卡' },
    { id: 'pm5', name: '协议挂账', enabled: true, fee: '0%', desc: '协议单位月结挂账' }
  ];
  const sources = [
    { id: 'src1', name: '携程', enabled: true, commission: '12%' },
    { id: 'src2', name: '美团', enabled: true, commission: '10%' },
    { id: 'src3', name: '飞猪', enabled: true, commission: '10%' },
    { id: 'src4', name: '同程', enabled: true, commission: '10%' },
    { id: 'src5', name: '直客', enabled: true, commission: '0%' },
    { id: 'src6', name: '上门客', enabled: true, commission: '0%' },
    { id: 'src7', name: '协议', enabled: true, commission: '0%' },
    { id: 'src8', name: '会员', enabled: true, commission: '0%' },
    { id: 'src9', name: '团队', enabled: true, commission: '5%' }
  ];
  const features = [
    { key: 'breakfast', name: '早餐券管理', desc: '按房型与住客人数自动发放早餐券', enabled: true },
    { key: 'member', name: '会员积分', desc: '入住与消费自动累计积分，可抵扣房费', enabled: true },
    { key: 'hourly', name: '钟点房', desc: '支持按小时售卖与超时自动计费', enabled: true },
    { key: 'auditRemind', name: '夜审提醒', desc: '营业日结束前 30 分钟提醒夜审', enabled: true },
    { key: 'door', name: '微信开门', desc: '住客手机自助开门与续住', enabled: false },
    { key: 'invoice', name: '电子发票', desc: '退房后自动开具并推送电子发票', enabled: true },
    { key: 'cleanTask', name: '客房清洁任务', desc: '退房后自动派发清洁任务给客房部', enabled: true }
  ];
  const LOGS = [
    ['2026-12-20 09:42', '程晓', '前台接待', '为预抵客人「白露」排房 302', '192.168.1.24'],
    ['2026-12-20 09:18', '程晓', '前台接待', '接单 YQ-1220-038（携程 · 吴桐）', '192.168.1.24'],
    ['2026-12-20 08:55', '林可', '收银账务', '为 201 房收款 500.00 元（微信支付）', '192.168.1.31'],
    ['2026-12-20 08:41', '许宁', '夜审中心', '检查夜审前置业务：待接单 3、应到未到 7、应离未离 5', '192.168.1.35'],
    ['2026-12-20 08:20', '周航', '房态管理', '将 206 房置脏（预离客人已退房）', '192.168.1.42'],
    ['2026-12-20 08:05', '周航', '房态管理', '将 210 房设为维修（空调故障）', '192.168.1.42'],
    ['2026-12-20 07:58', '沈清', '会议室', '创建会议室预订「年度渠道合作洽谈」（云栖厅）', '192.168.1.18'],
    ['2026-12-20 07:30', '系统', '系统设置', '自动生成 12 月 20 日营业日报草稿', '127.0.0.1']
  ].map((a, i) => ({ id: 'log' + (i + 1), time: a[0], user: a[1], module: a[2], action: a[3], ip: a[4] }));

  const notifications = [
    { id: 'n1', title: '夜审待完成', desc: '12 月 20 日营业日尚未夜审，请处理待办后执行夜审。', time: '09:00', type: 'warning', read: false, route: 'nightaudit' },
    { id: 'n2', title: '7 笔预抵订单待处理', desc: '今日有 7 位预抵客人，请及时接单并排房。', time: '08:40', type: 'info', read: false, route: 'frontdesk' },
    { id: 'n3', title: '5 间客房今日预离', desc: '请提前核对账单，做好退房准备。', time: '08:30', type: 'info', read: false, route: 'frontdesk' },
    { id: 'n4', title: '客房 210 维修中', desc: '空调故障，维修完成前该房不可售。', time: '08:10', type: 'warning', read: true, route: 'rooms' },
    { id: 'n5', title: '本周经营简报已生成', desc: '近 7 天出租率 73.6%，平均房价 ¥612，请前往报表中心查看。', time: '07:50', type: 'success', read: true, route: 'reports' }
  ];

  /* ---------- 近 30 天经营数据 / 未来 7 天预测 ---------- */
  const series = [];
  for (let i = 0; i < 30; i++) {
    const date = addDays(TODAY, i - 29);
    const wk = new Date(date + 'T00:00:00').getDay();
    const weekendBonus = (wk === 5 || wk === 6) ? 0.09 : 0;
    const occ = Math.max(0.42, Math.min(0.95, 0.64 + 0.15 * Math.sin(i * 0.55 + 0.6) + weekendBonus + (seeded(i) - 0.5) * 0.08));
    const roomsSold = Math.round(48 * occ);
    const adr = Math.round(566 + 64 * Math.sin(i * 0.4 + 1) + weekendBonus * 300 + (seeded(i + 100) - 0.5) * 46);
    const roomRev = roomsSold * adr;
    const otherRev = Math.round(roomRev * 0.12);
    series.push({
      date,
      occ: +(occ * 100).toFixed(1),
      roomsSold,
      adr,
      revpar: Math.round((roomRev + otherRev) / 48),
      revenue: roomRev + otherRev,
      roomRev,
      otherRev
    });
  }
  const forecast = [];
  for (let i = 1; i <= 7; i++) {
    const date = addDays(TODAY, i);
    const wk = new Date(date + 'T00:00:00').getDay();
    const weekendBonus = (wk === 5 || wk === 6) ? 0.08 : 0;
    const occ = Math.max(0.4, Math.min(0.92, 0.56 + 0.14 * Math.sin(i * 0.7) + weekendBonus));
    const roomsSold = Math.round(48 * occ);
    const adr = Math.round(580 + 50 * Math.sin(i * 0.6));
    forecast.push({ date, occ: +(occ * 100).toFixed(1), roomsSold, adr, revenue: roomsSold * adr });
  }

  const HANDOVERS = [
    { id: 'ho1', date: '2026-12-19', shift: '晚班 23:00–07:00', from: '许宁', to: '程晓', time: '07:05', cash: 1280, summary: '210 房空调维修待跟进；3 笔 OTA 待接单已交接；遗留客人 2 间需早班跟进。', status: '已交接' },
    { id: 'ho2', date: '2026-12-20', shift: '早班 07:00–15:00', from: '程晓', to: '林可', time: '14:58', cash: 4385, summary: '7 笔预抵已排房 4 笔；3 笔待接单；206、606 退房置脏待清扫。', status: '已交接' },
    { id: 'ho3', date: '2026-12-20', shift: '中班 15:00–23:00', from: '林可', to: '许宁', time: '22:55', cash: 7420, summary: '在住 28 间；新增预订 2 笔待接单；310 房客人要求加床，已备注。', status: '待交接' }
  ];
  const LOST = [
    { id: 'li1', date: '2026-12-19', room: '205', item: '黑色折叠雨伞', foundBy: '周航', keeper: '程晓', status: '待认领', note: '衣柜内拾获' },
    { id: 'li2', date: '2026-12-19', room: '508', item: '白色蓝牙耳机', foundBy: '周航', keeper: '程晓', status: '待认领', note: '床头柜拾获' },
    { id: 'li3', date: '2026-12-18', room: '802', item: '儿童保温杯', foundBy: '周航', keeper: '林可', status: '已归还', note: '客人 12-19 已取回' },
    { id: 'li4', date: '2026-12-17', room: '601', item: '棕色钱包', foundBy: '周航', keeper: '程晓', status: '已归还', note: '内含证件，已当面归还' }
  ];

  const STORES = [
    { id: 'st1', name: '云栖酒店 · 栖云路店', short: '栖云路店', address: '安顺市西秀区栖云路 18 号', rooms: 50, manager: '邹聚锐', phone: '0851-3888 8001', opened: '2024-03-01', status: 'active' },
    { id: 'st2', name: '云栖酒店 · 湖畔店', short: '湖畔店', address: '安顺市平坝区湖畔路 6 号', rooms: 36, manager: '赵敏', phone: '0851-3888 8002', opened: '2025-06-18', status: 'active' }
  ];

  window.PMS_SEED = {
    today: TODAY,
    passwords: {},
    stores: STORES,
    handovers: HANDOVERS,
    lostItems: LOST,
    session: {
      loggedIn: false,
      user: { name: '邹聚锐', role: '前厅经理', dept: '前厅部', staffNo: 'YQ-001', account: 'zoujurui', avatar: '邹' }
    },
    rooms, roomTypes: ROOM_TYPES, reservations, guests, meetingRooms, meetings,
    staff, roles, paymentMethods, sources, features, logs: LOGS, notifications,
    nightAudit: { done: false, businessDate: TODAY },
    series, forecast
  };

  window.PMS_UTIL = { TODAY, iso, md, addDays, nights, weekday };
})();
