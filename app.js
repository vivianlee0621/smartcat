// ════════════════════════════════════════
//  🐱 昵称管理 & 每日欢迎语系统
// ════════════════════════════════════════

// 获取昵称
function getNickname() {
  return localStorage.getItem('smartcat_nickname') || '小陈';
}

// 保存昵称
function saveNickname() {
  var inp = document.getElementById('nicknameInput');
  var name = (inp.value || '').trim();
  if (!name) { alert('请输入昵称'); return; }
  localStorage.setItem('smartcat_nickname', name);
  closeModal('nicknameModal');
  updateHomeGreeting();
  updateProfileName();
  showXP('+5 XP ✏️');
}

// 打开昵称修改弹窗
function openNicknameModal() {
  var inp = document.getElementById('nicknameInput');
  if (inp) inp.value = getNickname();
  openModal('nicknameModal');
}

// 每日欢迎语库（不带用户名，每日更新）
function getDailyGreeting() {
  var now = new Date();
  var h = now.getHours();
  var dayOfYear = Math.floor((now - new Date(now.getFullYear(),0,0)) / (1000*60*60*24));

  // 时段问候词
  var timeGreet = '';
  if (h < 6) timeGreet = '夜猫子模式';
  else if (h < 9) timeGreet = '元气早安';
  else if (h < 12) timeGreet = '活力上午';
  else if (h < 14) timeGreet = '午后时光';
  else if (h < 18) timeGreet = '高效下午';
  else if (h < 22) timeGreet = '充实晚间';
  else timeGreet = '夜深了';

  // 每日不同的个性化欢迎语（不含用户名）
  var dailyMessages = [
    timeGreet + '，今天也要加油 ✨',
    '新的一天，新的起点 🌅',
    '今天也要元气满满哦 💪',
    'SmartCat 已就位，随时待命 😸',
    '效率加载中… 准备出发 ⚡',
    '美好的一天从这里开始 🌈',
    '喵~ 准备好开始了吗？🐱',
    '今天有什么想完成的？🎯',
    timeGreet + '，SmartCat 陪你一起 🚀',
    '让我们一起高效前行 🏃‍♂️',
    '今天也要做了不起的事 ⭐',
    '带着好心情出发吧 🌻',
    timeGreet + '，看看今天的安排 📋',
    '每一步都算数，加油 🔥',
  ];

  // 根据一年中的第几天选择（每天不同）
  var idx = dayOfYear % dailyMessages.length;
  return dailyMessages[idx];
}

// 每日不同的副标题提示
function getDailyHint() {
  var now = new Date();
  var today = now.toISOString().split('T')[0];
  var schedules = [];
  try { schedules = JSON.parse(localStorage.getItem('smartcat_schedules') || '[]').filter(function(s) { return s.date === today; }); } catch(e) {}
  var count = schedules.length;

  var dayOfYear = Math.floor((now - new Date(now.getFullYear(),0,0)) / (1000*60*60*24));

  if (count === 0) {
    var emptyHints = ['今天暂无日程，好好放松 😌', '日程为空，要不要安排点什么？📝', '自由的一天！想做什么都可以 🌟'];
    return emptyHints[dayOfYear % emptyHints.length];
  }

  var hints = [
    '今天有 <strong>' + count + '</strong> 件日程待处理',
    '<strong>' + count + '</strong> 个日程等你处理，加油！',
    '今日 <strong>' + count + '</strong> 件事，SmartCat 帮你盯着 🐱',
    '<strong>' + count + '</strong> 个日程已就绪，准备出发！',
  ];
  return hints[dayOfYear % hints.length];
}

// 获取当前日期的格式化显示
function getFormattedDate() {
  var now = new Date();
  var months = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  var weekDays = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  return months[now.getMonth()] + now.getDate() + '日 ' + weekDays[now.getDay()];
}

// 更新首页欢迎语
function updateHomeGreeting() {
  var dateEl = document.getElementById('homeDate');
  var greetEl = document.getElementById('homeGreeting');
  var hintEl = document.getElementById('homeTaskHint');

  if (dateEl) dateEl.textContent = getFormattedDate();
  if (greetEl) greetEl.textContent = getDailyGreeting();
  if (hintEl) hintEl.innerHTML = getDailyHint();
}

// 更新个人页昵称
function updateProfileName() {
  var name = getNickname();
  var profName = document.getElementById('profName');
  if (profName) profName.textContent = name + ' 的 SmartCat';
}

// ════════════════════════════════════════
//  📅 首页今日日程列表
// ════════════════════════════════════════

function renderHomeSchedule() {
  var container = document.getElementById('homeScheduleList');
  if (!container) return;

  var today = new Date().toISOString().split('T')[0];
  var schedules = [];
  try {
    schedules = JSON.parse(localStorage.getItem('smartcat_schedules') || '[]')
      .filter(function(s) { return s.date === today; })
      .sort(function(a, b) { return a.time.localeCompare(b.time); });
  } catch(e) {}

  var now = new Date();
  var nowMin = now.getHours() * 60 + now.getMinutes();

  if (schedules.length === 0) {
    container.innerHTML = '<div class="home-sched-empty">' +
      '<div class="home-sched-empty-icon">📭</div>' +
      '<div class="home-sched-empty-text">今天暂无日程安排</div>' +
      '<div class="home-sched-empty-hint">点击下方添加你的第一个日程吧～</div>' +
      '<button class="home-sched-empty-btn" onclick="showScreen(\'schedule\');setTimeout(openSmartAddEvent,300)">+ 添加日程</button>' +
    '</div>';
    return;
  }

  container.innerHTML = schedules.map(function(s, idx) {
    var timeParts = s.time.split(':');
    var startMin = parseInt(timeParts[0]) * 60 + parseInt(timeParts[1]);
    var endMin = startMin + (s.duration || 60);
    var hour = parseInt(timeParts[0]);
    var displayH = s.time;

    // 状态判断
    var status = '';
    var statusClass = '';
    if (nowMin >= startMin && nowMin < endMin) {
      status = '进行中';
      statusClass = 'ongoing';
    } else if (startMin > nowMin && startMin - nowMin <= 30) {
      status = '即将开始';
      statusClass = 'upcoming';
    } else if (endMin <= nowMin) {
      status = '已结束';
      statusClass = 'past';
    }

    // 地点图标
    var locIcon = (s.location || '').includes('线上') || (s.location || '').includes('腾讯') ? '🎥' :
                  (s.location || '').includes('会议室') ? '🏢' : '📍';

    // 标签
    var tagsHtml = (s.tags || []).map(function(t) { return '<span class="hsc-tag">' + t + '</span>'; }).join('');

    return '<div class="home-sched-card" style="animation-delay:' + (idx * 0.06) + 's" onclick="openScheduleDetail(\'' + s.id + '\')">' +
      '<div class="hsc-time">' +
        '<div class="hsc-time-h">' + displayH + '</div>' +
        '<div class="hsc-time-ampm">' + (s.duration || 60) + 'MIN</div>' +
      '</div>' +
      '<div class="hsc-divider" style="background:' + (s.color || '#A78BF0') + '"></div>' +
      '<div class="hsc-info">' +
        '<div class="hsc-title">' + s.title + '</div>' +
        '<div class="hsc-meta">' +
          '<span class="hsc-meta-item">' + locIcon + ' ' + (s.location || '未指定') + '</span>' +
          (s.attendees ? '<span class="hsc-meta-item">👥 ' + s.attendees + '</span>' : '') +
        '</div>' +
        '<div class="hsc-tags">' + tagsHtml + '</div>' +
      '</div>' +
      '<div class="hsc-right">' +
        (status ? '<div class="hsc-status-inline ' + statusClass + '">' + status + '</div>' : '') +
      '</div>' +
    '</div>';
  }).join('');

  // 更新首页的提示
  updateHomeGreeting();
}

// ── SCREEN NAV ──
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
  var target = document.getElementById(id);
  if (!target) return;
  target.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  var nav = document.getElementById('nav-' + id);
  if (nav) nav.classList.add('active');
  var nb = document.getElementById('navBar');
  if (nb) nb.style.display = (id === 'chat' || id === 'aiChat') ? 'none' : 'flex';
  if (id === 'chat') {
    setTimeout(function() {
      catSetState('wave');
      catShowBubble('你好呀！😸');
      catSpawnParticles(['✨','🌸','💕','⭐','🎀']);
      setTimeout(function() { catHideBubble(); catSetState('idle'); }, 2200);
    }, 200);
  }
  // 切换到日程页时自动渲染时间线
  if (id === 'schedule') {
    setTimeout(function() { renderTimeline(); }, 100);
  }
  // 切换到首页时更新日程列表和欢迎语
  if (id === 'home') {
    setTimeout(function() { updateHomeGreeting(); renderHomeSchedule(); }, 100);
  }
  // 切换到个人页时更新昵称
  if (id === 'profile') {
    setTimeout(function() { updateProfileName(); }, 100);
  }
  // 切换到报销页时渲染报销列表
  if (id === 'expense') {
    setTimeout(function() { renderExpenseList(); updateExpenseStats(); }, 100);
  }
  // 滚动到顶部 — 同时处理 window、app-shell 容器和 home-scroll 容器
  window.scrollTo(0, 0);
  var shell = document.querySelector('.app-shell');
  if (shell) shell.scrollTop = 0;
  // 重置所有内部滚动容器
  var homeScroll = document.querySelector('.home-scroll');
  if (homeScroll) homeScroll.scrollTop = 0;
  var scheduleScroll = document.querySelector('.schedule-scroll');
  if (scheduleScroll) scheduleScroll.scrollTop = 0;
}

// ── 快捷卡片跳转 ──
function goToTask(task) {
  // ask 直接跳转，不需要过渡动画（aiChat 是 fixed 全屏覆盖）
  if (task === 'ask') {
    openAiChat();
    return;
  }

  // 其他跳转添加过渡动画
  var shell = document.querySelector('.app-shell');
  shell.style.opacity = '0.6';
  shell.style.transform = 'scale(0.98)';
  shell.style.transition = 'all 0.2s ease';

  setTimeout(function() {
    shell.style.opacity = '1';
    shell.style.transform = 'scale(1)';

    switch(task) {
      case 'schedule':
        showScreen('schedule');
        setTimeout(function() { renderTimeline(); }, 200);
        break;
      case 'meeting':
        showScreen('projects');
        setTimeout(function() { triggerUpload(); }, 300);
        break;
      case 'focus':
        showScreen('focusPage');
        break;
    }
  }, 200);
}

// ── SPLASH ──
setTimeout(function() {
  showScreen('home');
  updateHomeGreeting();
  updateProfileName();
  renderHomeSchedule();
  // Splash 结束后 1.2 秒弹出 mock 日程提醒
  setTimeout(function() {
    if (!_mockReminderFired) {
      console.log('[SmartCat] Splash 结束，触发 mock 日程提醒');
      _mockReminderFired = true;
      mockScheduleReminder();
    }
  }, 1200);
}, 2800);

// ── WEEK STRIP ──
(function buildWeek() {
  const strip = document.getElementById('weekStrip');
  const days = ['日','一','二','三','四','五','六'];
  const today = new Date();
  for (let i = -3; i <= 3; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const el = document.createElement('div');
    el.className = 'wday' + (i === 0 ? ' today' : '');
    el.setAttribute('data-date', dateStr);
    el.innerHTML = `<div class="wday-name">${days[d.getDay()]}</div><div class="wday-num">${d.getDate()}</div><div class="wday-dot"></div>`;
    el.onclick = () => {
      document.querySelectorAll('.wday').forEach(x => x.classList.remove('today'));
      el.classList.add('today');
      _selectedDate = dateStr;
      renderTimeline();
    };
    strip.appendChild(el);
  }
  setTimeout(() => {
    const t = strip.querySelector('.today');
    if (t) t.scrollIntoView({ inline: 'center', behavior: 'smooth' });
  }, 200);
})();

// ════════════════════════════════════════
//  📅 日程数据管理系统
// ════════════════════════════════════════

let _selectedDate = new Date().toISOString().split('T')[0];
let _currentFilter = 'all';
let _pendingEvent = null; // 暂存待确认的日程
let _reminderTimers = {}; // 提醒定时器

// 日程数据存储
function getSchedules() {
  try {
    return JSON.parse(localStorage.getItem('smartcat_schedules') || '[]');
  } catch(e) { return []; }
}
function saveSchedules(list) {
  localStorage.setItem('smartcat_schedules', JSON.stringify(list));
}

// 初始化模拟数据（手机日历 + 手动添加）
function initDemoSchedules() {
  if (localStorage.getItem('smartcat_schedules_inited')) return;
  var today = new Date().toISOString().split('T')[0];
  var demo = [
    { id:'d1', title:'晨会 — 产品周例会', date:today, time:'09:00', duration:30, location:'腾讯会议', attendees:'全体产品组', source:'phone', color:'#FF6B35', tags:['产品','团队'] },
    { id:'d2', title:'与设计团队 1:1', date:today, time:'11:00', duration:60, location:'会议室 B', attendees:'@设计组长', source:'phone', color:'#7B5EA7', tags:['设计'] },
    { id:'d3', title:'Q2产品规划讨论', date:today, time:'14:00', duration:120, location:'大会议室', attendees:'全员', source:'manual', color:'#06D6A0', tags:['规划','全员'] },
    { id:'d4', title:'代码 Review', date:today, time:'16:30', duration:45, location:'线上', attendees:'@技术组', source:'ai', color:'#FF6B9D', tags:['技术'] },
    { id:'d5', title:'团队下午茶', date:today, time:'15:30', duration:30, location:'茶水间', attendees:'全员', source:'phone', color:'#4ECDC4', tags:['休闲'] },
  ];
  saveSchedules(demo);
  localStorage.setItem('smartcat_schedules_inited', '1');
}
initDemoSchedules();

// 获取某天的日程
function getSchedulesForDate(dateStr) {
  return getSchedules().filter(function(s) { return s.date === dateStr; })
    .sort(function(a, b) { return a.time.localeCompare(b.time); });
}

// 筛选来源
function filterSource(el, source) {
  document.querySelectorAll('.source-tag').forEach(function(t) { t.classList.remove('active'); });
  el.classList.add('active');
  _currentFilter = source;
  renderTimeline();
}

// 渲染时间线（不再有来源筛选）
function renderTimeline() {
  var tl = document.getElementById('timeline');
  if (!tl) return;
  var schedules = getSchedulesForDate(_selectedDate);
  // 更新统计
  var allForDay = getSchedulesForDate(_selectedDate);
  var now = new Date();
  var nowMin = now.getHours() * 60 + now.getMinutes();
  document.getElementById('schedTotal').textContent = allForDay.length;
  document.getElementById('schedDone').textContent = allForDay.filter(function(s) {
    var parts = s.time.split(':');
    return (parseInt(parts[0]) * 60 + parseInt(parts[1]) + (s.duration || 60)) < nowMin;
  }).length;
  document.getElementById('schedUpcoming').textContent = allForDay.filter(function(s) {
    var parts = s.time.split(':');
    var start = parseInt(parts[0]) * 60 + parseInt(parts[1]);
    return start > nowMin && start - nowMin <= 60;
  }).length;

  // 更新日期标签
  var dateObj = new Date(_selectedDate + 'T00:00:00');
  var monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  document.getElementById('schedDateLabel').textContent = '2026年' + monthNames[dateObj.getMonth()] + dateObj.getDate() + '日 · 保持高效，喵~';

  // 更新week strip dots
  document.querySelectorAll('.wday').forEach(function(w) {
    var d = w.getAttribute('data-date');
    var has = getSchedulesForDate(d).length > 0;
    w.classList.toggle('has-ev', has);
  });

  if (schedules.length === 0) {
    tl.innerHTML = '<div class="sched-empty"><div class="sched-empty-icon">📭</div><div class="sched-empty-text">今天暂无日程</div><div class="sched-empty-hint">点击下方按钮添加日程吧～</div></div>';
    return;
  }

  var sourceLabels = { phone:'📱 手机日历', manual:'✏️ 手动添加', ai:'🤖 AI添加', wecom:'💬 企业微信', ocr:'📸 截图识别' };
  tl.innerHTML = schedules.map(function(s) {
    var tagsHtml = (s.tags || []).map(function(t) { return '<span class="etag">' + t + '</span>'; }).join('');
    var locIcon = (s.location || '').includes('线上') || (s.location || '').includes('腾讯') ? '🎥' :
                  (s.location || '').includes('会议室') ? '🏢' : '📍';

    // 状态判断
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var timeParts = s.time.split(':');
    var startMin = parseInt(timeParts[0]) * 60 + parseInt(timeParts[1]);
    var endMin = startMin + (s.duration || 60);
    var statusHtml = '';
    if (s.date === new Date().toISOString().split('T')[0]) {
      if (nowMin >= startMin && nowMin < endMin) {
        statusHtml = '<span class="ecard-status ongoing">进行中</span>';
      } else if (startMin > nowMin && startMin - nowMin <= 30) {
        statusHtml = '<span class="ecard-status upcoming">即将开始</span>';
      } else if (endMin <= nowMin) {
        statusHtml = '<span class="ecard-status past">已结束</span>';
      }
    }

    // 来源小标记
    var sourceHtml = s.source ? '<span class="esource-mini ' + s.source + '">' + (sourceLabels[s.source] || '') + '</span>' : '';

    return '<div class="tslot" style="animation:msgIn .4s ease-out" onclick="openScheduleDetail(\'' + s.id + '\')">' +
      '<div class="tlabel">' + s.time + '</div>' +
      '<div class="ecard" style="--ec:' + (s.color || '#A78BF0') + '">' +
        '<div class="ecard-top-row">' +
          '<div class="ecard-main">' +
            '<div class="etitle">' + s.title + '</div>' +
            '<div class="edetail">' + locIcon + ' ' + (s.location || '未指定') + ' · ' + (s.duration || 60) + '分钟</div>' +
          '</div>' +
          '<div class="ecard-right">' +
            statusHtml +
            (s.attendees ? '<span class="ecard-attendees">👥 ' + s.attendees.split(' ').length + '人</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="ecard-bottom">' +
          '<div class="etags">' + tagsHtml + '</div>' +
          sourceHtml +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

// 首次渲染
setTimeout(renderTimeline, 200);
setTimeout(renderHomeSchedule, 300);

// ── 日程详情弹窗 ──
var _detailEventId = null;

function openScheduleDetail(eventId) {
  var schedules = getSchedules();
  var ev = schedules.find(function(s) { return s.id === eventId; });
  if (!ev) return;
  _detailEventId = eventId;

  // 颜色条
  var colorEl = document.getElementById('schedDetailColor');
  if (colorEl) colorEl.style.background = ev.color || '#A78BF0';

  // 标题
  var titleEl = document.getElementById('schedDetailTitle');
  if (titleEl) titleEl.textContent = ev.title;

  // 状态
  var now = new Date();
  var nowMin = now.getHours() * 60 + now.getMinutes();
  var timeParts = ev.time.split(':');
  var startMin = parseInt(timeParts[0]) * 60 + parseInt(timeParts[1]);
  var endMin = startMin + (ev.duration || 60);
  var statusEl = document.getElementById('schedDetailStatus');
  if (statusEl) {
    var today = now.toISOString().split('T')[0];
    if (ev.date !== today) {
      statusEl.textContent = '';
      statusEl.style.display = 'none';
    } else if (nowMin >= startMin && nowMin < endMin) {
      statusEl.textContent = '进行中';
      statusEl.style.cssText = 'display:block;background:linear-gradient(135deg,#E0FFE8,#C8F5D8);color:#2BAA6A';
    } else if (startMin > nowMin && startMin - nowMin <= 30) {
      statusEl.textContent = '即将开始';
      statusEl.style.cssText = 'display:block;background:linear-gradient(135deg,#FFF4D0,#FFE8A0);color:#D4860A';
    } else if (endMin <= nowMin) {
      statusEl.textContent = '已结束';
      statusEl.style.cssText = 'display:block;background:linear-gradient(135deg,#F5F0F5,#EAE5F0);color:#B0B0C0';
    } else {
      statusEl.textContent = '';
      statusEl.style.display = 'none';
    }
  }

  // 来源标签
  var sourceLabels = { phone:'📱 手机日历', manual:'✏️ 手动添加', ai:'🤖 AI添加', wecom:'💬 企业微信', ocr:'📸 截图识别' };
  var sourceClass = ev.source || 'manual';
  var sourceLabel = sourceLabels[ev.source] || '✏️ 手动添加';

  // 地点图标
  var locIcon = (ev.location || '').includes('线上') || (ev.location || '').includes('腾讯') ? '🎥' :
                (ev.location || '').includes('会议室') ? '🏢' : '📍';

  // 结束时间
  var endH = Math.floor(endMin / 60).toString().padStart(2,'0');
  var endM = (endMin % 60).toString().padStart(2,'0');

  // 标签
  var tagsHtml = (ev.tags || []).map(function(t) { return '<span class="sdr-tag">' + t + '</span>'; }).join('');

  // 填充内容
  var body = document.getElementById('schedDetailBody');
  body.innerHTML =
    '<div class="sched-detail-row">' +
      '<div class="sdr-icon time-icon">⏰</div>' +
      '<div class="sdr-content"><div class="sdr-label">时间</div><div class="sdr-value">' + ev.date + '  ' + ev.time + ' - ' + endH + ':' + endM + '</div></div>' +
    '</div>' +
    '<div class="sched-detail-row">' +
      '<div class="sdr-icon dur-icon">⏱️</div>' +
      '<div class="sdr-content"><div class="sdr-label">时长</div><div class="sdr-value">' + (ev.duration || 60) + ' 分钟</div></div>' +
    '</div>' +
    '<div class="sched-detail-row">' +
      '<div class="sdr-icon loc-icon">' + locIcon + '</div>' +
      '<div class="sdr-content"><div class="sdr-label">地点</div><div class="sdr-value">' + (ev.location || '未指定') + '</div></div>' +
    '</div>' +
    (ev.attendees ? '<div class="sched-detail-row"><div class="sdr-icon people-icon">👥</div><div class="sdr-content"><div class="sdr-label">参与人</div><div class="sdr-value">' + ev.attendees + '</div></div></div>' : '') +
    '<div class="sched-detail-row">' +
      '<div class="sdr-icon source-icon">📌</div>' +
      '<div class="sdr-content"><div class="sdr-label">来源</div><div class="sdr-value"><span class="sdr-source-badge ' + sourceClass + '">' + sourceLabel + '</span></div></div>' +
    '</div>' +
    (tagsHtml ? '<div class="sched-detail-row"><div class="sdr-icon tag-icon">🏷️</div><div class="sdr-content"><div class="sdr-label">标签</div><div class="sdr-tags">' + tagsHtml + '</div></div></div>' : '');

  openModal('schedDetailModal');
}

function deleteScheduleFromDetail() {
  if (!_detailEventId) return;
  if (!confirm('确定要删除这个日程吗？')) return;
  var schedules = getSchedules().filter(function(s) { return s.id !== _detailEventId; });
  saveSchedules(schedules);
  _detailEventId = null;
  closeModal('schedDetailModal');
  renderTimeline();
  renderHomeSchedule();
  showXP('+5 XP 🗑️');
}

// ── 编辑日程 ──
function editScheduleFromDetail() {
  if (!_detailEventId) return;
  var schedules = getSchedules();
  var ev = schedules.find(function(s) { return s.id === _detailEventId; });
  if (!ev) return;

  // 关闭详情弹窗
  closeModal('schedDetailModal');

  // 填充编辑表单
  document.getElementById('editEvTitle').value = ev.title || '';
  document.getElementById('editEvDate').value = ev.date || '';
  document.getElementById('editEvTime').value = ev.time || '';
  document.getElementById('editEvDuration').value = ev.duration || 60;
  document.getElementById('editEvLocation').value = ev.location || '';
  document.getElementById('editEvAttendees').value = ev.attendees || '';
  document.getElementById('editEvTags').value = (ev.tags || []).join(', ');

  // 设置来源选择
  var sourceSelect = document.getElementById('editEvSource');
  if (sourceSelect && ev.source) {
    sourceSelect.value = ev.source;
  }

  // 打开编辑弹窗
  setTimeout(function() {
    openModal('editEventModal');
  }, 200);
}

// ── 保存编辑后的日程 ──
function saveEditedEvent() {
  if (!_detailEventId) return;

  var title = document.getElementById('editEvTitle').value.trim();
  var date = document.getElementById('editEvDate').value;
  var time = document.getElementById('editEvTime').value;
  var duration = parseInt(document.getElementById('editEvDuration').value) || 60;
  var location = document.getElementById('editEvLocation').value.trim();
  var attendees = document.getElementById('editEvAttendees').value.trim();
  var source = document.getElementById('editEvSource').value;
  var tagsStr = document.getElementById('editEvTags').value.trim();
  var tags = tagsStr ? tagsStr.split(/[,，]\s*/).filter(function(t) { return t.length > 0; }) : [];

  if (!title) { alert('请输入日程标题！'); return; }
  if (!time) { alert('请输入日程时间！'); return; }

  var schedules = getSchedules();
  var idx = -1;
  for (var i = 0; i < schedules.length; i++) {
    if (schedules[i].id === _detailEventId) { idx = i; break; }
  }
  if (idx === -1) { alert('日程不存在！'); return; }

  // 更新字段
  schedules[idx].title = title;
  schedules[idx].date = date;
  schedules[idx].time = time;
  schedules[idx].duration = duration;
  schedules[idx].location = location;
  schedules[idx].attendees = attendees;
  schedules[idx].source = source;
  schedules[idx].tags = tags;

  saveSchedules(schedules);
  _detailEventId = null;

  closeModal('editEventModal');
  renderTimeline();
  renderHomeSchedule();
  showXP('+10 XP ✏️');
  launchConfetti();
}

// ── 智能输入解析 ──
var _parseTimer = null;
var smartInput = document.getElementById('smartInput');
if (smartInput) {
  smartInput.addEventListener('input', function() {
    clearTimeout(_parseTimer);
    _parseTimer = setTimeout(function() {
      parseSmartInput(smartInput.value.trim());
    }, 500);
  });
}

function parseSmartInput(text) {
  if (!text || text.length < 4) {
    document.getElementById('parsePreview').style.display = 'none';
    return;
  }

  // 时间识别
  var timeMatch = text.match(/(\d{1,2})[:\uFF1A](\d{2})/);
  var parsedTime = timeMatch ? (timeMatch[1].padStart(2,'0') + ':' + timeMatch[2]) : '';

  // 自然语言时间
  if (!parsedTime) {
    var cnNumMap2 = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12};
    if (/(?:今晚|晚上|晚间)\s*(\d{1,2})/.test(text)) {
      var mEv = text.match(/(?:今晚|晚上|晚间)\s*(\d{1,2})/);
      var hEv = parseInt(mEv[1]);
      parsedTime = (hEv < 12 ? hEv + 12 : hEv) + ':00';
    } else if (/(?:今晚|晚上|晚间)\s*([一二三四五六七八九十]+)/.test(text)) {
      var mEvCN = text.match(/(?:今晚|晚上|晚间)\s*([一二三四五六七八九十]+)/);
      var hEvCN = cnNumMap2[mEvCN[1]] || 8;
      parsedTime = (hEvCN < 12 ? hEvCN + 12 : hEvCN) + ':00';
    } else if (/上午/.test(text) && !(/\d/.test(text))) {
      parsedTime = '10:00';
    } else if (/中午/.test(text)) parsedTime = '12:00';
    else if (/下午\s*(\d{1,2})/.test(text)) {
      var m = text.match(/下午\s*(\d{1,2})/);
      var h = parseInt(m[1]);
      parsedTime = (h < 12 ? h + 12 : h) + ':00';
    }
    else if (/晚上/.test(text)) parsedTime = '19:00';
    else if (/(\d{1,2})\s*点/.test(text)) {
      var m2 = text.match(/(\d{1,2})\s*点/);
      var hNum = parseInt(m2[1]);
      if (/晚|今晚/.test(text) && hNum < 12) hNum += 12;
      parsedTime = String(hNum).padStart(2,'0') + ':00';
    }
    else if (/([一二三四五六七八九十]+)\s*点/.test(text)) {
      var mCNP = text.match(/([一二三四五六七八九十]+)\s*点/);
      var hCNP = cnNumMap2[mCNP[1]] || 10;
      if (/晚|今晚|下午/.test(text) && hCNP < 12) hCNP += 12;
      parsedTime = String(hCNP).padStart(2,'0') + ':00';
    }
  }

  // 日期识别
  var dateStr = _selectedDate;
  if (/明天/.test(text)) {
    var tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
    dateStr = tmr.toISOString().split('T')[0];
  } else if (/后天/.test(text)) {
    var dat = new Date(); dat.setDate(dat.getDate() + 2);
    dateStr = dat.toISOString().split('T')[0];
  } else if (/下周([一二三四五六日天])/.test(text)) {
    var dayMap = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'日':0,'天':0};
    var dm = text.match(/下周([一二三四五六日天])/);
    var target = dayMap[dm[1]];
    var nw = new Date();
    var diff = (target - nw.getDay() + 7) % 7 + 7;
    nw.setDate(nw.getDate() + diff);
    dateStr = nw.toISOString().split('T')[0];
  }
  var dateMatch = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  if (dateMatch) {
    dateStr = '2026-' + dateMatch[1].padStart(2,'0') + '-' + dateMatch[2].padStart(2,'0');
  }

  // 地点识别
  var location = '';
  var locMatch = text.match(/(?:在|@|地点[：:]?\s*)([^\s,，。\n]+)/);
  if (locMatch) location = locMatch[1];
  if (!location) {
    var locWords = ['会议室','腾讯会议','线上','大会议室','茶水间','办公室','咖啡厅'];
    for (var i = 0; i < locWords.length; i++) {
      if (text.includes(locWords[i])) { location = locWords[i]; break; }
    }
  }

  // 参与人识别
  var attendees = '';
  var atMatch = text.match(/@([\u4e00-\u9fff\w]+)/g);
  if (atMatch) attendees = atMatch.join(' ');
  var notifyMatch = text.match(/(?:通知|邀请|叫上)\s*([\u4e00-\u9fff]+(?:和[\u4e00-\u9fff]+)*)/);
  if (notifyMatch && !attendees) attendees = notifyMatch[1];

  // 时长识别
  var duration = 60;
  var durMatch = text.match(/(\d+)\s*(?:分钟|min)/);
  if (durMatch) duration = parseInt(durMatch[1]);
  var durHMatch = text.match(/(\d+)\s*(?:小时|hour)/);
  if (durHMatch) duration = parseInt(durHMatch[1]) * 60;

  // 标题 — 去除时间地点等信息后的核心内容
  var title = text
    .replace(/帮我|帮忙|请|麻烦/g, '')
    .replace(/订|预定|预约|安排|创建|添加|建/g, '')
    .replace(/一个|个/g, '')
    .replace(/明天|后天|今天|今晚|下周[一二三四五六日天]/g, '')
    .replace(/上午|下午|晚上|中午|晚间|早上/g, '')
    .replace(/\d{1,2}[:\uFF1A]\d{2}/g, '')
    .replace(/\d{1,2}\s*[点时]/g, '')
    .replace(/\d{1,2}\s*月\s*\d{1,2}\s*[日号]/g, '')
    .replace(/在\s*\S+/g, '')
    .replace(/@\S+/g, '')
    .replace(/通知\s*\S+/g, '')
    .replace(/邀请\s*\S+/g, '')
    .replace(/\d+\s*(?:分钟|小时|min|hour)/g, '')
    .replace(/[，,。\s]+/g, ' ')
    .trim();
  if (!title || title.length < 2) title = text.substring(0, 20);

  // 填充预览和表单
  document.getElementById('parsePreview').style.display = 'block';
  document.getElementById('parsedTitle').textContent = title || '—';
  document.getElementById('parsedDate').textContent = dateStr || '—';
  document.getElementById('parsedTime').textContent = parsedTime || '—';
  document.getElementById('parsedLocation').textContent = location || '—';
  document.getElementById('parsedAttendees').textContent = attendees || '—';
  document.getElementById('parsedDuration').textContent = duration + '分钟';

  // 同步到手动表单
  document.getElementById('evTitle').value = title || '';
  document.getElementById('evDate').value = dateStr || '';
  document.getElementById('evTime').value = parsedTime || '';
  document.getElementById('evDuration').value = duration;
  document.getElementById('evLocation').value = location || '';
  document.getElementById('evAttendees').value = attendees || '';
}

// ── 语音输入 ──
var _voiceRecording = false;
var _recognition = null;

function toggleVoiceInput() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    // 模拟语音输入
    simulateVoice();
    return;
  }
  if (_voiceRecording) {
    stopVoice();
    return;
  }
  startVoice();
}

function startVoice() {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  _recognition = new SR();
  _recognition.lang = 'zh-CN';
  _recognition.continuous = false;
  _recognition.interimResults = true;

  _recognition.onresult = function(e) {
    var text = '';
    for (var i = 0; i < e.results.length; i++) {
      text += e.results[i][0].transcript;
    }
    document.getElementById('smartInput').value = text;
    parseSmartInput(text);
  };
  _recognition.onend = function() { stopVoice(); };
  _recognition.onerror = function() { stopVoice(); simulateVoice(); };

  _recognition.start();
  _voiceRecording = true;
  document.getElementById('voiceBtn').classList.add('recording');
  document.getElementById('voiceStatus').style.display = 'flex';
  document.getElementById('smartHint').style.display = 'none';
}

function stopVoice() {
  if (_recognition) { try { _recognition.stop(); } catch(e) {} }
  _voiceRecording = false;
  document.getElementById('voiceBtn').classList.remove('recording');
  document.getElementById('voiceStatus').style.display = 'none';
  document.getElementById('smartHint').style.display = 'block';
}

function simulateVoice() {
  // 模拟语音输入效果
  _voiceRecording = true;
  document.getElementById('voiceBtn').classList.add('recording');
  document.getElementById('voiceStatus').style.display = 'flex';
  document.getElementById('smartHint').style.display = 'none';

  var sampleTexts = [
    '明天下午3点在会议室A开产品评审会',
    '下周三上午10点 腾讯会议 Q2规划讨论',
    '今天下午5点 线上代码Review 通知技术组'
  ];
  var sample = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
  var inp = document.getElementById('smartInput');

  setTimeout(function() {
    // 逐字显示效果
    var idx = 0;
    var typeTimer = setInterval(function() {
      if (idx < sample.length) {
        inp.value = sample.substring(0, idx + 1);
        idx++;
      } else {
        clearInterval(typeTimer);
        parseSmartInput(sample);
        stopVoice();
      }
    }, 80);
  }, 800);
}

// ── 打开智能添加日程 ──
function openSmartAddEvent() {
  var d = new Date();
  document.getElementById('evDate').value = _selectedDate || d.toISOString().split('T')[0];
  document.getElementById('evTime').value = String(d.getHours() + 1).padStart(2,'0') + ':00';
  document.getElementById('evTitle').value = '';
  document.getElementById('evLocation').value = '';
  document.getElementById('evAttendees').value = '';
  document.getElementById('evDuration').value = '60';
  document.getElementById('smartInput').value = '';
  document.getElementById('parsePreview').style.display = 'none';
  openModal('addEventModal');
}

// ── 日程冲突检测 ──
function checkConflicts(date, time, duration) {
  var schedules = getSchedulesForDate(date);
  var parts = time.split(':');
  var newStart = parseInt(parts[0]) * 60 + parseInt(parts[1]);
  var newEnd = newStart + (duration || 60);

  return schedules.filter(function(s) {
    var sp = s.time.split(':');
    var existStart = parseInt(sp[0]) * 60 + parseInt(sp[1]);
    var existEnd = existStart + (s.duration || 60);
    // 检查重叠
    return newStart < existEnd && newEnd > existStart;
  });
}

// ── 提交日程（检查冲突） ──
function submitEvent() {
  var title = document.getElementById('evTitle').value.trim();
  var date = document.getElementById('evDate').value;
  var time = document.getElementById('evTime').value;
  var duration = parseInt(document.getElementById('evDuration').value) || 60;
  var location = document.getElementById('evLocation').value.trim();
  var attendees = document.getElementById('evAttendees').value.trim();
  var source = document.getElementById('evSource').value;

  if (!title) { alert('请输入日程标题！'); return; }
  if (!time) { alert('请输入日程时间！'); return; }

  // 暂存待添加的日程
  var colors = ['#FF6B35','#7B5EA7','#06D6A0','#FF6B9D','#4ECDC4','#F5A623','#E85D5D'];
  _pendingEvent = {
    id: 'ev_' + Date.now(),
    title: title,
    date: date,
    time: time,
    duration: duration,
    location: location,
    attendees: attendees,
    source: source,
    color: colors[Math.floor(Math.random() * colors.length)],
    tags: []
  };

  // 自动标签
  if (/产品|需求|PRD/.test(title)) _pendingEvent.tags.push('产品');
  if (/设计|UI|UX/.test(title)) _pendingEvent.tags.push('设计');
  if (/技术|代码|开发|Review/.test(title)) _pendingEvent.tags.push('技术');
  if (/规划|计划|OKR/.test(title)) _pendingEvent.tags.push('规划');
  if (/团队|全员|团建/.test(title)) _pendingEvent.tags.push('团队');

  closeModal('addEventModal');

  // 检查冲突
  var conflicts = checkConflicts(date, time, duration);
  if (conflicts.length > 0) {
    _pendingConflicts = conflicts;
    // 注入猫咪到冲突弹窗
    var cc = document.getElementById('conflictCatContainer');
    if (cc && typeof catSVG === 'function') {
      cc.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
    }
    openModal('conflictModal');
  } else {
    doAddEvent();
  }
}

var _pendingConflicts = [];

// 查阅冲突日程
function viewConflicts() {
  closeModal('conflictModal');
  var list = document.getElementById('conflictList');
  list.innerHTML = _pendingConflicts.map(function(s) {
    var endParts = s.time.split(':');
    var endMin = parseInt(endParts[0]) * 60 + parseInt(endParts[1]) + (s.duration || 60);
    var endH = Math.floor(endMin / 60).toString().padStart(2,'0');
    var endM = (endMin % 60).toString().padStart(2,'0');
    return '<div class="conflict-item">' +
      '<div class="ci-title">⚠️ ' + s.title + '</div>' +
      '<div class="ci-time">⏰ ' + s.time + ' - ' + endH + ':' + endM + ' (' + (s.duration || 60) + '分钟)</div>' +
      '<div class="ci-loc">📍 ' + (s.location || '未指定地点') + '</div>' +
    '</div>';
  }).join('');
  openModal('conflictDetailModal');
}

// 跳过冲突检查 — 继续询问是否添加
function skipConflictCheck() {
  closeModal('conflictModal');
  var cc2 = document.getElementById('confirmCatContainer');
  if (cc2 && typeof catSVG === 'function') {
    cc2.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
  }
  openModal('confirmAddModal');
}

// 冲突详情后仍然添加
function confirmAddAfterConflict() {
  closeModal('conflictDetailModal');
  doAddEvent();
}

// 取消添加
function cancelAddEvent() {
  closeModal('conflictDetailModal');
  closeModal('confirmAddModal');
  closeModal('conflictModal');
  _pendingEvent = null;
}

// 确认添加日程
function doAddEvent() {
  closeModal('confirmAddModal');
  closeModal('conflictModal');
  if (!_pendingEvent) return;

  var ev = _pendingEvent;
  var schedules = getSchedules();
  schedules.push(ev);
  saveSchedules(schedules);
  _pendingEvent = null;

  // 刷新日程页
  renderTimeline();
  // 刷新首页日程列表
  renderHomeSchedule();

  showXP('+15 XP 📅');
  launchConfetti();

  // 设置提醒
  setupReminder(ev);

  // AI对话确认
  if (document.getElementById('aiChat').classList.contains('active')) {
    setTimeout(function() {
      aiAppendMsg('✅ 日程「' + ev.title + '」已添加到 ' + ev.date + ' ' + ev.time + '！\n\n我会在会议前10分钟提醒你 ⏰', 'cat');
    }, 500);
  }
}

// ── 日程提醒系统 ──
function setupReminder(ev) {
  var now = new Date();
  var evDateTime = new Date(ev.date + 'T' + ev.time + ':00');
  var reminderTime = new Date(evDateTime.getTime() - 10 * 60 * 1000); // 提前10分钟

  var delay = reminderTime.getTime() - now.getTime();
  if (delay <= 0) return; // 已过期

  _reminderTimers[ev.id] = setTimeout(function() {
    showScheduleReminder(ev);
  }, delay);
}

function showScheduleReminder(ev) {
  // 注入猫咪
  var rc = document.getElementById('reminderCatContainer');
  if (rc && typeof catSVG === 'function') {
    rc.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
  }

  document.getElementById('reminderText').textContent = '还有10min你的「' + ev.title + '」开始啦！🐱';
  document.getElementById('reminderDetail').textContent = ev.time + ' · ' + (ev.location || '');
  document.getElementById('reminderInfo').innerHTML =
    '📝 <b>' + ev.title + '</b><br>' +
    '⏰ ' + ev.time + '<br>' +
    '📍 ' + (ev.location || '未指定地点') + '<br>' +
    '👥 ' + (ev.attendees || '无');

  openModal('reminderModal');

  // 语音播报
  speakReminder(ev);
}

// ── Edge TTS 高质量语音播报 ──
var _ttsAudio = null; // 全局引用，方便停止

function speakReminder(ev) {
  var text = '喵~还有十分钟，你的' + ev.title + '就要开始啦！快准备一下吧~';

  // 停止之前的播放
  if (_ttsAudio) {
    _ttsAudio.pause();
    _ttsAudio = null;
  }

  // 调用 Edge TTS API（微软晓晓 - 高质量中文女声）
  console.log('[SmartCat TTS] 请求 Edge TTS 合成...');
  fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text,
      voice: 'zh-CN-XiaoxiaoNeural', // 晓晓 - 温柔自然
      rate: '-5%',   // 稍慢，更温柔
      pitch: '+8%',  // 稍高，更可爱
    })
  })
  .then(function(resp) {
    if (!resp.ok) throw new Error('TTS API 返回 ' + resp.status);
    return resp.blob();
  })
  .then(function(blob) {
    var url = URL.createObjectURL(blob);
    _ttsAudio = new Audio(url);
    _ttsAudio.volume = 0.8;
    _ttsAudio.play().then(function() {
      console.log('[SmartCat TTS] ✅ Edge TTS 播放中 (XiaoxiaoNeural)');
    }).catch(function(e) {
      console.warn('[SmartCat TTS] 播放失败，回退到 Web Speech:', e);
      speakReminderFallback(ev);
    });
    // 播放完释放
    _ttsAudio.onended = function() {
      URL.revokeObjectURL(url);
      _ttsAudio = null;
    };
  })
  .catch(function(err) {
    console.warn('[SmartCat TTS] Edge TTS 不可用，回退:', err);
    speakReminderFallback(ev);
  });
}

// Web Speech API 回退方案
function speakReminderFallback(ev) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  var msg = new SpeechSynthesisUtterance();
  msg.text = '喵~还有十分钟，你的' + ev.title + '就要开始啦！';
  msg.lang = 'zh-CN';
  msg.rate = 0.9;
  msg.pitch = 1.3;
  msg.volume = 0.75;
  var voices = speechSynthesis.getVoices();
  for (var i = 0; i < voices.length; i++) {
    var vl = voices[i].lang || '';
    if (vl.indexOf('zh') === 0) { msg.voice = voices[i]; break; }
  }
  speechSynthesis.speak(msg);
}

function dismissReminder() {
  closeModal('reminderModal');
  // 停止 Edge TTS
  if (_ttsAudio) {
    _ttsAudio.pause();
    _ttsAudio = null;
  }
  // 停止 Web Speech（回退方案）
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
  // 关闭提醒后 1.5 秒触发 mock 冲突日程添加
  if (!_mockConflictFired) {
    setTimeout(function() {
      console.log('[SmartCat] 提醒关闭后触发冲突日程 mock');
      mockConflictSchedule();
    }, 1500);
  }
}

// 初始化所有今日日程的提醒
function initAllReminders() {
  var today = new Date().toISOString().split('T')[0];
  var schedules = getSchedulesForDate(today);
  schedules.forEach(function(s) {
    setupReminder(s);
  });
}
setTimeout(initAllReminders, 1000);

// ── 启动时检查 CalDAV 连接状态 ──
setTimeout(function() {
  fetch('/api/caldav/status')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data.connected) {
        var dot = document.getElementById('phoneSyncDot');
        var status = document.getElementById('phoneSyncStatus');
        if (dot) dot.classList.add('synced');
        if (status) status.textContent = (data.providerName || '手机') + ' 已连接';
        console.log('[CalDAV] 已连接:', data.providerName, data.username);
      }
    })
    .catch(function() {});
  
  // 同时检查企业微信连接状态
  fetch('/api/wecom/status')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data.connected) {
        var dot = document.getElementById('wecomSyncDot');
        var status = document.getElementById('wecomSyncStatus');
        if (dot) dot.classList.add('synced');
        if (status) status.textContent = '企业微信 已连接';
        console.log('[WeCom] 已连接:', data.corpId);
      }
    })
    .catch(function() {});
}, 1500);

// ── 首页"添加日程"快捷卡片跳转改写 ──
// 覆盖之前的 goToTask 中 schedule 的行为

// ── TASK TOGGLE ──
function toggleTask(cb) {
  cb.classList.toggle('done');
  const title = cb.nextElementSibling.querySelector('.ttitle');
  title.classList.toggle('done');
  if (cb.classList.contains('done')) {
    cb.innerHTML = '✓';
    showXP('+10 XP ⭐');
    launchConfetti();
  } else {
    cb.innerHTML = '';
  }
}

// ── CHAT ENGINE ──
const CAT_RESPONSES = {
  '日程': {
    text: '好的！请告诉我你需要安排的时间段，我来帮你规划 📅\n\n你可以这样说：\n「明天上午10点，产品会议，1小时」\n「下周三下午，客户拜访，下午2点」\n\n或者直接点击下方快速添加！',
    qr: ['明天安排', '下周计划', '直接添加日程'],
    action: () => setTimeout(() => openAddEvent(), 1000)
  },
  '会议': {
    text: '明白！请上传你的会议纪要文件，我来帮你自动提取：\n\n✅ 关键决策事项\n👤 责任人分配\n📅 截止时间节点\n📊 生成项目追踪表',
    qr: ['上传文件', '粘贴文字内容', '查看示例'],
    card: { title: '📤 支持格式', items: ['.txt  纯文字会议记录', '.docx  Word会议文档', '.pdf  扫描版纪要'], btn: '前往上传', btnAct: () => { showScreen('projects'); setTimeout(triggerUpload, 400); } }
  },
  '邮件': {
    text: '当然可以帮你起草邮件！请告诉我：\n\n1️⃣ 收件人是谁？（职位/关系）\n2️⃣ 邮件主题？\n3️⃣ 核心要点？\n\n我会帮你写一封专业且友好的邮件 ✉️',
    qr: ['催进度邮件', '会议邀请函', '项目汇报邮件', '道歉/说明邮件']
  },
  '催进度': {
    text: '以下是一封催进度邮件模板，你可以直接使用或修改：\n\n---\n主题：关于 [项目名称] 进度跟进\n\n您好，\n\n希望您一切顺利！想跟进一下 [项目名称] 的最新进展。根据我们之前的计划，[任务/里程碑] 预计在 [日期] 完成，想了解目前的状态，以及是否需要任何支持。\n\n期待您的回复，谢谢！\n\n[你的名字]',
    qr: ['复制这封邮件', '修改主题', '继续聊']
  },
  '番茄': {
    text: '加油！专注模式开启 🍅\n\n25分钟全力冲刺，然后休息5分钟。研究表明这是最有效的专注节奏！\n\nSmartCat 会帮你计时，期间不要分心哦 👊',
    qr: ['25min工作', '5min短休', '15min长休'],
    action: () => setTimeout(() => openFocus(), 500)
  },
  '项目': {
    text: '这是你的项目概况 📊',
    qr: ['查看详情', '逾期任务', '我的待办'],
    card: { title: '📊 项目概况', items: ['App 3.0重设计  68%  进行中 ✅', '数据平台 v2  35%  有风险 ⚠️', '用户运营系统  90%  待上线 ⏸️'], btn: '前往项目看板', btnAct: () => showScreen('projects') }
  },
  'default': {
    text: '喵~ 我理解你了！让我帮你处理 😸\n\n还有什么需要帮忙的吗？',
    qr: ['安排日程', '整理会议', '写邮件', '专注计时']
  }
};

let isTyping = false;

function sendMsg() {
  const inp = document.getElementById('cinput');
  const text = inp.value.trim();
  if (!text || isTyping) return;
  inp.value = '';
  inp.style.height = 'auto';
  appendMsg(text, 'user');
  setTimeout(() => catReply(text), 600);
}

function sendQ(text) {
  const qr = document.getElementById('qreplies');
  if (qr) { qr.style.display = 'none'; }
  appendMsg(text, 'user');
  catSetState('wave');
  setTimeout(() => catSetState('idle'), 600);
  setTimeout(() => catReply(text), 600);
}

// 消息头像（使用动态猫咪mini组件）
function getCAT_SVG_MINI() {
  if (typeof catSVG === 'function') return catSVG(36, 36, 'mini', '');
  return '<img src="cat.png" style="width:36px;height:36px;object-fit:contain;border-radius:50%" alt="SmartCat">';
}

function appendMsg(text, sender) {
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = `msg ${sender}`;
  const now = new Date();
  const t = `${now.getHours()}:${String(now.getMinutes()).padStart(2,'0')}`;
  div.innerHTML = sender === 'cat'
    ? `<div class="mavatar">${getCAT_SVG_MINI()}</div><div><div class="mbubble">${text.replace(/\n/g,'<br>')}</div><div class="mtime">${t}</div></div>`
    : `<div><div class="mbubble">${text}</div><div class="mtime">${t}</div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = 'msg cat';
  div.id = 'typingEl';
  div.innerHTML = `<div class="mavatar">${getCAT_SVG_MINI()}</div><div class="typing-dots"><div class="tdot"></div><div class="tdot"></div><div class="tdot"></div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  isTyping = true;
  catSetState('thinking');
  catShowBubble('正在思考…');
}

function hideTyping() {
  const el = document.getElementById('typingEl');
  if (el) el.remove();
  isTyping = false;
  catSetState('happy');
  catShowBubble('喵！');
  catSpawnParticles(['✨','⭐','💫','🌟']);
  setTimeout(() => catSetState('idle'), 1200);
  setTimeout(() => catHideBubble(), 1000);
}

function appendCard(card) {
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = 'msg cat';
  const items = card.items.map(i => `<div class="mcard-item">✦ ${i}</div>`).join('');
  const btnHtml = card.btn ? `<button class="mcard-btn" id="mcardBtn">${card.btn}</button>` : '';
  div.innerHTML = `<div class="mavatar">🐱</div><div class="mcard"><div class="mcard-title">${card.title}</div>${items}${btnHtml}</div>`;
  msgs.appendChild(div);
  if (card.btnAct) {
    setTimeout(() => {
      const b = document.getElementById('mcardBtn');
      if (b) { b.id = ''; b.onclick = card.btnAct; }
    }, 100);
  }
  msgs.scrollTop = msgs.scrollHeight;
}

function appendQR(items) {
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = 'qreplies';
  div.innerHTML = items.map(t => `<button class="qrbtn" onclick="sendQ('${t}');this.parentNode.style.display='none'">${t}</button>`).join('');
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function catReply(userText) {
  showTyping();
  const key = Object.keys(CAT_RESPONSES).find(k => k !== 'default' && userText.includes(k)) || 'default';
  const resp = CAT_RESPONSES[key] || CAT_RESPONSES['default'];
  const delay = Math.min(900 + userText.length * 18, 2200);
  setTimeout(() => {
    hideTyping();
    appendMsg(resp.text, 'cat');
    if (resp.card) setTimeout(() => appendCard(resp.card), 300);
    if (resp.qr) setTimeout(() => appendQR(resp.qr), resp.card ? 600 : 300);
    if (resp.action) resp.action();
    showXP('+5 XP 💬');
  }, delay);
}

// ── FILE UPLOAD ──
function handleFile(input) {
  if (!input.files || !input.files[0]) return;
  const f = input.files[0];
  appendMsg(`📎 已上传：${f.name}`, 'user');
  showTyping();
  setTimeout(() => {
    hideTyping();
    appendMsg(`收到文件 「${f.name}」！正在分析会议内容... 🔍`, 'cat');
    setTimeout(() => simulateMeetingAnalysis(f.name), 1200);
  }, 1000);
  input.value = '';
}

function simulateMeetingAnalysis(filename) {
  appendMsg('分析完成！以下是从会议纪要中提取的任务追踪表 📊', 'cat');
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = 'msg cat';
  div.innerHTML = `<div class="mavatar">🐱</div><div class="mcard" style="max-width:88%">
    <div class="mcard-title">📋 任务追踪表 — ${filename}</div>
    <table style="width:100%;border-collapse:collapse;font-size:12px">
      <tr style="border-bottom:2px solid #F0EDE8">
        <th style="text-align:left;padding:6px 4px;color:#A0A0A0;font-size:11px">任务</th>
        <th style="text-align:left;padding:6px 4px;color:#A0A0A0;font-size:11px">负责人</th>
        <th style="text-align:left;padding:6px 4px;color:#A0A0A0;font-size:11px">截止</th>
        <th style="text-align:left;padding:6px 4px;color:#A0A0A0;font-size:11px">状态</th>
      </tr>
      <tr style="border-bottom:1px solid #F7F5F2">
        <td style="padding:8px 4px;font-weight:700">完成产品原型</td>
        <td style="padding:8px 4px"><span class="chip-person">👩 李明</span></td>
        <td style="padding:8px 4px;color:#F5A623;font-weight:700">4/18</td>
        <td style="padding:8px 4px"><span class="chip-status cs-prog">进行中</span></td>
      </tr>
      <tr style="border-bottom:1px solid #F7F5F2">
        <td style="padding:8px 4px;font-weight:700">撰写技术方案</td>
        <td style="padding:8px 4px"><span class="chip-person">👨 王工</span></td>
        <td style="padding:8px 4px;color:#E85D5D;font-weight:700">4/16</td>
        <td style="padding:8px 4px"><span class="chip-status cs-todo">待处理</span></td>
      </tr>
      <tr style="border-bottom:1px solid #F7F5F2">
        <td style="padding:8px 4px;font-weight:700">用户调研报告</td>
        <td style="padding:8px 4px"><span class="chip-person">👩 张芳</span></td>
        <td style="padding:8px 4px;color:#27AE60;font-weight:700">4/20</td>
        <td style="padding:8px 4px"><span class="chip-status cs-done">完成</span></td>
      </tr>
      <tr>
        <td style="padding:8px 4px;font-weight:700">数据库优化</td>
        <td style="padding:8px 4px"><span class="chip-person">🧑 陈工</span></td>
        <td style="padding:8px 4px;color:#F5A623;font-weight:700">4/22</td>
        <td style="padding:8px 4px"><span class="chip-status cs-todo">待处理</span></td>
      </tr>
    </table>
    <button class="mcard-btn" onclick="syncToProjects()">✨ 同步到项目看板</button>
  </div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  appendQR(['发送给团队', '添加更多任务', '查看项目']);
  showXP('+30 XP 📋');
  launchConfetti();
}

function syncToProjects() {
  appendMsg('已同步到项目看板！', 'user');
  setTimeout(() => {
    appendMsg('✅ 任务已同步！团队成员将收到通知 🎉\n\n每位负责人已被分配对应任务，你可以在项目看板查看进度。', 'cat');
    showXP('+20 XP ✅');
  }, 800);
}

// ── ADD EVENT MODAL (兼容旧调用) ──
function openAddEvent() {
  openSmartAddEvent();
}

// ── FOCUS TIMER (Modal版 保留兼容) ──
let timerInterval = null;
let timerSeconds = 25 * 60;
let timerRunning = false;

function openFocus() {
  openModal('focusModal');
}

function setTimer(mins, label) {
  clearInterval(timerInterval);
  timerRunning = false;
  timerSeconds = mins * 60;
  updateTimerDisplay();
  document.getElementById('timerStartBtn').textContent = '▶ 开始';
}

function startTimer() {
  if (timerRunning) {
    clearInterval(timerInterval);
    timerRunning = false;
    document.getElementById('timerStartBtn').textContent = '▶ 继续';
  } else {
    timerRunning = true;
    document.getElementById('timerStartBtn').textContent = '⏸ 暂停';
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds--;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        timerRunning = false;
        document.getElementById('timerStartBtn').textContent = '▶ 开始';
        showXP('+25 XP 🍅');
        launchConfetti();
        alert('🍅 专注完成！休息一下吧，喵~');
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  timerSeconds = 25 * 60;
  updateTimerDisplay();
  document.getElementById('timerStartBtn').textContent = '▶ 开始';
}

function updateTimerDisplay() {
  const m = Math.floor(timerSeconds / 60).toString().padStart(2,'0');
  const s = (timerSeconds % 60).toString().padStart(2,'0');
  document.getElementById('timerDisp').textContent = `${m}:${s}`;
}

// ── FOCUS PAGE (独立页面版) ──
let focusInterval = null;
let focusSeconds = 25 * 60;
let focusRunning = false;
let focusTotalSeconds = 25 * 60;

function initFocusPage() {
  const fc = document.getElementById('focusCatContainer');
  if (fc && typeof catSVG === 'function') {
    fc.innerHTML = catSVG(80, 100, 'full', 'cat-focus-anim');
  }
}
// 页面加载后初始化
setTimeout(initFocusPage, 100);

function updateFocusDisplay() {
  const m = Math.floor(focusSeconds / 60).toString().padStart(2,'0');
  const s = (focusSeconds % 60).toString().padStart(2,'0');
  const disp = document.getElementById('focusTimerDisp');
  if (disp) disp.textContent = `${m}:${s}`;
  // 更新进度环
  const ring = document.getElementById('focusRing');
  if (ring) {
    const circumference = 2 * Math.PI * 100; // r=100
    const progress = (focusTotalSeconds - focusSeconds) / focusTotalSeconds;
    ring.setAttribute('stroke-dashoffset', circumference * (1 - progress));
  }
}

function startFocusTimer() {
  const btn = document.getElementById('focusStartBtn');
  if (focusRunning) {
    clearInterval(focusInterval);
    focusRunning = false;
    btn.textContent = '▶ 继续专注';
    // 更新猫咪消息
    var msg = document.querySelector('.focus-cat-msg');
    if (msg) msg.textContent = '暂停了？休息一下也好～ 😌';
  } else {
    focusRunning = true;
    btn.textContent = '⏸ 暂停';
    var msg = document.querySelector('.focus-cat-msg');
    if (msg) msg.textContent = '加油！专注中… 🔥';
    focusInterval = setInterval(function() {
      if (focusSeconds > 0) {
        focusSeconds--;
        updateFocusDisplay();
      } else {
        clearInterval(focusInterval);
        focusRunning = false;
        btn.textContent = '▶ 再来一轮';
        showXP('+25 XP 🍅');
        launchConfetti();
        var msg = document.querySelector('.focus-cat-msg');
        if (msg) msg.textContent = '太棒了！完成了一个番茄🍅！';
      }
    }, 1000);
  }
}

function resetFocusTimer() {
  clearInterval(focusInterval);
  focusRunning = false;
  focusSeconds = focusTotalSeconds;
  updateFocusDisplay();
  var btn = document.getElementById('focusStartBtn');
  if (btn) btn.textContent = '▶ 开始专注';
  var msg = document.querySelector('.focus-cat-msg');
  if (msg) msg.textContent = '专注模式开启，加油！💪';
}

function setFocusMode(el, mins) {
  clearInterval(focusInterval);
  focusRunning = false;
  focusTotalSeconds = mins * 60;
  focusSeconds = focusTotalSeconds;
  updateFocusDisplay();
  var btn = document.getElementById('focusStartBtn');
  if (btn) btn.textContent = '▶ 开始专注';
  // 更新active状态
  document.querySelectorAll('.focus-mode').forEach(function(b) { b.classList.remove('active'); });
  el.classList.add('active');
  // 更新猫咪消息
  var msg = document.querySelector('.focus-cat-msg');
  if (msg) {
    var labels = { 25:'专注模式开启，加油！💪', 5:'短暂休息，放松一下 😊', 15:'好好休息，恢复精力 🌿' };
    msg.textContent = labels[mins] || '准备好了吗？';
  }
}

// ── UPLOAD TRIGGER ──
function triggerUpload() {
  const zone = document.getElementById('uploadZone');
  zone.classList.add('drag');
  setTimeout(() => zone.classList.remove('drag'), 300);
  // simulate upload
  setTimeout(() => showMeetingResult(), 400);
}

function showMeetingResult() {
  const container = document.getElementById('meetingResult');
  container.style.display = 'block';
  container.style.animation = 'msgIn .4s ease-out';
  container.innerHTML = `
  <div class="meet-result">
    <div class="meet-hdr">
      <div class="meet-icon">📋</div>
      <div><div class="meet-title">Q2规划会议 — 4月14日</div><div class="meet-sub">SmartCat 自动提取 · 4条任务</div></div>
    </div>
    <table class="task-tbl">
      <thead><tr><th>任务</th><th>负责人</th><th>截止日</th><th>状态</th></tr></thead>
      <tbody>
        <tr><td>完成产品原型 v2</td><td><span class="chip-person">👩 李明</span></td><td style="color:#F5A623;font-weight:700">4/18</td><td><span class="chip-status cs-prog">进行中</span></td></tr>
        <tr><td>技术架构文档</td><td><span class="chip-person">👨 王工</span></td><td style="color:#E85D5D;font-weight:700">4/16</td><td><span class="chip-status cs-todo">待处理</span></td></tr>
        <tr><td>用户调研报告</td><td><span class="chip-person">👩 张芳</span></td><td style="color:#27AE60;font-weight:700">4/20</td><td><span class="chip-status cs-done">完成</span></td></tr>
        <tr><td>数据库性能优化</td><td><span class="chip-person">🧑 陈工</span></td><td style="color:#F5A623;font-weight:700">4/22</td><td><span class="chip-status cs-todo">待处理</span></td></tr>
      </tbody>
    </table>
    <button class="sbtn" style="margin-top:14px" onclick="this.textContent='✅ 已同步至项目看板！';this.style.background='#06D6A0';showXP('+30 XP ✅');launchConfetti()">✨ 同步至项目看板</button>
  </div>`;
  showXP('+30 XP 📋');
  launchConfetti();
}

// ── PROJECT DETAIL ──
function openProj(name, pct, status) {
  document.getElementById('projModalTitle').textContent = name;
  const statusMap = { active: '进行中', risk: '⚠️ 有风险', hold: '暂停' };
  document.getElementById('projModalContent').innerHTML = `
    <p style="color:#6B6B6B;font-weight:600;margin-bottom:16px">状态：${statusMap[status] || status} · 完成度 ${pct}%</p>
    <div class="pprog-row" style="margin-bottom:16px">
      <div class="pprog-bar"><div class="pprog-fill" style="width:${pct}%"></div></div>
      <span class="ppct">${pct}%</span>
    </div>
    <div class="sec-title" style="margin:0 0 10px">本周任务</div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <div class="titem" style="cursor:default"><div class="tchk done">✓</div><div class="tinfo"><div class="ttitle done">需求文档确认</div><div class="tmeta">负责：李明</div></div><span class="tprio low">完成</span></div>
      <div class="titem" style="cursor:default"><div class="tchk"></div><div class="tinfo"><div class="ttitle">UI原型设计</div><div class="tmeta">负责：王芳 · 截止4/18</div></div><span class="tprio high">紧急</span></div>
      <div class="titem" style="cursor:default"><div class="tchk"></div><div class="tinfo"><div class="ttitle">后端接口开发</div><div class="tmeta">负责：张工 · 截止4/22</div></div><span class="tprio med">中等</span></div>
    </div>
    <button class="sbtn" style="margin-top:16px" onclick="closeModal('projModal');showScreen('chat');setTimeout(()=>sendQ('查看项目进度'),400)">💬 让SmartCat分析</button>
  `;
  openModal('projModal');
}

// ── ACHIEVEMENT ──
function showAchieve(icon, title, desc) {
  document.getElementById('aIcon').textContent = icon;
  document.getElementById('aTitle').textContent = title;
  document.getElementById('aDesc').textContent = desc;
  openModal('achieveModal');
}

// ── MODALS ──
function openModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id) { document.getElementById(id).classList.remove('show'); }

// Close on overlay click
document.querySelectorAll('.moverlay').forEach(ov => {
  ov.addEventListener('click', e => { if (e.target === ov) ov.classList.remove('show'); });
});

// ── XP POP ──
function showXP(text) {
  const pop = document.getElementById('xpPop');
  pop.textContent = text;
  pop.style.display = 'block';
  pop.style.animation = 'none';
  pop.offsetHeight; // reflow
  pop.style.animation = 'xpPop .5s cubic-bezier(.34,1.56,.64,1)';
  clearTimeout(window._xpTimeout);
  window._xpTimeout = setTimeout(() => pop.style.display = 'none', 1800);
}

// ── CONFETTI ──
function launchConfetti() {
  const colors = ['#FF6B35','#FFD23F','#06D6A0','#7B5EA7','#FF6B9D','#4ECDC4'];
  for (let i = 0; i < 22; i++) {
    const el = document.createElement('div');
    el.className = 'cpiece';
    el.style.cssText = `
      left:${Math.random() * 100}vw;
      top:${-10 + Math.random() * -20}px;
      background:${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration:${1.2 + Math.random() * 1.4}s;
      animation-delay:${Math.random() * 0.4}s;
      transform:rotate(${Math.random() * 360}deg);
      border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
    `;
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }
}

// ── DRAG AND DROP on upload zone ──
const uz = document.getElementById('uploadZone');
if (uz) {
  uz.addEventListener('dragover', e => { e.preventDefault(); uz.classList.add('drag'); });
  uz.addEventListener('dragleave', () => uz.classList.remove('drag'));
  uz.addEventListener('drop', e => {
    e.preventDefault();
    uz.classList.remove('drag');
    const files = e.dataTransfer.files;
    if (files.length) {
      showMeetingResult();
    }
  });
}

// ── KEYBOARD: close modal on Escape ──
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.moverlay.show').forEach(m => m.classList.remove('show'));
  }
});

// ════════════════════════════════════
//  🐱 STAGE CAT — 动态猫咪控制系统
// ════════════════════════════════════

const STATES = ['idle','thinking','happy','wave'];
let _catState = 'idle';
let _bubbleTimer = null;
let _stateTimer = null;

/** 切换猫咪状态 */
function catSetState(state) {
  const stage = document.getElementById('catStage');
  if (!stage) return;
  STATES.forEach(s => stage.classList.remove(s));
  stage.classList.add(state);
  _catState = state;

  // 更新状态标签
  const label = document.getElementById('catStateLabel');
  if (label) {
    const map = {
      idle: '空闲中~',
      thinking: '思考中…',
      happy: '太棒了！',
      wave: '嗨嗨！'
    };
    label.textContent = map[state] || '';
  }

  // happy 状态自动播放一次后回到 idle
  if (state === 'happy') {
    clearTimeout(_stateTimer);
    _stateTimer = setTimeout(() => catSetState('idle'), 1500);
  }
  if (state === 'wave') {
    clearTimeout(_stateTimer);
    _stateTimer = setTimeout(() => catSetState('idle'), 700);
  }
}

/** 显示猫咪气泡 */
function catShowBubble(text) {
  const bubble = document.getElementById('catBubble');
  if (!bubble) return;
  bubble.textContent = text;
  bubble.classList.remove('hide');
  bubble.classList.add('show');
  clearTimeout(_bubbleTimer);
}

/** 隐藏猫咪气泡 */
function catHideBubble() {
  const bubble = document.getElementById('catBubble');
  if (!bubble) return;
  bubble.classList.remove('show');
  bubble.classList.add('hide');
  clearTimeout(_bubbleTimer);
  _bubbleTimer = setTimeout(() => {
    bubble.classList.remove('hide');
    bubble.textContent = '';
  }, 400);
}

/** 发射粒子 */
function catSpawnParticles(emojis) {
  const container = document.getElementById('catParticles');
  if (!container) return;
  emojis.forEach((em, i) => {
    const el = document.createElement('div');
    el.className = 'cat-particle';
    el.textContent = em;
    el.style.cssText = `
      left: ${30 + Math.random() * 40}%;
      bottom: ${20 + Math.random() * 30}px;
      animation-delay: ${i * 0.1}s;
    `;
    container.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  });
}

/** 点击猫咪互动 */
document.getElementById('stageCatWrap') && document.getElementById('stageCatWrap').addEventListener('click', () => {
  const reactions = [
    { state:'happy', bubble:'喵喵！(=^･ω･^=)', particles:['✨','💕','🌸','⭐'] },
    { state:'happy', bubble:'叫我有什么事吗？😸', particles:['💬','📝','✅'] },
    { state:'wave',  bubble:'么么哒～', particles:['💖','🎀','🌷'] },
    { state:'happy', bubble:'今天也要加油哦！', particles:['⚡','🌟','🔥'] },
    { state:'happy', bubble:'喵？要我帮忙吗～', particles:['💡','📋','🗓️'] },
  ];
  const r = reactions[Math.floor(Math.random() * reactions.length)];
  catSetState(r.state);
  catShowBubble(r.bubble);
  catSpawnParticles(r.particles);
  setTimeout(() => catHideBubble(), 2000);
  setTimeout(() => catSetState('idle'), 1600);
});

// 猫咪入场动画已整合到 showScreen 函数中

// 用户输入时猫咪竖耳关注
const cinput = document.getElementById('cinput');
if (cinput) {
  let _inputTimer = null;
  cinput.addEventListener('input', () => {
    if (_catState === 'idle') {
      catShowBubble('在听呢…👂');
    }
    clearTimeout(_inputTimer);
    _inputTimer = setTimeout(() => {
      if (_catState !== 'thinking') catHideBubble();
    }, 1500);
  });
}

// 初始状态
catSetState('idle');

// ════════════════════════════════════
//  🤖 独立 AI 对话页面 — 完整系统
// ════════════════════════════════════

let _aiTyping = false;
let _aiCatMoodTimer = null;
let _aiInputTimer = null;
let _aiMsgCount = 0;
let _aiCatState = 'idle'; // idle / listening / thinking / happy / wave

// ── AI 对话页面 — 打开/退出 ──
function openAiChat() {
  // 隐藏所有screen，激活aiChat
  document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
  document.getElementById('aiChat').classList.add('active');
  // 清除底部导航active状态
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  // 隐藏底部导航
  document.getElementById('navBar').style.display = 'none';
  // 更新欢迎语
  updateAiWelcome();
  // 滚动到顶部 — 同时处理window和app-shell容器
  window.scrollTo(0, 0);
  var shell = document.querySelector('.app-shell');
  if (shell) shell.scrollTop = 0;
  var homeScroll = document.querySelector('.home-scroll');
  if (homeScroll) homeScroll.scrollTop = 0;
  // aiChat 自身也滚到顶部
  document.getElementById('aiChat').scrollTop = 0;
  // 猫咪打招呼
  setTimeout(function() {
    setAiCatState('wave');
    showAiCatBubble('嗨！有什么可以帮你的？😸');
    spawnAiCatParticles(['✨','🌸','💕']);
    setAiCatMood('😸 准备就绪！');
    setTimeout(function() {
      hideAiCatBubble();
      setAiCatState('idle');
      setAiCatMood('😊 等待指令~');
    }, 2500);
  }, 300);
}

function exitAiChat() {
  showScreen('home');
}

// ── 欢迎语根据时间变化 ──
function updateAiWelcome() {
  var h = new Date().getHours();
  var greet = h < 6 ? '夜深了' : h < 12 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
  var el = document.getElementById('aiWelcomeTime');
  if (el) el.textContent = greet;
}

// ── 猫咪状态控制 ──
function setAiCatState(state) {
  var wrap = document.getElementById('aiCatWrap');
  if (!wrap) return;
  ['idle','listening','thinking','happy','wave'].forEach(function(s) { wrap.classList.remove(s); });
  wrap.classList.add(state);
  _aiCatState = state;

  // 自动回到 idle
  if (state === 'happy' || state === 'wave') {
    setTimeout(function() { setAiCatState('idle'); }, 1500);
  }
}

function showAiCatBubble(text) {
  var b = document.getElementById('aiCatBubble');
  if (!b) return;
  b.textContent = text;
  b.classList.add('show');
}

function hideAiCatBubble() {
  var b = document.getElementById('aiCatBubble');
  if (!b) return;
  b.classList.remove('show');
}

function setAiCatMood(text) {
  var m = document.getElementById('aiCatMood');
  if (m) m.textContent = text;
}

function spawnAiCatParticles(emojis) {
  var container = document.getElementById('aiCatParticles');
  if (!container) return;
  emojis.forEach(function(em, i) {
    var el = document.createElement('div');
    el.className = 'ai-cat-particle';
    el.textContent = em;
    el.style.cssText = 'left:' + (30 + Math.random() * 40) + '%;top:' + (20 + Math.random() * 30) + '%;animation-delay:' + (i * 0.12) + 's;';
    container.appendChild(el);
    el.addEventListener('animationend', function() { el.remove(); });
  });
}

// ── 戳猫咪互动 ──
function pokeAiCat() {
  var reactions = [
    { state:'happy', bubble:'喵喵！(=^･ω･^=)', particles:['✨','💕','🌸'], mood:'😻 被摸了！' },
    { state:'happy', bubble:'嘿嘿，别闹～', particles:['💫','⭐','🌟'], mood:'😸 心情好好' },
    { state:'wave', bubble:'你好你好！', particles:['👋','💖','✨'], mood:'😽 开心～' },
    { state:'happy', bubble:'喵？需要帮忙吗～', particles:['💡','📝','🔥'], mood:'🐱 待命中' },
    { state:'happy', bubble:'今天也要加油哦！', particles:['⚡','🌈','🎀'], mood:'😼 充满能量！' },
  ];
  var r = reactions[Math.floor(Math.random() * reactions.length)];
  setAiCatState(r.state);
  showAiCatBubble(r.bubble);
  spawnAiCatParticles(r.particles);
  setAiCatMood(r.mood);
  setTimeout(function() { hideAiCatBubble(); }, 2200);
  setTimeout(function() { setAiCatMood('😊 等待指令~'); }, 3500);
}

// ── 对话过程中猫咪最小化/恢复 ──
function minimizeAiCat() {
  var comp = document.getElementById('aiCatCompanion');
  if (comp) comp.classList.add('minimized');
}

function restoreAiCat() {
  var comp = document.getElementById('aiCatCompanion');
  if (comp) comp.classList.remove('minimized');
}

// ── 输入监听 — 猫咪竖耳倾听 ──
function onAiInputChange() {
  var inp = document.getElementById('aiInput');
  if (!inp) return;
  var val = inp.value.trim();
  if (val.length > 0 && _aiCatState === 'idle') {
    setAiCatState('listening');
    showAiCatBubble('在听呢…👂');
    setAiCatMood('👂 认真听着');
  }
  clearTimeout(_aiInputTimer);
  _aiInputTimer = setTimeout(function() {
    if (_aiCatState === 'listening') {
      hideAiCatBubble();
      setAiCatState('idle');
      setAiCatMood('😊 等待指令~');
    }
  }, 2000);
}

// ── 发送消息 ──
function aiSendMsg() {
  var inp = document.getElementById('aiInput');
  var text = inp.value.trim();
  if (!text || _aiTyping) return;
  inp.value = '';
  inp.style.height = 'auto';
  aiAppendMsg(text, 'user');
  // 隐藏快捷任务和欢迎语
  var qt = document.getElementById('aiQuickTasks');
  if (qt) qt.style.display = 'none';
  var wc = document.querySelector('.ai-chat-welcome');
  if (wc && _aiMsgCount === 0) { wc.style.opacity = '.4'; wc.style.transform = 'scale(.95)'; }
  _aiMsgCount++;
  // 猫咪开始思考
  setTimeout(function() { aiCatReply(text); }, 500);
}

function aiSendQuick(text) {
  var qt = document.getElementById('aiQuickTasks');
  if (qt) qt.style.display = 'none';
  aiAppendMsg(text, 'user');
  var wc = document.querySelector('.ai-chat-welcome');
  if (wc) { wc.style.opacity = '.4'; wc.style.transform = 'scale(.95)'; }
  _aiMsgCount++;
  setTimeout(function() { aiCatReply(text); }, 500);
}

// ── 添加消息 ──
function aiAppendMsg(text, sender) {
  var msgs = document.getElementById('aiChatMsgs');
  var div = document.createElement('div');
  div.className = 'ai-msg ' + sender;
  var now = new Date();
  var t = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
  if (sender === 'cat') {
    div.innerHTML = '<div class="ai-msg-avatar">' + getCAT_SVG_MINI() + '</div>' +
      '<div class="ai-msg-content"><div class="ai-msg-bubble">' + text.replace(/\n/g, '<br>') + '</div>' +
      '<div class="ai-msg-time">' + t + '</div></div>';
  } else {
    div.innerHTML = '<div class="ai-msg-content"><div class="ai-msg-bubble">' + text + '</div>' +
      '<div class="ai-msg-time">' + t + '</div></div>';
  }
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;

  // 消息多了就最小化猫咪
  if (_aiMsgCount > 2) minimizeAiCat();
}

// ── 显示/隐藏正在输入 ──
function showAiTyping() {
  _aiTyping = true;
  var msgs = document.getElementById('aiChatMsgs');
  var div = document.createElement('div');
  div.className = 'ai-typing';
  div.id = 'aiTypingEl';
  div.innerHTML = '<div class="ai-msg-avatar">' + getCAT_SVG_MINI() + '</div>' +
    '<div class="ai-typing-dots"><div class="ai-typing-dot"></div><div class="ai-typing-dot"></div><div class="ai-typing-dot"></div></div>';
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;

  // 猫咪进入思考状态
  setAiCatState('thinking');
  showAiCatBubble('思考中…🧠');
  setAiCatMood('🤔 正在想办法');
  document.getElementById('aiChatStatus').textContent = '● 正在输入…';
}

function hideAiTyping() {
  _aiTyping = false;
  var el = document.getElementById('aiTypingEl');
  if (el) el.remove();
  // 猫咪开心
  setAiCatState('happy');
  showAiCatBubble('想到了！✨');
  spawnAiCatParticles(['✨','💡','⭐','🌟']);
  setAiCatMood('😸 回复完毕！');
  document.getElementById('aiChatStatus').textContent = '● 在线 · 随时待命';
  setTimeout(function() { hideAiCatBubble(); }, 1200);
  setTimeout(function() { setAiCatMood('😊 等待指令~'); }, 3000);
}

// ── AI 回复逻辑 ──
var AI_REPLIES = {
  '日程': {
    text: '好的！我来帮你安排日程 📅\n\n请告诉我：\n• 日程标题是什么？\n• 时间和地点？\n• 需要通知谁？\n\n你可以直接说「明天下午3点在会议室A开产品会议」，我会自动识别！',
    qr: ['明天上午10点开会', '本周五下午团建', '查看今日日程', '打开日程页'],
    catMood: '📅 排期模式'
  },
  '今日日程': {
    text: (function() {
      var today = new Date().toISOString().split('T')[0];
      var s = JSON.parse(localStorage.getItem('smartcat_schedules') || '[]').filter(function(x){return x.date===today;}).sort(function(a,b){return a.time.localeCompare(b.time);});
      if (s.length === 0) return '今天暂时没有日程安排哦 📭\n\n需要我帮你添加一个吗？';
      var list = s.map(function(x){return '• ' + x.time + ' ' + x.title + '（' + (x.location||'未指定') + '）';}).join('\n');
      return '今天共有 ' + s.length + ' 个日程 📅\n\n' + list + '\n\n需要添加新日程或修改吗？';
    })(),
    qr: ['添加新日程', '打开日程页', '设置提醒'],
    catMood: '📅 查看日程'
  },
  '打开日程': {
    text: '好的，为你打开日程页面 📅',
    qr: [],
    catMood: '📅 跳转中',
    action: function() { setTimeout(function() { showScreen('schedule'); renderTimeline(); }, 800); }
  },
  '邮件': {
    text: '收到！帮你起草邮件 ✉️\n\n请告诉我：\n1️⃣ 收件人是谁？\n2️⃣ 邮件主题？\n3️⃣ 核心内容要点？\n\n我会帮你写一封专业又友好的邮件！',
    qr: ['催进度邮件', '会议邀请', '项目汇报'],
    catMood: '✉️ 写邮件中'
  },
  '会议': {
    text: '好的，帮你整理会议纪要 📋\n\n你可以：\n• 直接粘贴会议内容\n• 上传文件（点左下角📎）\n• 口述关键要点\n\n我会自动提取：\n✅ 决策事项\n👤 责任人\n📅 截止时间',
    qr: ['粘贴会议记录', '上传文件', '查看示例'],
    catMood: '📋 整理模式'
  },
  '项目': {
    text: '这是你的项目概览 📊\n\n📱 App 3.0 重设计 — 68% 进行中\n📈 数据平台 v2 — 35% ⚠️ 有风险\n🎯 用户运营系统 — 90% 待上线\n\n需要我深入分析哪个项目吗？',
    qr: ['App 3.0 详情', '风险分析', '本周任务'],
    catMood: '📊 分析模式'
  },
  '番茄': {
    text: '专注模式准备就绪 🍅\n\n25分钟全力冲刺，然后休息5分钟。\n保持专注，我会为你计时！\n\n想直接开始吗？',
    qr: ['开始25分钟', '开始15分钟', '先不了'],
    catMood: '🍅 专注陪伴'
  },
  '催进度': {
    text: '这是催进度邮件模板：\n\n---\n📧 主题：关于 [项目] 进度跟进\n\n您好，\n\n希望一切顺利！想跟进一下 [项目] 的最新进展。根据计划，[里程碑] 预计在 [日期] 完成，请问目前进度如何？\n\n如需支持请随时告知。谢谢！\n\n[你的名字]\n---\n\n需要我修改吗？',
    qr: ['直接使用', '修改语气', '换个模板'],
    catMood: '✏️ 编辑模式'
  },
  '添加新日程': {
    text: '好的！打开智能添加日程面板 📅',
    qr: [],
    catMood: '📅 添加日程',
    action: function() { setTimeout(function() { showScreen('schedule'); setTimeout(openSmartAddEvent, 300); }, 500); }
  },
  '仍然添加': {
    text: (function() {
      return '好的，为你添加日程！';
    })(),
    qr: ['查看今日日程', '继续聊'],
    catMood: '✅ 已添加',
    action: function() {
      if (_pendingEvent) {
        var schedules = getSchedules();
        schedules.push(_pendingEvent);
        saveSchedules(schedules);
        renderTimeline();
        setupReminder(_pendingEvent);
        setTimeout(function() {
          aiAppendMsg('✅ 日程已成功添加！\n\n📝 ' + _pendingEvent.title + '\n⏰ ' + _pendingEvent.time + '\n\n我会提前10分钟提醒你 ⏰', 'cat');
          showXP('+15 XP 📅');
          launchConfetti();
          _pendingEvent = null;
        }, 800);
      }
    }
  },
  '你好': {
    text: '你好呀！😸\n\n我是 SmartCat，你的 AI 办公助手！\n\n我可以帮你：\n📅 安排日程\n📋 整理会议纪要\n📧 起草邮件\n📊 分析项目\n🍅 番茄专注\n\n有什么需要帮忙的？',
    qr: ['安排日程', '写邮件', '项目进度'],
    catMood: '👋 打招呼'
  }
};

function aiCatReply(userText) {
  showAiTyping();

  // 检测是否是"预定/订/安排会议"这类意图 — 包含时间信息且有"订/预定/安排/帮我"等动作词
  var isBookMeeting = /(?:订|预定|预约|安排|帮我|建|加|创建)/.test(userText) && /(?:会议|日程|meeting)/.test(userText);
  // 检测是否包含具体时间信息的日程添加
  var hasTimeInfo = /\d{1,2}[:\uFF1A点时]/.test(userText) || /今晚|今天|明天|后天|下周|上午|下午|晚上|中午|早上/.test(userText);
  var isScheduleAdd = (hasTimeInfo && (/会议|开会|讨论|评审|日程|安排/.test(userText) || /明天|后天|下周|今天|今晚/.test(userText))) || (isBookMeeting && hasTimeInfo);

  var key = Object.keys(AI_REPLIES).find(function(k) { return userText.includes(k); }) || '';
  var resp = AI_REPLIES[key] || {
    text: '喵~ 明白了！让我帮你处理 😸\n\n我正在分析你的需求…完成后会给你详细方案。\n\n还有什么需要补充的吗？',
    qr: ['安排日程', '写邮件', '整理会议', '查看项目'],
    catMood: '🐱 在帮忙'
  };

  // 如果是自然语言添加日程（优先级高于"会议纪要"匹配）
  if (isScheduleAdd && key !== '今日日程' && key !== '打开日程') {
    resp = {
      text: '收到！我来帮你添加日程 📅\n\n正在解析你的内容…',
      qr: ['确认添加', '修改信息', '取消'],
      catMood: '📅 智能排期中'
    };

    var delay2 = 1200;
    setTimeout(function() {
      hideAiTyping();
      aiAppendMsg(resp.text, 'cat');
      // 解析并自动添加
      setTimeout(function() {
        parseAndAddFromChat(userText);
      }, 600);
      if (resp.qr) setTimeout(function() { aiAppendQR(resp.qr); }, 800);
      showXP('+5 XP 💬');
    }, delay2);
    return;
  }

  var delay = Math.min(800 + userText.length * 15, 2500);
  setTimeout(function() {
    hideAiTyping();
    aiAppendMsg(resp.text, 'cat');
    if (resp.catMood) {
      setTimeout(function() { setAiCatMood(resp.catMood); }, 500);
    }
    if (resp.qr && resp.qr.length > 0) {
      setTimeout(function() { aiAppendQR(resp.qr); }, 400);
    }
    if (resp.action) resp.action();
    showXP('+5 XP 💬');
  }, delay);
}

// 从AI对话中解析并添加日程
function parseAndAddFromChat(text) {
  // 复用智能解析逻辑
  var timeMatch = text.match(/(\d{1,2})[:\uFF1A](\d{2})/);
  var parsedTime = timeMatch ? (timeMatch[1].padStart(2,'0') + ':' + timeMatch[2]) : '';
  if (!parsedTime) {
    // "今晚八点" / "晚上8点" / "下午3点"
    var cnNumMap = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12};
    if (/(?:今晚|晚上|晚间)\s*(\d{1,2})/.test(text)) {
      var mE = text.match(/(?:今晚|晚上|晚间)\s*(\d{1,2})/);
      var hE = parseInt(mE[1]);
      parsedTime = (hE < 12 ? hE + 12 : hE) + ':00';
    } else if (/(?:今晚|晚上|晚间)\s*([一二三四五六七八九十]+)/.test(text)) {
      var mCN = text.match(/(?:今晚|晚上|晚间)\s*([一二三四五六七八九十]+)/);
      var hCN = cnNumMap[mCN[1]] || 8;
      parsedTime = (hCN < 12 ? hCN + 12 : hCN) + ':00';
    } else if (/下午\s*(\d{1,2})/.test(text)) {
      var m = text.match(/下午\s*(\d{1,2})/);
      var h = parseInt(m[1]);
      parsedTime = (h < 12 ? h + 12 : h) + ':00';
    } else if (/上午\s*(\d{1,2})/.test(text)) {
      var m2 = text.match(/上午\s*(\d{1,2})/);
      parsedTime = m2[1].padStart(2,'0') + ':00';
    } else if (/(\d{1,2})\s*点/.test(text)) {
      var m3 = text.match(/(\d{1,2})\s*点/);
      var hP = parseInt(m3[1]);
      // 如果文中有"晚"相关词且小时<12则+12
      if (/晚|今晚/.test(text) && hP < 12) hP += 12;
      parsedTime = String(hP).padStart(2,'0') + ':00';
    } else if (/([一二三四五六七八九十]+)\s*点/.test(text)) {
      var mCN2 = text.match(/([一二三四五六七八九十]+)\s*点/);
      var hCN2 = cnNumMap[mCN2[1]] || 10;
      if (/晚|今晚|下午/.test(text) && hCN2 < 12) hCN2 += 12;
      parsedTime = String(hCN2).padStart(2,'0') + ':00';
    }
  }

  var dateStr = new Date().toISOString().split('T')[0];
  if (/明天/.test(text)) { var t = new Date(); t.setDate(t.getDate()+1); dateStr = t.toISOString().split('T')[0]; }
  else if (/后天/.test(text)) { var t2 = new Date(); t2.setDate(t2.getDate()+2); dateStr = t2.toISOString().split('T')[0]; }
  // "今晚"/"今天" 使用今天日期（已是默认值）

  var location = '';
  var locWords = ['会议室','腾讯会议','线上','大会议室','茶水间','办公室'];
  for (var i = 0; i < locWords.length; i++) { if (text.includes(locWords[i])) { location = locWords[i]; break; } }
  var locMatch = text.match(/(?:在|@)\s*([^\s,，。]+)/);
  if (locMatch && !location) location = locMatch[1];

  // 提取标题 — 去除动作词、时间词、地点词后的核心内容
  var title = text
    .replace(/帮我|帮忙|请|麻烦/g, '')
    .replace(/订|预定|预约|安排|创建|添加|建/g, '')
    .replace(/一个|个/g, '')
    .replace(/明天|后天|今天|今晚|下周[一二三四五六日天]/g, '')
    .replace(/上午|下午|晚上|中午|早上|晚间/g, '')
    .replace(/\d{1,2}[:\uFF1A]\d{2}/g, '')
    .replace(/[一二三四五六七八九十]+\s*点/g, '')
    .replace(/\d{1,2}\s*[点时]/g, '')
    .replace(/在\s*\S+/g, '')
    .replace(/的(?:会议|日程)?$/g, '')
    .replace(/[，,。\s]+/g, ' ')
    .trim();
  if (!title || title.length < 2) title = text.substring(0, 20);
  // 如果标题末尾没有"会议"但用户说了会议，加上
  if (/会议/.test(text) && !/会议/.test(title)) title = title + '会议';

  // 直接添加（从AI对话来源）
  var colors = ['#FF6B35','#7B5EA7','#06D6A0','#FF6B9D','#4ECDC4'];
  var ev = {
    id: 'ev_' + Date.now(),
    title: title,
    date: dateStr,
    time: parsedTime || '10:00',
    duration: 60,
    location: location,
    attendees: '',
    source: 'ai',
    color: colors[Math.floor(Math.random() * colors.length)],
    tags: ['AI添加']
  };

  // 检查冲突
  var conflicts = checkConflicts(ev.date, ev.time, ev.duration);
  if (conflicts.length > 0) {
    aiAppendMsg('⚠️ 发现时间冲突！以下日程与你要添加的时间重叠：\n\n' +
      conflicts.map(function(c) { return '• ' + c.time + ' ' + c.title; }).join('\n') +
      '\n\n是否仍要添加？', 'cat');
    aiAppendQR(['仍然添加', '换个时间', '取消']);
    // 暂存
    _pendingEvent = ev;
    return;
  }

  var schedules = getSchedules();
  schedules.push(ev);
  saveSchedules(schedules);
  renderTimeline();
  setupReminder(ev);

  aiAppendMsg('✅ 已添加日程！\n\n📝 ' + ev.title + '\n📅 ' + ev.date + '\n⏰ ' + ev.time + '\n📍 ' + (ev.location || '未指定') +
    '\n\n来源：🤖 AI添加\n我会提前10分钟提醒你哦 ⏰', 'cat');
  showXP('+15 XP 📅');
  launchConfetti();
}

// ── 快捷回复按钮 ──
function aiAppendQR(items) {
  var msgs = document.getElementById('aiChatMsgs');
  var div = document.createElement('div');
  div.className = 'ai-quick-replies';
  div.innerHTML = items.map(function(t) {
    return '<button class="ai-qr-btn" onclick="aiSendQuick(\'' + t + '\');this.parentNode.style.display=\'none\'">' + t + '</button>';
  }).join('');
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

// ── 清空对话 ──
function clearAiChat() {
  var msgs = document.getElementById('aiChatMsgs');
  msgs.innerHTML = '';
  _aiMsgCount = 0;
  restoreAiCat();

  // 重新添加欢迎区和快捷任务
  var welcome = document.createElement('div');
  welcome.className = 'ai-chat-welcome';
  welcome.innerHTML = '<div class="ai-welcome-time" id="aiWelcomeTime">下午好</div>' +
    '<div class="ai-welcome-text">我是 SmartCat，你的 AI 助手 🐱</div>' +
    '<div class="ai-welcome-hint">有什么我可以帮你的吗？</div>';
  msgs.appendChild(welcome);

  var tasks = document.createElement('div');
  tasks.className = 'ai-quick-tasks';
  tasks.id = 'aiQuickTasks';
  tasks.innerHTML = '<div class="ai-qtask" onclick="aiSendQuick(\'帮我安排今天的日程\')"><div class="ai-qtask-icon">📅</div><div class="ai-qtask-text">安排日程</div></div>' +
    '<div class="ai-qtask" onclick="aiSendQuick(\'帮我写一封邮件\')"><div class="ai-qtask-icon">📧</div><div class="ai-qtask-text">起草邮件</div></div>' +
    '<div class="ai-qtask" onclick="aiSendQuick(\'分析会议纪要\')"><div class="ai-qtask-icon">📋</div><div class="ai-qtask-text">会议整理</div></div>' +
    '<div class="ai-qtask" onclick="aiSendQuick(\'查看我的项目进度\')"><div class="ai-qtask-icon">📊</div><div class="ai-qtask-text">项目进度</div></div>';
  msgs.appendChild(tasks);

  updateAiWelcome();
  setAiCatState('happy');
  showAiCatBubble('清理完毕！重新开始吧 🧹✨');
  spawnAiCatParticles(['🧹','✨','🌟']);
  setAiCatMood('😸 焕然一新！');
  setTimeout(function() { hideAiCatBubble(); setAiCatMood('😊 等待指令~'); }, 2500);
}

// ── 文件上传 ──
function handleAiFile(input) {
  if (!input.files || !input.files[0]) return;
  var f = input.files[0];
  aiAppendMsg('📎 已上传：' + f.name, 'user');
  _aiMsgCount++;
  showAiTyping();
  setAiCatMood('📄 分析文件中');
  setTimeout(function() {
    hideAiTyping();
    aiAppendMsg('收到文件「' + f.name + '」！🔍\n\n正在分析内容…已提取关键信息：\n\n✅ 3个决策事项\n👤 4位责任人\n📅 2个截止时间\n\n需要我生成任务追踪表吗？', 'cat');
    aiAppendQR(['生成追踪表', '查看详细分析', '同步到项目']);
    showXP('+20 XP 📄');
    setAiCatMood('📋 分析完成！');
  }, 2000);
  input.value = '';
}

// ── 猫咪定期随机微动画（AI对话页专用） ──
setInterval(function() {
  // 只在aiChat激活且猫咪空闲时
  var aiChat = document.getElementById('aiChat');
  if (!aiChat || !aiChat.classList.contains('active')) return;
  if (_aiCatState !== 'idle' || _aiTyping) return;

  var idleActions = [
    function() { showAiCatBubble('💤'); setTimeout(hideAiCatBubble, 1500); setAiCatMood('😴 打个小盹'); setTimeout(function(){setAiCatMood('😊 等待指令~')}, 3000); },
    function() { spawnAiCatParticles(['✨']); },
    function() { showAiCatBubble('有什么需要帮忙的吗？'); setTimeout(hideAiCatBubble, 2000); },
    function() { setAiCatMood('🐱 盯着你看…'); setTimeout(function(){setAiCatMood('😊 等待指令~')}, 2500); },
    function() { spawnAiCatParticles(['💫','⭐']); setAiCatMood('✨ 闪闪的'); setTimeout(function(){setAiCatMood('😊 等待指令~')}, 2000); },
  ];
  if (Math.random() > 0.6) {
    var action = idleActions[Math.floor(Math.random() * idleActions.length)];
    action();
  }
}, 6000);

// ════════════════════════════════════════
//  🔔 Mock 日程提醒 — 模拟"还有10分钟"弹窗
// ════════════════════════════════════════

function mockScheduleReminder() {
  // 计算当前时间 + 10分钟作为"即将开始"的日程时间
  var now = new Date();
  var upcomingMin = now.getMinutes() + 10;
  var upcomingH = now.getHours();
  if (upcomingMin >= 60) {
    upcomingMin -= 60;
    upcomingH = (upcomingH + 1) % 24;
  }
  var upcomingTime = String(upcomingH).padStart(2, '0') + ':' + String(upcomingMin).padStart(2, '0');

  // mock 日程数据
  var mockEvent = {
    id: 'mock_reminder_' + Date.now(),
    title: 'Q2产品规划讨论',
    date: now.toISOString().split('T')[0],
    time: upcomingTime,
    duration: 120,
    location: '大会议室 A座3楼',
    attendees: '全体产品组 · @李明 @王芳 @张工',
    source: 'phone',
    color: '#A78BF0',
    tags: ['规划', '全员', '重要']
  };

  // 注入猫咪到提醒弹窗
  var rc = document.getElementById('reminderCatContainer');
  if (rc && typeof catSVG === 'function') {
    rc.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
  }

  // 填充提醒内容
  var reminderText = document.getElementById('reminderText');
  var reminderDetail = document.getElementById('reminderDetail');
  var reminderInfo = document.getElementById('reminderInfo');

  if (reminderText) {
    reminderText.textContent = '还有 10 分钟你的「' + mockEvent.title + '」开始啦！🐱';
  }
  if (reminderDetail) {
    reminderDetail.textContent = '⏰ ' + mockEvent.time + ' · 📍 ' + mockEvent.location;
  }
  if (reminderInfo) {
    // 计算结束时间
    var endMin = upcomingMin + mockEvent.duration;
    var endH = upcomingH;
    if (endMin >= 60) {
      endH += Math.floor(endMin / 60);
      endMin = endMin % 60;
      endH = endH % 24;
    }
    var endTime = String(endH).padStart(2, '0') + ':' + String(endMin).padStart(2, '0');

    reminderInfo.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:10px;">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<div style="width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#F8F0FF,#F0E8FF);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">📝</div>' +
          '<div><div style="font-size:11px;color:#B0B0C0;font-weight:800">日程</div><div style="font-size:15px;font-weight:900;color:#3A3A3A">' + mockEvent.title + '</div></div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<div style="width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#FFF0E0,#FFE8D0);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">⏰</div>' +
          '<div><div style="font-size:11px;color:#B0B0C0;font-weight:800">时间</div><div style="font-size:15px;font-weight:900;color:#3A3A3A">' + mockEvent.time + ' - ' + endTime + '（' + mockEvent.duration + '分钟）</div></div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<div style="width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#E0F0FF,#D0E8FF);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">📍</div>' +
          '<div><div style="font-size:11px;color:#B0B0C0;font-weight:800">地点</div><div style="font-size:15px;font-weight:900;color:#3A3A3A">' + mockEvent.location + '</div></div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<div style="width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#F0E0FF,#E8D0FF);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">👥</div>' +
          '<div><div style="font-size:11px;color:#B0B0C0;font-weight:800">参与人</div><div style="font-size:15px;font-weight:900;color:#3A3A3A">' + mockEvent.attendees + '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;margin-top:2px;flex-wrap:wrap">' +
          mockEvent.tags.map(function(t) {
            return '<span style="font-size:11px;font-weight:800;padding:4px 10px;border-radius:10px;background:linear-gradient(135deg,#F8F0FF,#F0E8FF);color:#A78BF0">' + t + '</span>';
          }).join('') +
        '</div>' +
      '</div>';
  }

  // 打开提醒弹窗
  openModal('reminderModal');

  // 猫咪振动效果 — 模拟闹钟振动
  var catEl = document.querySelector('#reminderCatContainer .cat-body-layer');
  if (catEl) {
    catEl.style.animation = 'reminderShake .5s ease-in-out 3';
  }

  // 语音播报
  speakReminder(mockEvent);
}

// 可靠触发：等 home 真正显示后再弹提醒
var _mockReminderFired = false;
function tryFireMockReminder() {
  if (_mockReminderFired) return;
  var home = document.getElementById('home');
  if (home && home.classList.contains('active')) {
    _mockReminderFired = true;
    console.log('[SmartCat] home已激活，1秒后弹出提醒...');
    setTimeout(function() {
      console.log('[SmartCat] 触发mockScheduleReminder');
      mockScheduleReminder();
    }, 1000);
  } else {
    setTimeout(tryFireMockReminder, 300);
  }
}

// 三重保险触发
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(tryFireMockReminder, 300);
  });
} else {
  setTimeout(tryFireMockReminder, 300);
}
// 终极保底：如果 5 秒后还没触发就强制弹出
setTimeout(function() {
  if (!_mockReminderFired) {
    console.log('[SmartCat] 终极保底：强制弹出提醒');
    _mockReminderFired = true;
    mockScheduleReminder();
  }
}, 5000);

// ════════════════════════════════════════
//  🔥 Mock 冲突日程添加流程
// ════════════════════════════════════════
var _mockConflictFired = false;

function mockConflictSchedule() {
  if (_mockConflictFired) return;
  _mockConflictFired = true;
  console.log('[SmartCat] 开始 mock 冲突日程添加流程');

  var now = new Date();
  var today = now.toISOString().split('T')[0];

  // 构造一个与 14:00「Q2产品规划讨论」冲突的新日程
  var conflictEvent = {
    id: 'mock_conflict_' + Date.now(),
    title: '客户需求对接会',
    date: today,
    time: '14:30',
    duration: 60,
    location: '线上 · 腾讯会议',
    attendees: '@张工 @刘总 @客户方',
    source: 'ai',
    color: '#FF6B9D',
    tags: ['客户', '需求', '紧急']
  };

  // 暂存到 _pendingEvent（模拟 submitEvent 的效果）
  _pendingEvent = conflictEvent;

  // 检测冲突 — 14:30 一定和 14:00 的2小时日程冲突
  var conflicts = checkConflicts(conflictEvent.date, conflictEvent.time, conflictEvent.duration);
  _pendingConflicts = conflicts;

  console.log('[SmartCat] 检测到冲突日程数量:', conflicts.length);

  if (conflicts.length > 0) {
    // 注入猫咪到冲突弹窗
    var cc = document.getElementById('conflictCatContainer');
    if (cc && typeof catSVG === 'function') {
      cc.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
    }
    // 弹出冲突告警
    openModal('conflictModal');
  } else {
    // 万一没冲突（不应发生），直接弹确认
    var cc2 = document.getElementById('confirmCatContainer');
    if (cc2 && typeof catSVG === 'function') {
      cc2.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
    }
    openModal('confirmAddModal');
  }
}

// ════════════════════════════════════════
//  📸 截图上传 OCR 识别日程
// ════════════════════════════════════════

var _screenshotFile = null;
var _ocrEvents = []; // OCR 识别出的事件列表

// 打开截图上传弹窗
function openScreenshotUpload() {
  _screenshotFile = null;
  var preview = document.getElementById('screenshotPreview');
  var placeholder = document.getElementById('screenshotPlaceholder');
  var btn = document.getElementById('ocrSubmitBtn');
  if (preview) preview.style.display = 'none';
  if (placeholder) placeholder.style.display = 'flex';
  if (btn) btn.disabled = true;
  openModal('screenshotModal');
}

// 预览截图
function previewScreenshot(input) {
  if (!input.files || !input.files[0]) return;
  _screenshotFile = input.files[0];

  var reader = new FileReader();
  reader.onload = function(e) {
    var img = document.getElementById('screenshotImg');
    var preview = document.getElementById('screenshotPreview');
    var placeholder = document.getElementById('screenshotPlaceholder');
    var btn = document.getElementById('ocrSubmitBtn');

    if (img) img.src = e.target.result;
    if (preview) preview.style.display = 'block';
    if (placeholder) placeholder.style.display = 'none';
    if (btn) btn.disabled = false;
  };
  reader.readAsDataURL(_screenshotFile);
  input.value = '';
}

// 提交截图进行 OCR 识别
function submitScreenshotOCR() {
  if (!_screenshotFile) return;

  var btn = document.getElementById('ocrSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = '🔄 识别中（首次可能较慢）...'; }

  var formData = new FormData();
  formData.append('image', _screenshotFile);

  fetch('/api/ocr-schedule', {
    method: 'POST',
    body: formData
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (btn) { btn.disabled = false; btn.textContent = '🔍 开始识别'; }

    if (data.success && data.events && data.events.length > 0) {
      _ocrEvents = data.events.map(function(ev, idx) {
        return Object.assign({}, ev, { selected: true, _idx: idx });
      });
      _ocrRawText = data.rawText || '';
      _ocrEngine = data.ocrEngine || 'OCR';
      closeModal('screenshotModal');
      showOCRResults();
    } else if (data.success && data.rawText) {
      // 识别到文字但没提取出日程
      _ocrRawText = data.rawText;
      _ocrEvents = [];
      closeModal('screenshotModal');
      showOCRResults();
    } else {
      alert('未能识别出日程信息，请尝试更清晰的截图');
    }
  })
  .catch(function(err) {
    if (btn) { btn.disabled = false; btn.textContent = '🔍 开始识别'; }
    console.error('[OCR] 请求失败:', err);
    alert('识别失败，请稍后重试');
  });
}

var _ocrRawText = '';
var _ocrEngine = '';

// 显示 OCR 识别结果
function showOCRResults() {
  var list = document.getElementById('ocrResultList');
  var sub = document.getElementById('ocrResultSub');
  var rawTextDiv = document.getElementById('ocrRawText');
  var rawContent = document.getElementById('ocrRawContent');
  
  if (_ocrEvents.length > 0) {
    if (sub) sub.textContent = '共识别出 ' + _ocrEvents.length + ' 个日程（' + (_ocrEngine || 'OCR') + '），点击可选择/取消';
  } else {
    if (sub) sub.textContent = '⚠️ 未能从文字中提取出日程，请查看原始识别文字后手动添加';
  }
  
  // 显示原始文字区域
  if (rawTextDiv && _ocrRawText) {
    rawTextDiv.style.display = 'block';
    if (rawContent) rawContent.textContent = _ocrRawText;
  }

  if (_ocrEvents.length > 0) {
    list.innerHTML = _ocrEvents.map(function(ev, idx) {
      var conf = Math.round((ev.confidence || 0.9) * 100);
      return '<div class="ocr-event-card' + (ev.selected ? ' selected' : '') + '" onclick="toggleOCREvent(' + idx + ')">' +
        '<div class="ocr-check">' + (ev.selected ? '✓' : '') + '</div>' +
        '<div class="ocr-event-info">' +
          '<div class="ocr-ev-title">' + ev.title + '</div>' +
          '<div class="ocr-ev-detail">📅 ' + ev.date + ' ⏰ ' + ev.time + ' · ' + (ev.duration || 60) + '分钟</div>' +
          '<div class="ocr-ev-detail">📍 ' + (ev.location || '未指定') + ' 👥 ' + (ev.attendees || '未指定') + '</div>' +
        '</div>' +
        '<div class="ocr-ev-confidence">' + conf + '%</div>' +
      '</div>';
    }).join('');
  } else {
    list.innerHTML = '<div style="text-align:center;padding:24px;color:var(--mid)">' +
      '<div style="font-size:40px;margin-bottom:10px">🔍</div>' +
      '<div style="font-weight:800">未提取到日程信息</div>' +
      '<div style="font-size:13px;color:var(--light);margin-top:4px">请查看下方原始识别文字，或手动添加日程</div>' +
      '</div>';
  }

  openModal('ocrResultModal');
}

// 切换原始文字显示
function toggleOCRRawText() {
  var content = document.getElementById('ocrRawContent');
  if (content) {
    content.style.display = content.style.display === 'none' ? 'block' : 'none';
  }
}

// 切换 OCR 事件选择
function toggleOCREvent(idx) {
  if (idx >= 0 && idx < _ocrEvents.length) {
    _ocrEvents[idx].selected = !_ocrEvents[idx].selected;
    showOCRResults(); // 重新渲染
  }
}

// 全部添加
function addAllOCREvents() {
  _ocrEvents.forEach(function(ev) { ev.selected = true; });
  addSelectedOCREvents();
}

// 添加选中的 OCR 事件
function addSelectedOCREvents() {
  var selected = _ocrEvents.filter(function(ev) { return ev.selected; });
  if (selected.length === 0) { alert('请至少选择一个日程'); return; }

  var schedules = getSchedules();
  var colors = ['#FF6B35','#7B5EA7','#06D6A0','#FF6B9D','#4ECDC4','#F5A623','#E85D5D'];
  var addedCount = 0;

  selected.forEach(function(ev) {
    var newEv = {
      id: 'ocr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      title: ev.title,
      date: ev.date,
      time: ev.time || '10:00',
      duration: ev.duration || 60,
      location: ev.location || '',
      attendees: ev.attendees || '',
      source: 'ocr',
      color: colors[Math.floor(Math.random() * colors.length)],
      tags: ['截图识别']
    };
    schedules.push(newEv);
    setupReminder(newEv);
    addedCount++;
  });

  saveSchedules(schedules);
  closeModal('ocrResultModal');
  renderTimeline();
  renderHomeSchedule();

  // 动效反馈
  showXP('+' + (addedCount * 10) + ' XP 📸');
  launchConfetti();

  // 成功提示
  setTimeout(function() {
    alert('✅ 成功添加 ' + addedCount + ' 个日程！');
  }, 400);
}

// ════════════════════════════════════════
//  📱 手机日历 CalDAV 授权同步
// ════════════════════════════════════════

var _syncPhoneEvents = [];
var _syncWecomEvents = [];
var _syncSource = '';
var _caldavProvider = 'icloud'; // 默认选中 iCloud

// ── 手机日历入口：检查是否已授权 ──
function handlePhoneCalendarSync() {
  // 先检查 CalDAV 连接状态
  fetch('/api/caldav/status')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data.connected) {
        // 已连接，直接同步
        syncPhoneCalendar();
      } else {
        // 未连接，弹出授权窗口
        openCalDAVAuth();
      }
    })
    .catch(function() {
      openCalDAVAuth();
    });
}

// ── CalDAV 授权弹窗 ──
function openCalDAVAuth() {
  // 检查当前连接状态
  fetch('/api/caldav/status')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      var statusDiv = document.getElementById('caldavStatus');
      var providersDiv = document.getElementById('caldavProviders');
      var formDiv = document.getElementById('caldavForm');
      var connectBtn = document.getElementById('caldavConnectBtn');
      
      if (data.connected) {
        // 显示已连接状态
        statusDiv.style.display = 'block';
        document.getElementById('caldavConnName').textContent = '已连接 ' + (data.providerName || data.provider);
        document.getElementById('caldavConnDetail').textContent = data.username + ' · 连接于 ' + new Date(data.connectedAt).toLocaleString('zh-CN');
        providersDiv.style.display = 'none';
        formDiv.style.display = 'none';
        connectBtn.style.display = 'none';
      } else {
        statusDiv.style.display = 'none';
        providersDiv.style.display = 'grid';
        formDiv.style.display = 'block';
        connectBtn.style.display = 'block';
        selectProvider(document.querySelector('[data-provider="icloud"]'), 'icloud');
      }
      
      hideCalDAVError();
      openModal('caldavAuthModal');
    })
    .catch(function() {
      openModal('caldavAuthModal');
    });
}

// ── 选择服务商 ──
function selectProvider(el, provider) {
  _caldavProvider = provider;
  // 更新选中样式
  document.querySelectorAll('.caldav-provider-card').forEach(function(c) { c.classList.remove('selected'); });
  if (el) el.classList.add('selected');
  
  // 更新提示和表单
  var hint = document.getElementById('caldavHint');
  var serverGroup = document.getElementById('caldavServerGroup');
  
  if (provider === 'icloud') {
    hint.innerHTML = '💡 请使用 Apple ID 邮箱和 <a href="https://appleid.apple.com/account/manage" target="_blank" style="color:var(--orange);font-weight:900">App 专用密码</a>（非 Apple ID 密码）';
    serverGroup.style.display = 'none';
  } else if (provider === 'google') {
    hint.innerHTML = '💡 请使用 Gmail 邮箱和 <a href="https://myaccount.google.com/apppasswords" target="_blank" style="color:var(--orange);font-weight:900">App 专用密码</a>';
    serverGroup.style.display = 'none';
  } else {
    hint.innerHTML = '💡 请输入完整的 CalDAV 服务器地址和登录凭据';
    serverGroup.style.display = 'block';
  }
}

// ── 连接 CalDAV ──
function connectCalDAV() {
  var username = (document.getElementById('caldavUsername').value || '').trim();
  var password = (document.getElementById('caldavPassword').value || '').trim();
  var serverUrl = (document.getElementById('caldavServer').value || '').trim();
  
  if (!username || !password) {
    showCalDAVError('请输入账号和密码');
    return;
  }
  if (_caldavProvider === 'custom' && !serverUrl) {
    showCalDAVError('请输入 CalDAV 服务器地址');
    return;
  }
  
  var btn = document.getElementById('caldavConnectBtn');
  btn.disabled = true;
  btn.textContent = '🔄 连接中...';
  hideCalDAVError();
  
  fetch('/api/caldav/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: _caldavProvider,
      username: username,
      password: password,
      serverUrl: serverUrl || undefined
    })
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    btn.disabled = false;
    btn.textContent = '🔗 授权连接';
    
    if (data.success) {
      closeModal('caldavAuthModal');
      // 更新手机日历状态
      var dot = document.getElementById('phoneSyncDot');
      var status = document.getElementById('phoneSyncStatus');
      if (dot) dot.classList.add('synced');
      if (status) status.textContent = '已连接';
      
      // 连接成功后自动同步
      showXP('+30 XP 📱');
      setTimeout(function() { syncPhoneCalendar(); }, 500);
    } else {
      showCalDAVError(data.error || '连接失败');
    }
  })
  .catch(function(err) {
    btn.disabled = false;
    btn.textContent = '🔗 授权连接';
    showCalDAVError('连接失败: ' + err.message);
  });
}

// ── 断开 CalDAV ──
function disconnectCalDAV() {
  if (!confirm('确定要断开日历连接吗？')) return;
  
  fetch('/api/caldav/disconnect', { method: 'POST' })
    .then(function() {
      var dot = document.getElementById('phoneSyncDot');
      var status = document.getElementById('phoneSyncStatus');
      if (dot) dot.classList.remove('synced');
      if (status) status.textContent = '点击授权';
      closeModal('caldavAuthModal');
    });
}

function showCalDAVError(msg) {
  var el = document.getElementById('caldavError');
  if (el) { el.textContent = '❌ ' + msg; el.style.display = 'block'; }
}
function hideCalDAVError() {
  var el = document.getElementById('caldavError');
  if (el) el.style.display = 'none';
}

// ── 真实同步手机日历（CalDAV） ──
function syncPhoneCalendar() {
  _syncSource = 'phone';
  openSyncModal('📱 手机日历同步', '正在通过 CalDAV 连接日历...');

  animateSyncProgress(function() {
    fetch('/api/phone-calendar')
      .then(function(res) { return res.json(); })
      .then(function(data) {
        if (data.needAuth || data.needReauth) {
          // 需要授权
          closeModal('syncDetailModal');
          setTimeout(function() { openCalDAVAuth(); }, 300);
          return;
        }
        if (data.success && data.events) {
          _syncPhoneEvents = data.events;
          showSyncResults(data.events, 'phone', data.syncTime);
          var dot = document.getElementById('phoneSyncDot');
          var status = document.getElementById('phoneSyncStatus');
          if (dot) dot.classList.add('synced');
          if (status) status.textContent = (data.provider || '手机') + ' 已同步';
        } else {
          setSyncError(data.message || '无法连接日历');
        }
      })
      .catch(function(err) {
        console.error('[Phone Sync] 错误:', err);
        setSyncError('同步失败，请稍后重试');
      });
  });
}

// ════════════════════════════════════════
//  💬 企业微信日历 — 点击授权同步
// ════════════════════════════════════════

var _wecomMethod = 'corpid'; // 默认企业ID授权

// ── 企业微信入口：检查是否已授权 ──
function handleWecomCalendarSync() {
  fetch('/api/wecom/status')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data.connected) {
        // 已连接，直接同步
        syncWecomCalendar();
      } else {
        // 未连接，弹出授权窗口
        openWecomAuth();
      }
    })
    .catch(function() {
      openWecomAuth();
    });
}

// ── 企业微信授权弹窗 ──
function openWecomAuth() {
  fetch('/api/wecom/status')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      var statusDiv = document.getElementById('wecomAuthStatus');
      var providersDiv = document.getElementById('wecomProviders');
      var formDiv = document.getElementById('wecomForm');
      var connectBtn = document.getElementById('wecomConnectBtn');
      
      if (data.connected) {
        statusDiv.style.display = 'block';
        document.getElementById('wecomConnName').textContent = '已连接企业微信';
        document.getElementById('wecomConnDetail').textContent = 
          (data.corpId || '企业微信') + ' · 连接于 ' + new Date(data.connectedAt).toLocaleString('zh-CN');
        providersDiv.style.display = 'none';
        formDiv.style.display = 'none';
        connectBtn.style.display = 'none';
      } else {
        statusDiv.style.display = 'none';
        providersDiv.style.display = 'grid';
        formDiv.style.display = 'block';
        connectBtn.style.display = 'block';
        selectWecomMethod(document.querySelector('[data-wecom="corpid"]'), 'corpid');
      }
      
      hideWecomError();
      openModal('wecomAuthModal');
    })
    .catch(function() {
      openModal('wecomAuthModal');
    });
}

// ── 选择连接方式 ──
function selectWecomMethod(el, method) {
  _wecomMethod = method;
  document.querySelectorAll('#wecomProviders .caldav-provider-card').forEach(function(c) { c.classList.remove('selected'); });
  if (el) el.classList.add('selected');
  
  var hint = document.getElementById('wecomHint');
  var corpIdGroup = document.getElementById('wecomCorpIdGroup');
  var secretGroup = document.getElementById('wecomSecretGroup');
  var webhookGroup = document.getElementById('wecomWebhookGroup');
  
  if (method === 'corpid') {
    hint.innerHTML = '💡 请在 <a href="https://work.weixin.qq.com/wework_admin/frame#apps" target="_blank" style="color:var(--orange);font-weight:900">企业微信管理后台</a> 获取 CorpID 和日历应用 Secret';
    corpIdGroup.style.display = 'block';
    secretGroup.style.display = 'block';
    webhookGroup.style.display = 'none';
  } else {
    hint.innerHTML = '💡 在企业微信群中添加机器人，复制 Webhook URL 粘贴到下方';
    corpIdGroup.style.display = 'none';
    secretGroup.style.display = 'none';
    webhookGroup.style.display = 'block';
  }
}

// ── 连接企业微信 ──
function connectWecom() {
  var btn = document.getElementById('wecomConnectBtn');
  var payload = { method: _wecomMethod };
  
  if (_wecomMethod === 'corpid') {
    var corpId = (document.getElementById('wecomCorpId').value || '').trim();
    var secret = (document.getElementById('wecomSecret').value || '').trim();
    if (!corpId || !secret) {
      showWecomError('请输入企业 ID 和应用 Secret');
      return;
    }
    payload.corpId = corpId;
    payload.secret = secret;
  } else {
    var webhookUrl = (document.getElementById('wecomWebhookUrl').value || '').trim();
    if (!webhookUrl) {
      showWecomError('请输入 Webhook URL');
      return;
    }
    payload.webhookUrl = webhookUrl;
  }
  
  btn.disabled = true;
  btn.textContent = '🔄 连接中...';
  hideWecomError();
  
  fetch('/api/wecom/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    btn.disabled = false;
    btn.textContent = '🔗 授权连接';
    
    if (data.success) {
      closeModal('wecomAuthModal');
      var dot = document.getElementById('wecomSyncDot');
      var status = document.getElementById('wecomSyncStatus');
      if (dot) dot.classList.add('synced');
      if (status) status.textContent = '已连接';
      
      showXP('+30 XP 💬');
      setTimeout(function() { syncWecomCalendar(); }, 500);
    } else {
      showWecomError(data.error || '连接失败');
    }
  })
  .catch(function(err) {
    btn.disabled = false;
    btn.textContent = '🔗 授权连接';
    showWecomError('连接失败: ' + err.message);
  });
}

// ── 断开企业微信 ──
function disconnectWecom() {
  if (!confirm('确定断开企业微信连接吗？')) return;
  fetch('/api/wecom/disconnect', { method: 'POST' })
    .then(function(res) { return res.json(); })
    .then(function() {
      var dot = document.getElementById('wecomSyncDot');
      var status = document.getElementById('wecomSyncStatus');
      if (dot) dot.classList.remove('synced');
      if (status) status.textContent = '点击授权';
      closeModal('wecomAuthModal');
    });
}

// ── 同步企业微信日历 ──
function syncWecomCalendar() {
  _syncSource = 'wecom';
  openSyncModal('💬 企业微信同步', '正在连接企业微信日历...');

  animateSyncProgress(function() {
    fetch('/api/wecom-calendar')
      .then(function(res) { return res.json(); })
      .then(function(data) {
        if (data.needAuth) {
          closeModal('syncDetailModal');
          setTimeout(function() { openWecomAuth(); }, 300);
          return;
        }
        if (data.success && data.events) {
          _syncWecomEvents = data.events;
          showSyncResults(data.events, 'wecom', data.syncTime);
          var dot = document.getElementById('wecomSyncDot');
          var status = document.getElementById('wecomSyncStatus');
          if (dot) dot.classList.add('synced');
          if (status) status.textContent = '企业微信 已同步';
        } else {
          setSyncError(data.message || '无法连接企业微信日历');
        }
      })
      .catch(function(err) {
        console.error('[WeCom Sync] 错误:', err);
        setSyncError('同步失败，请稍后重试');
      });
  });
}

// ── 错误提示 ──
function showWecomError(msg) {
  var el = document.getElementById('wecomError');
  if (el) { el.textContent = '❌ ' + msg; el.style.display = 'block'; }
}
function hideWecomError() {
  var el = document.getElementById('wecomError');
  if (el) el.style.display = 'none';
}

// 打开同步弹窗
function openSyncModal(title, subtitle) {
  document.getElementById('syncDetailTitle').textContent = title;
  document.getElementById('syncDetailSub').textContent = subtitle;
  document.getElementById('syncProgress').style.display = 'block';
  document.getElementById('syncResultList').style.display = 'none';
  document.getElementById('syncDetailActions').style.display = 'none';
  document.getElementById('syncProgressFill').style.width = '0%';
  document.getElementById('syncProgressText').textContent = '连接中...';
  openModal('syncDetailModal');
}

// 同步进度动画
function animateSyncProgress(callback) {
  var fill = document.getElementById('syncProgressFill');
  var text = document.getElementById('syncProgressText');
  var steps = [
    { w: '20%', t: '连接服务器...' },
    { w: '45%', t: '获取日历数据...' },
    { w: '70%', t: '解析日程信息...' },
    { w: '90%', t: '比对本地日程...' },
    { w: '100%', t: '完成！' }
  ];

  var i = 0;
  function next() {
    if (i >= steps.length) {
      if (callback) callback();
      return;
    }
    fill.style.width = steps[i].w;
    text.textContent = steps[i].t;
    i++;
    setTimeout(next, 400 + Math.random() * 300);
  }
  next();
}

// 显示同步结果
function showSyncResults(events, source, syncTime) {
  var progress = document.getElementById('syncProgress');
  var list = document.getElementById('syncResultList');
  var actions = document.getElementById('syncDetailActions');
  var sub = document.getElementById('syncDetailSub');

  if (progress) progress.style.display = 'none';
  if (list) list.style.display = 'flex';
  if (actions) actions.style.display = 'flex';

  // 比对已有日程
  var existingSchedules = getSchedules();
  var syncTimeStr = syncTime ? new Date(syncTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '';
  if (sub) sub.textContent = '同步时间: ' + syncTimeStr + ' · 发现 ' + events.length + ' 个日程';

  var sourceLabels = { wecom: '💬 企微', phone: '📱 手机' };
  var sourceIconClass = source === 'wecom' ? 'wecom-bg' : 'phone-bg';

  list.innerHTML = events.map(function(ev) {
    // 检查是否已存在（通过标题+日期+时间匹配）
    var exists = existingSchedules.some(function(s) {
      return s.title === ev.title && s.date === ev.date && s.time === ev.time;
    });
    var tag = exists ? '<span class="sync-result-tag exists">已存在</span>' : '<span class="sync-result-tag new">新日程</span>';

    return '<div class="sync-result-item">' +
      '<div class="sync-result-icon ' + sourceIconClass + '">' + (sourceLabels[source] || '📅') + '</div>' +
      '<div class="sync-result-info">' +
        '<div class="sync-result-title">' + ev.title + '</div>' +
        '<div class="sync-result-detail">📅 ' + ev.date + ' ⏰ ' + ev.time + ' · ' + (ev.duration || 60) + '分钟</div>' +
        '<div class="sync-result-detail">📍 ' + (ev.location || '未指定') + '</div>' +
      '</div>' +
      tag +
    '</div>';
  }).join('');
}

// 确认同步事件
function confirmSyncEvents() {
  var events = _syncSource === 'wecom' ? _syncWecomEvents : _syncPhoneEvents;
  var schedules = getSchedules();
  var colors = ['#FF6B35','#7B5EA7','#06D6A0','#FF6B9D','#4ECDC4'];
  var addedCount = 0;

  events.forEach(function(ev) {
    // 检查是否已存在
    var exists = schedules.some(function(s) {
      return s.title === ev.title && s.date === ev.date && s.time === ev.time;
    });
    if (exists) return;

    var newEv = {
      id: _syncSource + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      title: ev.title,
      date: ev.date,
      time: ev.time,
      duration: ev.duration || 60,
      location: ev.location || '',
      attendees: ev.attendees || '',
      source: ev.source || _syncSource,
      color: ev.color || colors[Math.floor(Math.random() * colors.length)],
      tags: [_syncSource === 'wecom' ? '企业微信' : '手机日历']
    };
    schedules.push(newEv);
    setupReminder(newEv);
    addedCount++;
  });

  saveSchedules(schedules);
  closeModal('syncDetailModal');
  renderTimeline();
  renderHomeSchedule();

  if (addedCount > 0) {
    showXP('+' + (addedCount * 8) + ' XP 🔄');
    launchConfetti();
    setTimeout(function() {
      alert('✅ 成功同步 ' + addedCount + ' 个新日程！');
    }, 400);
  } else {
    alert('所有日程已是最新，无需更新 ✌️');
  }
}

// 同步错误处理
function setSyncError(msg) {
  var text = document.getElementById('syncProgressText');
  var fill = document.getElementById('syncProgressFill');
  if (text) text.textContent = '❌ ' + msg;
  if (fill) fill.style.background = '#E85D5D';
}

// ════════════════════════════════════════
//  🔄 AI 对话中的图片上传处理（截图识别日程）
// ════════════════════════════════════════

// 重写 handleAiFile 以支持图片
(function() {
  var _origHandleAiFile = window.handleAiFile;
  window.handleAiFile = function(input) {
    if (!input.files || !input.files[0]) return;
    var f = input.files[0];

    // 判断是否为图片文件
    if (f.type && f.type.startsWith('image/')) {
      // 图片 → 走截图识别流程
      aiAppendMsg('📸 已上传截图：' + f.name, 'user');
      _aiMsgCount++;
      showAiTyping();
      setAiCatMood('📸 识别截图中');
      showAiCatBubble('正在识别截图中的日程…📸');

      var formData = new FormData();
      formData.append('image', f);

      fetch('/api/ocr-schedule', {
        method: 'POST',
        body: formData
      })
      .then(function(res) { return res.json(); })
      .then(function(data) {
        hideAiTyping();
        if (data.success && data.events && data.events.length > 0) {
          var events = data.events;
          var text = '📸 截图识别完成！发现 ' + events.length + ' 个日程：\n\n';
          events.forEach(function(ev, i) {
            text += (i + 1) + '. ' + ev.title + '\n   📅 ' + ev.date + ' ⏰ ' + ev.time + ' · ' + (ev.duration || 60) + '分钟\n   📍 ' + (ev.location || '未指定') + '\n\n';
          });
          text += '是否全部添加到日程中？';
          aiAppendMsg(text, 'cat');
          aiAppendQR(['全部添加', '选择性添加', '取消']);

          // 暂存 OCR 事件，后续用于添加
          _ocrEvents = events.map(function(ev) { return Object.assign({}, ev, { selected: true }); });
          setAiCatMood('📸 识别完成！');
        } else {
          aiAppendMsg('抱歉，未能从截图中识别出日程信息 😿\n请尝试上传更清晰的日历截图～', 'cat');
          setAiCatMood('😿 未识别到');
        }
        showXP('+10 XP 📸');
      })
      .catch(function(err) {
        hideAiTyping();
        console.error('[AI OCR] 错误:', err);
        aiAppendMsg('截图识别出错了，请稍后重试 😿', 'cat');
      });

      input.value = '';
      return;
    }

    // 非图片文件走原逻辑
    if (_origHandleAiFile) {
      _origHandleAiFile(input);
    } else {
      // 原 handleAiFile 逻辑
      aiAppendMsg('📎 已上传：' + f.name, 'user');
      _aiMsgCount++;
      showAiTyping();
      setAiCatMood('📄 分析文件中');
      setTimeout(function() {
        hideAiTyping();
        aiAppendMsg('收到文件「' + f.name + '」！🔍\n\n正在分析内容…已提取关键信息：\n\n✅ 3个决策事项\n👤 4位责任人\n📅 2个截止时间\n\n需要我生成任务追踪表吗？', 'cat');
        aiAppendQR(['生成追踪表', '查看详细分析', '同步到项目']);
        showXP('+20 XP 📄');
        setAiCatMood('📋 分析完成！');
      }, 2000);
      input.value = '';
    }
  };
})();

// 扩展 AI 回复 — 支持「全部添加」（从截图识别 OCR 结果添加）
AI_REPLIES['全部添加'] = {
  text: '好的，正在添加所有识别到的日程… 📅',
  qr: ['查看今日日程', '继续聊'],
  catMood: '📅 批量添加中',
  action: function() {
    setTimeout(function() {
      addAllOCREvents();
      aiAppendMsg('✅ 所有截图识别的日程已添加！去日程页查看吧 📅', 'cat');
    }, 600);
  }
};

AI_REPLIES['选择性添加'] = {
  text: '好的，打开选择面板，你可以勾选要添加的日程 ☑️',
  qr: [],
  catMood: '📋 选择模式',
  action: function() {
    setTimeout(function() { showOCRResults(); }, 500);
  }
};

// 扩展来源标签显示
var _origSourceLabels = { phone:'📱 手机日历', manual:'✏️ 手动添加', ai:'🤖 AI添加' };
_origSourceLabels['wecom'] = '💬 企业微信';
_origSourceLabels['ocr'] = '📸 截图识别';

// 更新 renderTimeline 中的 sourceLabels（通过覆盖全局）
(function() {
  var origRender = window.renderTimeline;
  if (!origRender) return;

  // 注入新来源到已有渲染逻辑 — 无需覆盖，因为 sourceLabels 是局部变量
  // 改为在 renderTimeline 内部 patch
})();

// ════════════════════════════════════════
//  🔄 自动定时同步（每5分钟）
// ════════════════════════════════════════

var _autoSyncTimer = null;
var _lastPhoneSync = null;
var _lastWecomSync = null;

function startAutoSync() {
  // 页面加载后 30 秒进行首次自动同步
  setTimeout(function() {
    silentSync('phone');
    silentSync('wecom');
  }, 30000);

  // 每 5 分钟自动同步
  _autoSyncTimer = setInterval(function() {
    silentSync('phone');
    silentSync('wecom');
  }, 5 * 60 * 1000);
}

// 静默同步（不弹窗）
function silentSync(source) {
  var url = source === 'wecom' ? '/api/wecom-calendar' : '/api/phone-calendar';
  fetch(url)
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (!data.success || !data.events) return;
      var schedules = getSchedules();
      var addedCount = 0;
      var colors = ['#FF6B35','#7B5EA7','#06D6A0','#FF6B9D','#4ECDC4'];

      data.events.forEach(function(ev) {
        var exists = schedules.some(function(s) {
          return s.title === ev.title && s.date === ev.date && s.time === ev.time;
        });
        if (exists) return;

        schedules.push({
          id: source + '_auto_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
          title: ev.title,
          date: ev.date,
          time: ev.time,
          duration: ev.duration || 60,
          location: ev.location || '',
          attendees: ev.attendees || '',
          source: ev.source || source,
          color: ev.color || colors[Math.floor(Math.random() * colors.length)],
          tags: [source === 'wecom' ? '企业微信' : '手机日历']
        });
        addedCount++;
      });

      if (addedCount > 0) {
        saveSchedules(schedules);
        renderTimeline();
        renderHomeSchedule();
        console.log('[AutoSync] ' + source + ': 新增 ' + addedCount + ' 个日程');
      }

      // 更新指示器
      var dotId = source === 'wecom' ? 'wecomSyncDot' : 'phoneSyncDot';
      var statusId = source === 'wecom' ? 'wecomSyncStatus' : 'phoneSyncStatus';
      var dot = document.getElementById(dotId);
      var status = document.getElementById(statusId);
      if (dot) dot.classList.add('synced');
      if (status) {
        var t = new Date();
        status.textContent = t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0') + ' 已同步';
      }

      if (source === 'phone') _lastPhoneSync = new Date();
      if (source === 'wecom') _lastWecomSync = new Date();
    })
    .catch(function(err) {
      console.log('[AutoSync] ' + source + ' 同步失败:', err.message);
    });
}

// 启动自动同步
startAutoSync();

// ════════════════════════════════════════
//  💰 报销记账模块（简化版 - 记账+OCR+提醒）
// ════════════════════════════════════════

// 费用类型配置
var EXPENSE_TYPES = {
  meal:          { icon: '🍽️', label: '餐饮', color: '#FF6B35' },
  transport:     { icon: '🚗', label: '交通', color: '#4A90D9' },
  hotel:         { icon: '🏨', label: '住宿', color: '#9B59B6' },
  office:        { icon: '📦', label: '办公用品', color: '#2BAA6A' },
  communication: { icon: '📱', label: '通讯', color: '#5B8DEF' },
  travel:        { icon: '✈️', label: '差旅', color: '#E07A3A' },
  other:         { icon: '📝', label: '其他', color: '#8E8E93' }
};

// 报销数据存储
var _expenses = [];
var _expenseFilter = 'all';
var _currentExpenseId = null;
var _expenseReminderTimer = null;
var _invoiceImageData = null; // 上传的发票图片 base64

// ── 加载/保存 ──
function loadExpenses() {
  try {
    var raw = localStorage.getItem('smartcat_expenses');
    _expenses = raw ? JSON.parse(raw) : [];
    // 数据迁移：旧格式（status/timeline）→ 新格式（reimbursed）
    var migrated = false;
    for (var i = 0; i < _expenses.length; i++) {
      if (_expenses[i].status !== undefined && _expenses[i].reimbursed === undefined) {
        _expenses[i].reimbursed = (_expenses[i].status === 'paid' || _expenses[i].status === 'approved');
        delete _expenses[i].status;
        delete _expenses[i].timeline;
        delete _expenses[i].rejectReason;
        delete _expenses[i].project;
        migrated = true;
      }
    }
    if (migrated) saveExpenses();
  } catch(e) { _expenses = []; }
}

function saveExpenses() {
  localStorage.setItem('smartcat_expenses', JSON.stringify(_expenses));
}

// ── 初始化 ──
function initExpense() {
  loadExpenses();
  renderExpenseList();
  updateExpenseStats();
  startExpenseReminderCheck();
}

// ── 格式化日期 ──
function formatExpenseDate(dateStr) {
  if (!dateStr) return '未知日期';
  var d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return (d.getMonth()+1) + '月' + d.getDate() + '日';
}

// ── 计算距今天数 ──
function daysSinceDate(dateStr) {
  if (!dateStr) return 0;
  var d = new Date(dateStr);
  var now = new Date();
  now.setHours(0,0,0,0);
  d.setHours(0,0,0,0);
  return Math.floor((now.getTime() - d.getTime()) / (1000*60*60*24));
}

// ── 更新统计 ──
function updateExpenseStats() {
  var total = _expenses.length;
  var unreimbursed = 0;
  var reimbursed = 0;
  var unreimbursedAmount = 0;

  for (var i = 0; i < _expenses.length; i++) {
    if (_expenses[i].reimbursed) {
      reimbursed++;
    } else {
      unreimbursed++;
      unreimbursedAmount += (_expenses[i].amount || 0);
    }
  }

  var el1 = document.getElementById('expTotalCount');
  var el2 = document.getElementById('expUnreimbursedCount');
  var el3 = document.getElementById('expReimbursedCount');
  var el4 = document.getElementById('expTotalAmount');
  if (el1) el1.textContent = total;
  if (el2) el2.textContent = unreimbursed;
  if (el3) el3.textContent = reimbursed;
  if (el4) el4.textContent = '¥' + unreimbursedAmount.toFixed(0);
}

// ── 渲染账单列表 ──
function renderExpenseList() {
  var container = document.getElementById('expenseList');
  if (!container) return;

  // 过滤
  var list = _expenses.filter(function(exp) {
    if (_expenseFilter === 'all') return true;
    if (_expenseFilter === 'unreimbursed') return !exp.reimbursed;
    if (_expenseFilter === 'reimbursed') return exp.reimbursed;
    // 按类型过滤
    return exp.type === _expenseFilter;
  });

  // 按日期倒序
  list.sort(function(a, b) {
    return new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
  });

  if (list.length === 0) {
    container.innerHTML =
      '<div class="expense-empty">' +
        '<div class="expense-empty-icon">📷</div>' +
        '<div class="expense-empty-text">还没有账单记录</div>' +
        '<div class="expense-empty-hint">拍照上传发票，SmartCat 帮你自动识别</div>' +
        '<button class="expense-empty-btn" onclick="openAddExpense()">📷 上传账单</button>' +
      '</div>';
    return;
  }

  var html = '';
  for (var i = 0; i < list.length; i++) {
    var exp = list[i];
    var tp = EXPENSE_TYPES[exp.type] || EXPENSE_TYPES.other;
    var days = daysSinceDate(exp.date);
    var isOverdue = !exp.reimbursed && days >= 7;
    var statusCls = exp.reimbursed ? 'reimbursed' : 'unreimbursed';
    var statusText = exp.reimbursed ? '✅ 已报销' : '💡 未报销';

    html += '<div class="expense-card' + (isOverdue ? ' overdue' : '') + '" onclick="openExpenseDetail(\'' + exp.id + '\')" style="animation-delay:' + (i * 0.05) + 's">' +
      '<div class="exp-card-icon ' + (exp.type || 'other') + '">' + tp.icon + '</div>' +
      '<div class="exp-card-info">' +
        '<div class="exp-card-title">' + escapeHTML(exp.desc || tp.label) + '</div>' +
        '<div class="exp-card-meta">' +
          '<span class="exp-card-meta-item">📅 ' + formatExpenseDate(exp.date) + '</span>' +
          '<span class="exp-card-meta-item">' + tp.icon + ' ' + tp.label + '</span>' +
          (isOverdue ? '<span class="exp-card-overdue-tag">⚠️ 超' + days + '天</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="exp-card-right">' +
        '<div class="exp-card-amount">¥' + (exp.amount || 0).toFixed(2) + '</div>' +
        '<div class="exp-card-status ' + statusCls + '" onclick="event.stopPropagation();quickToggleReimburse(\'' + exp.id + '\',this)">' + statusText + '</div>' +
      '</div>' +
    '</div>';
  }

  container.innerHTML = html;
}

// ── 筛选 ──
function filterExpense(filter, btn) {
  _expenseFilter = filter;
  var btns = document.querySelectorAll('.exp-filter-tag');
  for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
  if (btn) btn.classList.add('active');
  renderExpenseList();
}

// ── 快速切换报销状态（列表中点击） ──
function quickToggleReimburse(id, el) {
  for (var i = 0; i < _expenses.length; i++) {
    if (_expenses[i].id === id) {
      _expenses[i].reimbursed = !_expenses[i].reimbursed;
      _expenses[i].reimbursedAt = _expenses[i].reimbursed ? new Date().toISOString() : null;
      break;
    }
  }
  saveExpenses();
  renderExpenseList();
  updateExpenseStats();
  showXP('+10 XP 💰');
}

// ── 打开新增弹窗 ──
function openAddExpense() {
  // 重置表单
  document.getElementById('expType').value = 'meal';
  document.getElementById('expAmount').value = '';
  document.getElementById('expDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('expDesc').value = '';
  _invoiceImageData = null;

  // 重置上传区
  var preview = document.getElementById('invoicePreview');
  var placeholder = document.getElementById('invoicePlaceholder');
  var loading = document.getElementById('invoiceLoading');
  var ocrBadge = document.getElementById('invoiceOcrBadge');
  var ocrZone = document.getElementById('ocrResultZone');
  if (preview) preview.style.display = 'none';
  if (placeholder) placeholder.style.display = 'flex';
  if (loading) loading.style.display = 'none';
  if (ocrBadge) ocrBadge.style.display = 'none';
  if (ocrZone) ocrZone.style.display = 'none';

  // 重置文件输入
  var fileIn = document.getElementById('invoiceFileIn');
  if (fileIn) fileIn.value = '';

  openModal('addExpenseModal');
}

// ── 处理发票上传 + OCR 识别 ──
function handleInvoiceUpload(input) {
  if (!input.files || !input.files[0]) return;
  var file = input.files[0];
  if (file.size > 10 * 1024 * 1024) {
    alert('图片文件不能超过 10MB');
    return;
  }

  var reader = new FileReader();
  reader.onload = function(e) {
    // 显示预览
    var imgEl = document.getElementById('invoiceImg');
    var preview = document.getElementById('invoicePreview');
    var placeholder = document.getElementById('invoicePlaceholder');
    var loading = document.getElementById('invoiceLoading');

    if (imgEl) imgEl.src = e.target.result;
    if (preview) preview.style.display = 'block';
    if (placeholder) placeholder.style.display = 'none';

    // 保存图片数据
    _invoiceImageData = e.target.result;

    // 开始 OCR 识别
    if (loading) loading.style.display = 'flex';
    if (preview) preview.style.display = 'none';
    performExpenseOCR(file);
  };
  reader.readAsDataURL(file);
}

// ── 调用后端 OCR 识别发票 ──
function performExpenseOCR(file) {
  var formData = new FormData();
  formData.append('image', file);

  console.log('[Expense OCR] 开始识别发票...');

  fetch('/api/ocr-expense', {
    method: 'POST',
    body: formData
  })
  .then(function(resp) { return resp.json(); })
  .then(function(data) {
    console.log('[Expense OCR] 识别结果:', data);

    var loading = document.getElementById('invoiceLoading');
    var preview = document.getElementById('invoicePreview');
    var ocrBadge = document.getElementById('invoiceOcrBadge');
    var ocrZone = document.getElementById('ocrResultZone');
    var ocrItems = document.getElementById('ocrResultItems');

    if (loading) loading.style.display = 'none';
    if (preview) preview.style.display = 'block';

    if (data.success && data.expense) {
      var exp = data.expense;

      // 自动填充金额
      if (exp.amount && exp.amount > 0) {
        document.getElementById('expAmount').value = exp.amount.toFixed(2);
      }

      // 自动填充日期
      if (exp.date) {
        document.getElementById('expDate').value = exp.date;
      }

      // 自动选择分类
      if (exp.category && EXPENSE_TYPES[exp.category]) {
        document.getElementById('expType').value = exp.category;
      }

      // 显示 OCR 结果
      if (ocrBadge) ocrBadge.style.display = 'block';
      if (ocrZone) {
        ocrZone.style.display = 'block';
        var itemsHtml = '';
        if (exp.amount) {
          itemsHtml += '<div class="ocr-result-item"><span class="ori-label">💰 金额</span><span class="ori-value">¥' + exp.amount.toFixed(2) + '</span></div>';
        }
        if (exp.date) {
          itemsHtml += '<div class="ocr-result-item"><span class="ori-label">📅 日期</span><span class="ori-value">' + exp.date + '</span></div>';
        }
        if (exp.category) {
          var tp = EXPENSE_TYPES[exp.category] || EXPENSE_TYPES.other;
          itemsHtml += '<div class="ocr-result-item"><span class="ori-label">📂 分类</span><span class="ori-value">' + tp.icon + ' ' + tp.label + '</span></div>';
        }
        if (exp.items && exp.items.length > 0) {
          itemsHtml += '<div class="ocr-result-item"><span class="ori-label">📋 明细</span><span class="ori-value">' + exp.items.length + '项</span></div>';
        }
        if (ocrItems) ocrItems.innerHTML = itemsHtml;
      }

      showXP('+30 XP 🤖 OCR识别成功');
    } else {
      // OCR 失败，不自动填充
      if (ocrBadge) ocrBadge.style.display = 'none';
      console.log('[Expense OCR] 未能识别出金额信息');
    }
  })
  .catch(function(err) {
    console.error('[Expense OCR] 错误:', err);
    var loading = document.getElementById('invoiceLoading');
    var preview = document.getElementById('invoicePreview');
    if (loading) loading.style.display = 'none';
    if (preview) preview.style.display = 'block';
  });
}

// ── 提交账单 ──
function submitExpense() {
  var type = document.getElementById('expType').value;
  var amount = parseFloat(document.getElementById('expAmount').value);
  var date = document.getElementById('expDate').value;
  var desc = document.getElementById('expDesc').value.trim();

  if (!amount || amount <= 0) {
    alert('请输入有效的金额');
    return;
  }
  if (!date) {
    alert('请选择日期');
    return;
  }

  var tp = EXPENSE_TYPES[type] || EXPENSE_TYPES.other;
  var expense = {
    id: 'exp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
    type: type,
    amount: amount,
    date: date,
    desc: desc || tp.label,
    reimbursed: false,
    reimbursedAt: null,
    createdAt: new Date().toISOString(),
    hasInvoice: !!_invoiceImageData,
  };

  _expenses.push(expense);
  saveExpenses();
  renderExpenseList();
  updateExpenseStats();
  closeModal('addExpenseModal');
  showXP('+20 XP 💰 账单已记录');
  _invoiceImageData = null;
}

// ── 打开账单详情 ──
function openExpenseDetail(id) {
  var exp = null;
  for (var i = 0; i < _expenses.length; i++) {
    if (_expenses[i].id === id) { exp = _expenses[i]; break; }
  }
  if (!exp) return;
  _currentExpenseId = id;

  var tp = EXPENSE_TYPES[exp.type] || EXPENSE_TYPES.other;

  document.getElementById('expDetailType').textContent = tp.icon;
  document.getElementById('expDetailTitle').textContent = exp.desc || tp.label;
  document.getElementById('expDetailDate').textContent = exp.date || '';
  document.getElementById('expDetailAmount').textContent = '¥' + (exp.amount || 0).toFixed(2);

  // 详情内容
  var days = daysSinceDate(exp.date);
  var bodyHtml =
    '<div class="exp-detail-row">' +
      '<div class="edr-icon type-icon">' + tp.icon + '</div>' +
      '<div class="edr-content"><div class="edr-label">费用类型</div><div class="edr-value">' + tp.label + '</div></div>' +
    '</div>' +
    '<div class="exp-detail-row">' +
      '<div class="edr-icon date-icon">📅</div>' +
      '<div class="edr-content"><div class="edr-label">日期（' + days + '天前）</div><div class="edr-value">' + (exp.date || '未知') + '</div></div>' +
    '</div>';

  if (exp.desc) {
    bodyHtml +=
      '<div class="exp-detail-row">' +
        '<div class="edr-icon desc-icon">📝</div>' +
        '<div class="edr-content"><div class="edr-label">备注</div><div class="edr-value">' + escapeHTML(exp.desc) + '</div></div>' +
      '</div>';
  }

  if (exp.hasInvoice) {
    bodyHtml +=
      '<div class="exp-detail-row">' +
        '<div class="edr-icon" style="background:linear-gradient(135deg,#E8FFF0,#D8F8E8)">📷</div>' +
        '<div class="edr-content"><div class="edr-label">发票</div><div class="edr-value">已上传发票截图</div></div>' +
      '</div>';
  }

  if (days >= 7 && !exp.reimbursed) {
    bodyHtml +=
      '<div class="exp-detail-row">' +
        '<div class="edr-icon" style="background:linear-gradient(135deg,#FFE0E0,#FFD0D0)">⚠️</div>' +
        '<div class="edr-content"><div class="edr-label">提醒</div><div class="edr-value" style="color:#E85D5D">此账单已超过7天未报销！</div></div>' +
      '</div>';
  }

  document.getElementById('expDetailBody').innerHTML = bodyHtml;

  // 报销状态按钮
  var btn = document.getElementById('expReimburseBtn');
  var txt = document.querySelector('#expReimburseBtn .exp-reimburse-text');
  if (btn) {
    btn.className = 'exp-reimburse-btn ' + (exp.reimbursed ? 'reimbursed' : 'unreimbursed');
  }
  if (txt) {
    txt.textContent = exp.reimbursed ? '已报销' : '未报销';
  }

  openModal('expenseDetailModal');
}

// ── 切换报销状态 ──
function toggleReimburseStatus() {
  if (!_currentExpenseId) return;
  for (var i = 0; i < _expenses.length; i++) {
    if (_expenses[i].id === _currentExpenseId) {
      _expenses[i].reimbursed = !_expenses[i].reimbursed;
      _expenses[i].reimbursedAt = _expenses[i].reimbursed ? new Date().toISOString() : null;

      var btn = document.getElementById('expReimburseBtn');
      var txt = document.querySelector('#expReimburseBtn .exp-reimburse-text');
      if (btn) {
        btn.className = 'exp-reimburse-btn ' + (_expenses[i].reimbursed ? 'reimbursed' : 'unreimbursed');
      }
      if (txt) {
        txt.textContent = _expenses[i].reimbursed ? '已报销' : '未报销';
      }
      break;
    }
  }
  saveExpenses();
  renderExpenseList();
  updateExpenseStats();
  showXP('+10 XP 💰');
}

// ── 删除账单 ──
function deleteExpenseFromDetail() {
  if (!_currentExpenseId) return;
  if (!confirm('确定要删除这条账单吗？')) return;
  _expenses = _expenses.filter(function(e) { return e.id !== _currentExpenseId; });
  _currentExpenseId = null;
  saveExpenses();
  closeModal('expenseDetailModal');
  renderExpenseList();
  updateExpenseStats();
}

// ════════════════════════════════════════
//  🔔 报销提醒系统
// ════════════════════════════════════════

// 启动报销提醒定时检查
function startExpenseReminderCheck() {
  // 立即检查一次
  checkExpenseReminders();
  // 每小时检查一次
  if (_expenseReminderTimer) clearInterval(_expenseReminderTimer);
  _expenseReminderTimer = setInterval(checkExpenseReminders, 60 * 60 * 1000);
}

// 检查是否需要提醒
function checkExpenseReminders() {
  loadExpenses();
  
  var now = new Date();
  var today = now.toISOString().split('T')[0];
  
  // 获取上次提醒时间
  var lastRemind = localStorage.getItem('smartcat_expense_last_remind') || '';
  
  // 每天只提醒一次
  if (lastRemind === today) return;
  
  // 1. 检查是否有今天上传的新账单（每日提醒）
  var todayBills = _expenses.filter(function(e) {
    return e.createdAt && e.createdAt.substring(0, 10) === today;
  });
  
  // 2. 检查超过7天未报销的账单
  var overdueBills = _expenses.filter(function(e) {
    if (e.reimbursed) return false;
    return daysSinceDate(e.date) >= 7;
  });
  
  if (overdueBills.length > 0) {
    // 有超期账单，触发提醒
    showExpenseReminder(overdueBills, todayBills);
    localStorage.setItem('smartcat_expense_last_remind', today);
  }
}

// 显示报销提醒弹窗
function showExpenseReminder(overdueBills, todayBills) {
  // 注入猫咪动画
  var rc = document.getElementById('expenseReminderCatContainer');
  if (rc && typeof catSVG === 'function') {
    rc.innerHTML = catSVG(80, 100, 'full', 'cat-alert-anim');
  }
  
  // 计算超期总金额
  var totalOverdue = 0;
  for (var i = 0; i < overdueBills.length; i++) {
    totalOverdue += (overdueBills[i].amount || 0);
  }
  
  // 设置提醒文字
  var reminderText = document.getElementById('expenseReminderText');
  var reminderDetail = document.getElementById('expenseReminderDetail');
  var reminderInfo = document.getElementById('expenseReminderInfo');
  
  if (reminderText) {
    reminderText.textContent = '你有 ' + overdueBills.length + ' 笔账单超过7天未报销！🐱';
  }
  if (reminderDetail) {
    reminderDetail.textContent = '总金额 ¥' + totalOverdue.toFixed(2) + '，请尽快提交报销';
  }
  
  if (reminderInfo) {
    var infoHtml = '💰 <b>超期账单 ' + overdueBills.length + ' 笔</b><br>';
    // 列出前3笔超期账单
    var showCount = Math.min(overdueBills.length, 3);
    for (var j = 0; j < showCount; j++) {
      var bill = overdueBills[j];
      var tp = EXPENSE_TYPES[bill.type] || EXPENSE_TYPES.other;
      var days = daysSinceDate(bill.date);
      infoHtml += tp.icon + ' ' + (bill.desc || tp.label) + ' ¥' + (bill.amount || 0).toFixed(2) + ' (' + days + '天前)<br>';
    }
    if (overdueBills.length > 3) {
      infoHtml += '还有 ' + (overdueBills.length - 3) + ' 笔...';
    }
    if (todayBills && todayBills.length > 0) {
      infoHtml += '<br><br>📋 今日新增 ' + todayBills.length + ' 笔账单';
    }
    reminderInfo.innerHTML = infoHtml;
  }
  
  // 弹出提醒弹窗
  openModal('expenseReminderModal');
  
  // 语音播报（复用日程提醒的 TTS 系统）
  speakExpenseReminder(overdueBills.length, totalOverdue);
}

// 语音播报报销提醒（Edge TTS + 回退）
function speakExpenseReminder(count, totalAmount) {
  var text = '喵~你有' + count + '笔账单超过七天还没有报销哦，总金额' + totalAmount.toFixed(0) + '元，记得尽快提交报销呀~';
  
  // 停止之前的播放
  if (_ttsAudio) {
    _ttsAudio.pause();
    _ttsAudio = null;
  }
  
  // 调用 Edge TTS API
  console.log('[SmartCat TTS] 请求报销提醒语音合成...');
  fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text,
      voice: 'zh-CN-XiaoxiaoNeural',
      rate: '-5%',
      pitch: '+8%',
    })
  })
  .then(function(resp) {
    if (!resp.ok) throw new Error('TTS API 返回 ' + resp.status);
    return resp.blob();
  })
  .then(function(blob) {
    var url = URL.createObjectURL(blob);
    _ttsAudio = new Audio(url);
    _ttsAudio.volume = 0.8;
    _ttsAudio.play().then(function() {
      console.log('[SmartCat TTS] ✅ 报销提醒播放中');
    }).catch(function(e) {
      console.warn('[SmartCat TTS] 播放失败，回退到 Web Speech:', e);
      speakExpenseReminderFallback(count, totalAmount);
    });
    _ttsAudio.onended = function() {
      URL.revokeObjectURL(url);
      _ttsAudio = null;
    };
  })
  .catch(function(err) {
    console.warn('[SmartCat TTS] Edge TTS 不可用，回退:', err);
    speakExpenseReminderFallback(count, totalAmount);
  });
}

// Web Speech API 回退
function speakExpenseReminderFallback(count, totalAmount) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  var msg = new SpeechSynthesisUtterance();
  msg.text = '喵~你有' + count + '笔账单超过七天还没报销，总金额' + totalAmount.toFixed(0) + '元';
  msg.lang = 'zh-CN';
  msg.rate = 0.9;
  msg.pitch = 1.3;
  msg.volume = 0.75;
  var voices = speechSynthesis.getVoices();
  for (var i = 0; i < voices.length; i++) {
    var vl = voices[i].lang || '';
    if (vl.indexOf('zh') === 0) { msg.voice = voices[i]; break; }
  }
  speechSynthesis.speak(msg);
}

// 关闭报销提醒弹窗
function dismissExpenseReminder() {
  closeModal('expenseReminderModal');
  // 停止语音
  if (_ttsAudio) {
    _ttsAudio.pause();
    _ttsAudio = null;
  }
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
}

// HTML 转义（如果未定义）
if (typeof escapeHTML !== 'function') {
  function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}

// 初始化报销模块
initExpense();

// ════════════════════════════════════════
//  🧪 测试模拟：报销提醒演示
// ════════════════════════════════════════
function simulateExpenseReminder() {
  // 清除今日已提醒标记，使提醒可以重复触发
  localStorage.removeItem('smartcat_expense_last_remind');
  
  var now = new Date();
  var today = now.toISOString().split('T')[0];
  
  // 模拟测试数据：包含超7天未报销账单 + 今天新账单
  var testExpenses = [
    // ── 超过7天的未报销账单（触发超期提醒） ──
    {
      id: 'test_overdue_1',
      date: getDateDaysAgo(15),  // 15天前
      amount: 328.50,
      type: 'meal',
      desc: '团队聚餐-海底捞',
      reimbursed: false,
      createdAt: getDateDaysAgo(15) + 'T12:30:00'
    },
    {
      id: 'test_overdue_2',
      date: getDateDaysAgo(10),  // 10天前
      amount: 156.00,
      type: 'transport',
      desc: '出差打车-浦东机场',
      reimbursed: false,
      createdAt: getDateDaysAgo(10) + 'T09:15:00'
    },
    {
      id: 'test_overdue_3',
      date: getDateDaysAgo(8),   // 8天前
      amount: 899.00,
      type: 'hotel',
      desc: '上海出差住宿-全季酒店',
      reimbursed: false,
      createdAt: getDateDaysAgo(8) + 'T18:00:00'
    },
    {
      id: 'test_overdue_4',
      date: getDateDaysAgo(12),  // 12天前
      amount: 45.00,
      type: 'communication',
      desc: '手机话费充值',
      reimbursed: false,
      createdAt: getDateDaysAgo(12) + 'T14:20:00'
    },
    // ── 已报销的账单（不会触发提醒） ──
    {
      id: 'test_reimbursed_1',
      date: getDateDaysAgo(20),
      amount: 200.00,
      type: 'office',
      desc: '办公文具采购',
      reimbursed: true,
      reimbursedAt: getDateDaysAgo(13) + 'T10:00:00',
      createdAt: getDateDaysAgo(20) + 'T11:00:00'
    },
    // ── 今天新增的账单（每日提醒中会显示） ──
    {
      id: 'test_today_1',
      date: today,
      amount: 68.00,
      type: 'meal',
      desc: '午餐-星巴克',
      reimbursed: false,
      createdAt: today + 'T12:05:00'
    },
    {
      id: 'test_today_2',
      date: today,
      amount: 23.50,
      type: 'transport',
      desc: '地铁通勤',
      reimbursed: false,
      createdAt: today + 'T08:30:00'
    }
  ];
  
  // 保存测试数据到 localStorage
  localStorage.setItem('smartcat_expenses', JSON.stringify(testExpenses));
  
  // 重新加载数据
  loadExpenses();
  renderExpenseList();
  updateExpenseStats();
  
  // 过滤出超期账单和今日账单
  var overdueBills = testExpenses.filter(function(e) {
    if (e.reimbursed) return false;
    return daysSinceDate(e.date) >= 7;
  });
  
  var todayBills = testExpenses.filter(function(e) {
    return e.createdAt && e.createdAt.substring(0, 10) === today;
  });
  
  console.log('📊 模拟数据注入完成:');
  console.log('   总账单: ' + testExpenses.length + ' 笔');
  console.log('   超期未报销(≥7天): ' + overdueBills.length + ' 笔');
  console.log('   今日新增: ' + todayBills.length + ' 笔');
  console.log('   已报销: 1 笔');
  console.log('');
  console.log('🔔 触发报销提醒弹窗...');
  
  // 延迟 500ms 触发提醒（让渲染完成）
  setTimeout(function() {
    showExpenseReminder(overdueBills, todayBills);
  }, 500);
}

// 辅助：获取 N 天前的日期字符串
function getDateDaysAgo(n) {
  var d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

// 清理测试数据
function clearTestExpenses() {
  localStorage.removeItem('smartcat_expenses');
  localStorage.removeItem('smartcat_expense_last_remind');
  _expenses = [];
  renderExpenseList();
  updateExpenseStats();
  console.log('🧹 测试数据已清理');
}

console.log('');
console.log('🧪 报销提醒测试函数已加载！');
console.log('   在控制台输入 simulateExpenseReminder() 触发模拟提醒');
console.log('   输入 clearTestExpenses() 清理测试数据');
console.log('');

// 自动检测：如果从测试页面跳转过来，自动触发提醒
(function autoTriggerExpenseReminder() {
  var urlParams = new URLSearchParams(window.location.search);
  var triggerFlag = localStorage.getItem('smartcat_test_trigger_reminder');
  
  if (urlParams.get('test_reminder') === 'expense' || triggerFlag === 'true') {
    // 清除触发标记
    localStorage.removeItem('smartcat_test_trigger_reminder');
    
    console.log('🧪 检测到测试触发标记，2秒后自动弹出报销提醒...');
    
    setTimeout(function() {
      // 重新加载数据
      loadExpenses();
      
      var today = new Date().toISOString().split('T')[0];
      
      var overdueBills = _expenses.filter(function(e) {
        if (e.reimbursed) return false;
        return daysSinceDate(e.date) >= 7;
      });
      
      var todayBills = _expenses.filter(function(e) {
        return e.createdAt && e.createdAt.substring(0, 10) === today;
      });
      
      if (overdueBills.length > 0) {
        console.log('🔔 触发报销提醒: ' + overdueBills.length + ' 笔超期, ' + todayBills.length + ' 笔今日新增');
        showExpenseReminder(overdueBills, todayBills);
      } else {
        console.log('⚠️ 没有超期账单数据，请先通过测试页面注入数据');
        // 如果没有数据，自动注入模拟数据
        simulateExpenseReminder();
      }
    }, 2000);
  }
})();

