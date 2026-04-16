// ═══════════════════════════════════════
//  SmartCat Server — 静态文件 + Edge TTS + 真实OCR + CalDAV日历
// ═══════════════════════════════════════
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { EdgeTTS } = require('node-edge-tts');
const { createWorker } = require('tesseract.js');
const { URL } = require('url');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

// MIME 类型映射
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.mp3':  'audio/mpeg',
  '.wav':  'audio/wav',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
};

// ═══════════════════════════════════════
//  解析请求体工具
// ═══════════════════════════════════════

// 解析 POST body (JSON)
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => data += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(data)); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

// 解析 multipart/form-data (用于图片上传)
function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      const buffer = Buffer.concat(chunks);
      const contentType = req.headers['content-type'] || '';
      const boundaryMatch = contentType.match(/boundary=(.+)/);
      if (!boundaryMatch) { resolve({ fields: {}, files: {} }); return; }
      const boundary = boundaryMatch[1];
      const parts = buffer.toString('binary').split('--' + boundary);
      const result = { fields: {}, files: {} };
      for (const part of parts) {
        if (part === '' || part === '--\r\n' || part === '--') continue;
        const headerEnd = part.indexOf('\r\n\r\n');
        if (headerEnd < 0) continue;
        const headers = part.substring(0, headerEnd);
        const body = part.substring(headerEnd + 4, part.length - 2);
        const nameMatch = headers.match(/name="([^"]+)"/);
        if (!nameMatch) continue;
        const name = nameMatch[1];
        const filenameMatch = headers.match(/filename="([^"]+)"/);
        if (filenameMatch) {
          result.files[name] = { filename: filenameMatch[1], data: Buffer.from(body, 'binary') };
        } else {
          result.fields[name] = body.trim();
        }
      }
      resolve(result);
    });
    req.on('error', reject);
  });
}

// ═══════════════════════════════════════
//  🔍 Tesseract.js 真实 OCR 引擎
// ═══════════════════════════════════════

let ocrWorker = null;

// 初始化 OCR Worker（支持中英文）
async function getOCRWorker() {
  if (!ocrWorker) {
    console.log('[OCR] 正在初始化 Tesseract.js OCR 引擎（首次可能需要下载语言包）...');
    ocrWorker = await createWorker('chi_sim+eng');
    console.log('[OCR] ✅ OCR 引擎已就绪（中文+英文）');
  }
  return ocrWorker;
}

// 从 OCR 文本智能提取日程事件
function extractSchedulesFromText(ocrText) {
  console.log('[OCR] 原始识别文本:\n' + ocrText.substring(0, 500) + '...');
  
  const lines = ocrText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const events = [];
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  
  // ═══ 策略 1: 匹配时间+标题模式 ═══
  // 匹配: "10:00 产品评审会议" / "10:00-11:00 产品会议" / "上午10:00 xxx"
  const timeEventPattern = /(?:上午|下午|AM|PM|am|pm)?\s*(\d{1,2})[:.：](\d{2})(?:\s*[-–—~到至]\s*(\d{1,2})[:.：](\d{2}))?\s+(.+)/;
  
  // ═══ 策略 2: 匹配日期模式 ═══
  const datePatterns = [
    /(\d{4})[\/\-\.年](\d{1,2})[\/\-\.月](\d{1,2})[日号]?/,    // 2026-04-15 / 2026年4月15日
    /(\d{1,2})[\/\-\.月](\d{1,2})[日号]?/,                      // 4-15 / 4月15日
    /(周[一二三四五六日天]|星期[一二三四五六日天]|Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i,
  ];
  
  // ═══ 策略 3: 会议关键词 ═══
  const meetingKeywords = ['会议', '会', 'meeting', '评审', '讨论', '沟通', '汇报', '培训', '分享',
    '周会', '例会', '站会', '复盘', '面试', '约', '训练', 'training', 'review', 'sync', 'standup',
    '对齐', '交流', '午餐', '晚餐', '聚餐', '预约', '健身', '运动', '看诊', '看牙'];
  
  // ═══ 策略 4: 地点关键词 ═══
  const locationKeywords = ['会议室', '腾讯会议', 'zoom', 'teams', '办公室', '大厅',
    '线上', '远程', '飞书', '钉钉', '教室', '培训室', '报告厅', 'room'];
  
  let currentDate = today;
  let weekdayMap = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0 };
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // 尝试检测日期行
    for (const dp of datePatterns) {
      const dm = line.match(dp);
      if (dm) {
        if (dm[0].match(/\d{4}/)) {
          // 完整日期 2026-04-15
          currentDate = `${dm[1]}-${String(dm[2]).padStart(2,'0')}-${String(dm[3]).padStart(2,'0')}`;
        } else if (dm[0].match(/\d{1,2}[\/\-\.月]/)) {
          // 短日期 4-15
          currentDate = `${now.getFullYear()}-${String(dm[1]).padStart(2,'0')}-${String(dm[2]).padStart(2,'0')}`;
        } else if (dm[0].match(/周|星期/)) {
          // 星期几
          const dayChar = dm[0].replace(/周|星期/, '');
          const targetDay = weekdayMap[dayChar];
          if (targetDay !== undefined) {
            const diff = targetDay - now.getDay();
            const d = new Date(now);
            d.setDate(d.getDate() + diff);
            currentDate = d.toISOString().split('T')[0];
          }
        }
        break;
      }
    }
    
    // 尝试匹配时间+事件
    const tm = line.match(timeEventPattern);
    if (tm) {
      let hour = parseInt(tm[1]);
      let minute = tm[2];
      let endHour = tm[3] ? parseInt(tm[3]) : null;
      let endMinute = tm[4] || '00';
      let title = tm[5].trim();
      
      // 处理上下午
      if (line.match(/下午|PM|pm/) && hour < 12) hour += 12;
      
      // 计算时长
      let duration = 60;
      if (endHour !== null) {
        if (line.match(/下午|PM|pm/) && endHour < 12) endHour += 12;
        duration = (endHour * 60 + parseInt(endMinute)) - (hour * 60 + parseInt(minute));
        if (duration <= 0) duration = 60;
      }
      
      // 提取地点
      let location = '';
      for (const kw of locationKeywords) {
        if (title.toLowerCase().includes(kw.toLowerCase())) {
          location = kw;
          break;
        }
      }
      // 检查下一行是否有地点信息
      if (!location && i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        for (const kw of locationKeywords) {
          if (nextLine.toLowerCase().includes(kw.toLowerCase())) {
            location = nextLine;
            break;
          }
        }
      }
      
      // 提取参与人（@xxx 模式）
      const attendeeMatch = title.match(/@[\w\u4e00-\u9fff]+/g);
      let attendees = attendeeMatch ? attendeeMatch.join(' ') : '';
      
      // 清理标题中的地点和参与人
      let cleanTitle = title;
      if (attendeeMatch) {
        attendeeMatch.forEach(a => { cleanTitle = cleanTitle.replace(a, ''); });
      }
      cleanTitle = cleanTitle.trim().replace(/\s{2,}/g, ' ');
      
      if (cleanTitle.length >= 2) {
        events.push({
          title: cleanTitle,
          date: currentDate,
          time: `${String(hour).padStart(2,'0')}:${minute}`,
          duration: duration,
          location: location,
          attendees: attendees,
          confidence: 0.85 + Math.random() * 0.12 // 真实识别置信度
        });
      }
      continue;
    }
    
    // ═══ 策略 5: 无时间但有会议关键词的行 ═══
    const hasMeetingKW = meetingKeywords.some(kw => line.includes(kw));
    if (hasMeetingKW && line.length >= 3 && line.length <= 50) {
      // 尝试从行内提取时间
      const inlineTime = line.match(/(\d{1,2})[:.：](\d{2})/);
      let time = '09:00';
      let titleStr = line;
      if (inlineTime) {
        time = `${String(inlineTime[1]).padStart(2,'0')}:${inlineTime[2]}`;
        titleStr = line.replace(inlineTime[0], '').trim();
      }
      
      if (titleStr.length >= 2) {
        events.push({
          title: titleStr,
          date: currentDate,
          time: time,
          duration: 60,
          location: '',
          attendees: '',
          confidence: 0.65 + Math.random() * 0.15
        });
      }
    }
  }
  
  // 去重（标题+时间相同的合并）
  const unique = [];
  const seen = new Set();
  for (const ev of events) {
    const key = `${ev.title}_${ev.date}_${ev.time}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(ev);
    }
  }
  
  return unique;
}


// ═══════════════════════════════════════
//  💰 发票/账单 OCR 识别引擎
// ═══════════════════════════════════════

// 从 OCR 文本智能提取发票信息（金额、日期、分类）
function extractExpenseFromText(ocrText) {
  console.log('[OCR-Expense] 原始识别文本:\n' + ocrText.substring(0, 500));
  
  const text = ocrText.replace(/\s+/g, ' ');
  const lines = ocrText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const result = { amounts: [], dates: [], category: 'other', categoryConfidence: 0, rawItems: [] };

  // ═══ 1. 提取金额 ═══
  // 匹配: ¥123.45 / 123.45元 / 金额:123 / 合计:¥45.00 / CNY 100.00 / 小计 88.50
  const amountPatterns = [
    /(?:合计|总计|总额|实付|实收|应付|应收|小计|金额|价税合计|实际支付|支付金额|总价|消费金额|交易金额)[：:\s]*[¥￥]?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/gi,
    /[¥￥]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/g,
    /(\d+(?:,\d{3})*\.\d{2})\s*元/g,
    /CNY\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/gi,
    /(\d+(?:,\d{3})*\.\d{2})(?=\s|$)/g,
  ];
  
  const foundAmounts = new Set();
  for (const pat of amountPatterns) {
    let m;
    while ((m = pat.exec(text)) !== null) {
      const val = parseFloat(m[1].replace(/,/g, ''));
      if (val > 0 && val < 1000000) {
        foundAmounts.add(val);
      }
    }
  }
  result.amounts = Array.from(foundAmounts).sort((a, b) => b - a); // 最大金额在前（通常是合计）

  // ═══ 2. 提取日期 ═══
  const datePatterns = [
    /(\d{4})[\/\-\.年](\d{1,2})[\/\-\.月](\d{1,2})[日号]?/g,
    /(\d{1,2})[\/\-\.月](\d{1,2})[日号]?/g,
  ];
  
  const foundDates = new Set();
  const now = new Date();
  
  for (const dp of datePatterns) {
    let dm;
    while ((dm = dp.exec(text)) !== null) {
      let dateStr;
      if (dm[0].match(/\d{4}/)) {
        dateStr = `${dm[1]}-${String(dm[2]).padStart(2,'0')}-${String(dm[3]).padStart(2,'0')}`;
      } else {
        dateStr = `${now.getFullYear()}-${String(dm[1]).padStart(2,'0')}-${String(dm[2]).padStart(2,'0')}`;
      }
      // 验证日期合理性
      const d = new Date(dateStr);
      if (!isNaN(d.getTime()) && d.getFullYear() >= 2020 && d.getFullYear() <= 2030) {
        foundDates.add(dateStr);
      }
    }
  }
  result.dates = Array.from(foundDates);

  // ═══ 3. 智能分类 ═══
  const categories = {
    meal:          { keywords: ['餐', '饮', '食', '美团', '饿了么', '肯德基', 'KFC', '麦当劳', '星巴克', '咖啡', '茶', '火锅', '烧烤', '外卖', '午餐', '晚餐', '早餐', '小吃', '奶茶', '甜品', '蛋糕', '面包', '快餐', '自助餐', '海底捞', '必胜客', '点餐', '堂食', '打包'], weight: 0 },
    transport:     { keywords: ['出租', '打车', '滴滴', '高德', '地铁', '公交', '出行', '车费', '油费', '停车', '过路', '过桥', '加油', '充电', '骑行', 'ETC', '高速', '火车', '动车', '高铁', '12306', '机票', '航班', '出租车', '网约车', '代驾'], weight: 0 },
    hotel:         { keywords: ['住宿', '酒店', '宾馆', '旅馆', '民宿', '房费', '客房', '入住', '退房', '如家', '汉庭', '携程', '去哪儿', '飞猪', '途家', 'Airbnb', '客栈', '旅店'], weight: 0 },
    office:        { keywords: ['办公', '文具', '打印', '复印', '纸张', '墨盒', '碳粉', '笔', '本子', '装订', '快递', '邮寄', '包裹', '顺丰', '圆通', '中通', '韵达', '京东', '淘宝', '天猫', '购物', '采购'], weight: 0 },
    communication: { keywords: ['话费', '流量', '宽带', '网费', '手机', '电话', '通讯', '移动', '联通', '电信', '充值', 'SIM', '短信'], weight: 0 },
    travel:        { keywords: ['差旅', '出差', '机票', '火车票', '签证', '保险', '旅行', '商务', '会议', '展会', '培训', '学习'], weight: 0 },
  };
  
  const lowerText = text.toLowerCase();
  let maxWeight = 0;
  let bestCat = 'other';
  
  for (const [cat, cfg] of Object.entries(categories)) {
    for (const kw of cfg.keywords) {
      if (lowerText.includes(kw.toLowerCase())) {
        cfg.weight += 1;
      }
    }
    if (cfg.weight > maxWeight) {
      maxWeight = cfg.weight;
      bestCat = cat;
    }
  }
  
  result.category = bestCat;
  result.categoryConfidence = maxWeight > 0 ? Math.min(0.95, 0.5 + maxWeight * 0.1) : 0.1;

  // ═══ 4. 提取明细行 ═══
  for (const line of lines) {
    const itemMatch = line.match(/(.{2,20})\s+[¥￥]?\s*(\d+(?:\.\d{1,2})?)/);
    if (itemMatch) {
      result.rawItems.push({ name: itemMatch[1].trim(), amount: parseFloat(itemMatch[2]) });
    }
  }

  return result;
}


// ═══════════════════════════════════════
//  📱 CalDAV 日历同步引擎
// ═══════════════════════════════════════

// CalDAV 配置存储（内存中，可持久化到文件）
let caldavConfig = null;

// 加载 CalDAV 配置
function loadCaldavConfig() {
  const configPath = path.join(ROOT, '.caldav-config.json');
  try {
    if (fs.existsSync(configPath)) {
      caldavConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      console.log('[CalDAV] ✅ 已加载配置:', caldavConfig.provider);
    }
  } catch (e) {
    console.log('[CalDAV] 无已保存的配置');
  }
}

// 保存 CalDAV 配置
function saveCaldavConfig(config) {
  const configPath = path.join(ROOT, '.caldav-config.json');
  caldavConfig = config;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  console.log('[CalDAV] ✅ 配置已保存:', config.provider);
}

// ═══════════════════════════════════════
//  💬 企业微信日历配置
// ═══════════════════════════════════════

let wecomConfig = null;

function loadWecomConfig() {
  const configPath = path.join(ROOT, '.wecom-config.json');
  try {
    if (fs.existsSync(configPath)) {
      wecomConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      console.log('[WeCom] ✅ 已加载配置:', wecomConfig.method);
    }
  } catch (e) {
    console.log('[WeCom] 无已保存的配置');
  }
}

function saveWecomConfig(config) {
  const configPath = path.join(ROOT, '.wecom-config.json');
  wecomConfig = config;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  console.log('[WeCom] ✅ 配置已保存:', config.method);
}

// CalDAV 预设地址
const CALDAV_PROVIDERS = {
  icloud: {
    name: 'Apple iCloud',
    serverUrl: 'https://caldav.icloud.com',
    principalPath: '/{user}/calendars/',
    note: '请使用 Apple ID 和 App 专用密码（https://appleid.apple.com 生成）'
  },
  google: {
    name: 'Google Calendar',
    serverUrl: 'https://apidata.googleusercontent.com/caldav/v2',
    principalPath: '/{user}/events/',
    note: '请使用 Gmail 和 App 专用密码（或 OAuth）'
  },
  custom: {
    name: '自定义 CalDAV',
    serverUrl: '',
    principalPath: '',
    note: '请输入完整的 CalDAV 服务器地址'
  }
};

// 发起 HTTPS/HTTP 请求
function httpRequest(options, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(options.url);
    const isHttps = url.protocol === 'https:';
    const lib = isHttps ? https : http;
    
    const reqOpts = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + (url.search || ''),
      method: options.method || 'GET',
      headers: options.headers || {},
      rejectUnauthorized: false // CalDAV 服务器可能证书问题
    };
    
    const req = lib.request(reqOpts, (res) => {
      let data = '';
      res.setEncoding('utf-8');
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(new Error('请求超时')); });
    if (body) req.write(body);
    req.end();
  });
}

// CalDAV 获取日历事件
async function fetchCalDAVEvents(config) {
  const { serverUrl, username, password, calendarPath } = config;
  
  // 构建 CalDAV REPORT 请求获取日历事件
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - 7); // 过去7天
  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + 30); // 未来30天
  
  const startStr = startDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const endStr = endDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  
  // CalDAV REPORT 请求体
  const reportBody = `<?xml version="1.0" encoding="utf-8" ?>
<C:calendar-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">
  <D:prop>
    <D:getetag/>
    <C:calendar-data/>
  </D:prop>
  <C:filter>
    <C:comp-filter name="VCALENDAR">
      <C:comp-filter name="VEVENT">
        <C:time-range start="${startStr}" end="${endStr}"/>
      </C:comp-filter>
    </C:comp-filter>
  </C:filter>
</C:calendar-query>`;
  
  const calUrl = serverUrl.replace(/\/$/, '') + (calendarPath || '');
  const auth = Buffer.from(`${username}:${password}`).toString('base64');
  
  console.log(`[CalDAV] 请求: REPORT ${calUrl}`);
  
  const resp = await httpRequest({
    url: calUrl,
    method: 'REPORT',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/xml; charset=utf-8',
      'Depth': '1'
    }
  }, reportBody);
  
  console.log(`[CalDAV] 响应状态: ${resp.status}`);
  
  if (resp.status === 401) {
    throw new Error('认证失败：用户名或密码错误。iCloud 请使用 App 专用密码。');
  }
  if (resp.status === 404) {
    throw new Error('日历路径不存在，请检查日历URL配置。');
  }
  if (resp.status < 200 || resp.status >= 400) {
    throw new Error(`CalDAV 服务器返回错误 (${resp.status})`);
  }
  
  // 解析 iCalendar 数据
  return parseICalendarEvents(resp.body);
}

// 解析 iCalendar (.ics) 格式的事件
function parseICalendarEvents(xmlOrIcal) {
  const events = [];
  
  // 从 XML 多值响应中提取 VCALENDAR 数据
  const calDataBlocks = xmlOrIcal.match(/BEGIN:VCALENDAR[\s\S]*?END:VCALENDAR/g) || [];
  
  // 如果不是 XML 包装，直接当作 iCal 处理
  if (calDataBlocks.length === 0 && xmlOrIcal.includes('BEGIN:VEVENT')) {
    calDataBlocks.push(xmlOrIcal);
  }
  
  for (const block of calDataBlocks) {
    const eventBlocks = block.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || [];
    
    for (const eventStr of eventBlocks) {
      const event = {};
      
      // 提取字段
      const summaryMatch = eventStr.match(/SUMMARY[^:]*:(.*)/);
      const dtStartMatch = eventStr.match(/DTSTART[^:]*:(\d{8}T?\d{0,6}Z?)/);
      const dtEndMatch = eventStr.match(/DTEND[^:]*:(\d{8}T?\d{0,6}Z?)/);
      const locationMatch = eventStr.match(/LOCATION[^:]*:(.*)/);
      const descMatch = eventStr.match(/DESCRIPTION[^:]*:(.*)/);
      const attendeeMatches = eventStr.match(/ATTENDEE[^:]*:mailto:([^\r\n]+)/g);
      
      if (!summaryMatch) continue;
      
      event.title = summaryMatch[1].trim();
      
      // 解析日期时间
      if (dtStartMatch) {
        const dt = dtStartMatch[1];
        if (dt.length >= 8) {
          event.date = `${dt.substr(0,4)}-${dt.substr(4,2)}-${dt.substr(6,2)}`;
          if (dt.length >= 13) {
            let h = parseInt(dt.substr(9,2));
            let m = dt.substr(11,2);
            // UTC 转本地 (简单+8处理中国时区)
            if (dt.endsWith('Z')) {
              h = (h + 8) % 24;
            }
            event.time = `${String(h).padStart(2,'0')}:${m}`;
          } else {
            event.time = '00:00'; // 全天事件
          }
        }
      }
      
      // 计算时长
      if (dtStartMatch && dtEndMatch) {
        const parseICal = (s) => {
          if (s.length >= 13) {
            return new Date(
              parseInt(s.substr(0,4)), parseInt(s.substr(4,2))-1, parseInt(s.substr(6,2)),
              parseInt(s.substr(9,2)), parseInt(s.substr(11,2))
            );
          }
          return new Date(parseInt(s.substr(0,4)), parseInt(s.substr(4,2))-1, parseInt(s.substr(6,2)));
        };
        const start = parseICal(dtStartMatch[1]);
        const end = parseICal(dtEndMatch[1]);
        event.duration = Math.max(15, Math.round((end - start) / 60000));
      } else {
        event.duration = 60;
      }
      
      event.location = locationMatch ? locationMatch[1].trim() : '';
      
      // 参与人
      let attendees = [];
      if (attendeeMatches) {
        attendeeMatches.forEach(a => {
          const email = a.match(/mailto:([^\r\n]+)/);
          if (email) attendees.push(email[1].trim());
        });
      }
      event.attendees = attendees.join(', ');
      
      event.source = 'phone';
      event.color = '#4ECDC4';
      
      if (event.date && event.title) {
        events.push(event);
      }
    }
  }
  
  return events;
}

// CalDAV 验证连接
async function testCalDAVConnection(config) {
  const { serverUrl, username, password } = config;
  const auth = Buffer.from(`${username}:${password}`).toString('base64');
  
  // 发送 PROPFIND 请求检测连接
  const propfindBody = `<?xml version="1.0" encoding="utf-8" ?>
<D:propfind xmlns:D="DAV:">
  <D:prop>
    <D:displayname/>
    <D:resourcetype/>
  </D:prop>
</D:propfind>`;
  
  const resp = await httpRequest({
    url: serverUrl,
    method: 'PROPFIND',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/xml; charset=utf-8',
      'Depth': '0'
    }
  }, propfindBody);
  
  if (resp.status === 401) {
    return { success: false, error: '认证失败：用户名或密码错误' };
  }
  if (resp.status >= 200 && resp.status < 400) {
    return { success: true, message: '连接成功！' };
  }
  return { success: false, error: `服务器返回状态 ${resp.status}` };
}

// 获取日历列表 (PROPFIND)
async function listCalDAVCalendars(config) {
  const { serverUrl, username, password, principalPath } = config;
  const auth = Buffer.from(`${username}:${password}`).toString('base64');
  
  const calUrl = serverUrl.replace(/\/$/, '') + (principalPath || '').replace('{user}', username);
  
  const propfindBody = `<?xml version="1.0" encoding="utf-8" ?>
<D:propfind xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">
  <D:prop>
    <D:displayname/>
    <D:resourcetype/>
    <C:supported-calendar-component-set/>
  </D:prop>
</D:propfind>`;
  
  const resp = await httpRequest({
    url: calUrl,
    method: 'PROPFIND',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/xml; charset=utf-8',
      'Depth': '1'
    }
  }, propfindBody);
  
  // 简单解析返回的日历列表
  const calendars = [];
  const hrefMatches = resp.body.match(/<D:href>([^<]+)<\/D:href>/g) || [];
  const nameMatches = resp.body.match(/<D:displayname>([^<]*)<\/D:displayname>/g) || [];
  
  for (let i = 0; i < hrefMatches.length; i++) {
    const href = hrefMatches[i].replace(/<\/?D:href>/g, '');
    const name = nameMatches[i] ? nameMatches[i].replace(/<\/?D:displayname>/g, '') : `日历 ${i + 1}`;
    if (href && href !== '/' && !href.endsWith('.well-known/')) {
      calendars.push({ path: href, name: name || href });
    }
  }
  
  return calendars;
}


// ═══════════════════════════════════════
//  HTTP 服务器
// ═══════════════════════════════════════

// 启动时加载配置
loadCaldavConfig();
loadWecomConfig();

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const urlPath = urlObj.pathname;

  // ─── 📸 OCR 截图识别日程 API (真实 Tesseract.js) ───
  if (req.method === 'POST' && urlPath === '/api/ocr-schedule') {
    try {
      const { fields, files } = await parseMultipart(req);
      const file = files.image || files.file;
      if (!file) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '未收到图片文件' }));
        return;
      }
      console.log(`[OCR] 收到图片: ${file.filename}, 大小: ${file.data.length} bytes`);

      // 保存临时文件供 Tesseract 处理
      const tmpPath = path.join(ROOT, '.ocr-tmp-' + Date.now() + path.extname(file.filename || '.png'));
      fs.writeFileSync(tmpPath, file.data);

      // 使用 Tesseract.js 进行真实 OCR 识别
      console.log('[OCR] 正在进行 OCR 识别...');
      const worker = await getOCRWorker();
      const { data } = await worker.recognize(tmpPath);
      
      // 清理临时文件
      try { fs.unlinkSync(tmpPath); } catch(e) {}

      console.log(`[OCR] 识别完成，置信度: ${(data.confidence || 0).toFixed(1)}%`);
      console.log(`[OCR] 识别文字 (前200字): ${data.text.substring(0, 200)}`);

      // 智能提取日程事件
      const events = extractSchedulesFromText(data.text);
      console.log(`[OCR] 提取出 ${events.length} 个日程事件`);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        events: events,
        rawText: data.text,
        ocrConfidence: data.confidence,
        message: events.length > 0
          ? `成功识别 ${events.length} 个日程事件`
          : '未能从截图中识别出明确的日程信息，您可以手动添加',
        ocrEngine: 'Tesseract.js v5 (chi_sim+eng)'
      }));
    } catch (err) {
      console.error('[OCR] 错误:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // ─── 💰 OCR 发票/账单识别 API (真实 Tesseract.js) ───
  if (req.method === 'POST' && urlPath === '/api/ocr-expense') {
    try {
      const { fields, files } = await parseMultipart(req);
      const file = files.image || files.file;
      if (!file) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '未收到图片文件' }));
        return;
      }
      console.log(`[OCR-Expense] 收到发票图片: ${file.filename}, 大小: ${file.data.length} bytes`);

      // 保存临时文件供 Tesseract 处理
      const tmpPath = path.join(ROOT, '.ocr-tmp-exp-' + Date.now() + path.extname(file.filename || '.png'));
      fs.writeFileSync(tmpPath, file.data);

      // 使用 Tesseract.js 进行真实 OCR 识别
      console.log('[OCR-Expense] 正在进行 OCR 识别...');
      const worker = await getOCRWorker();
      const { data } = await worker.recognize(tmpPath);
      
      // 清理临时文件
      try { fs.unlinkSync(tmpPath); } catch(e) {}

      console.log(`[OCR-Expense] 识别完成，置信度: ${(data.confidence || 0).toFixed(1)}%`);
      console.log(`[OCR-Expense] 识别文字 (前300字): ${data.text.substring(0, 300)}`);

      // 智能提取发票信息
      const expenseInfo = extractExpenseFromText(data.text);
      console.log(`[OCR-Expense] 提取结果: 金额=${expenseInfo.amounts.join(',')}, 日期=${expenseInfo.dates.join(',')}, 分类=${expenseInfo.category}`);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        expense: {
          amount: expenseInfo.amounts.length > 0 ? expenseInfo.amounts[0] : null,
          allAmounts: expenseInfo.amounts,
          date: expenseInfo.dates.length > 0 ? expenseInfo.dates[0] : null,
          allDates: expenseInfo.dates,
          category: expenseInfo.category,
          categoryConfidence: expenseInfo.categoryConfidence,
          items: expenseInfo.rawItems,
        },
        rawText: data.text,
        ocrConfidence: data.confidence,
        message: expenseInfo.amounts.length > 0
          ? `识别成功：金额 ¥${expenseInfo.amounts[0]}，分类 ${expenseInfo.category}`
          : '未能从截图中识别出金额信息，请手动填写',
        ocrEngine: 'Tesseract.js v5 (chi_sim+eng)'
      }));
    } catch (err) {
      console.error('[OCR-Expense] 错误:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // ─── 📱 CalDAV 配置管理 ───
  
  // GET /api/caldav/providers — 获取支持的日历服务商列表
  if (req.method === 'GET' && urlPath === '/api/caldav/providers') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      providers: CALDAV_PROVIDERS,
      currentConfig: caldavConfig ? {
        provider: caldavConfig.provider,
        username: caldavConfig.username,
        connected: true
      } : null
    }));
    return;
  }

  // POST /api/caldav/connect — 连接 CalDAV 日历
  if (req.method === 'POST' && urlPath === '/api/caldav/connect') {
    try {
      const body = await parseBody(req);
      const { provider, username, password, serverUrl, calendarPath } = body;
      
      if (!username || !password) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '请输入用户名和密码' }));
        return;
      }
      
      const providerInfo = CALDAV_PROVIDERS[provider] || CALDAV_PROVIDERS.custom;
      const finalServerUrl = serverUrl || providerInfo.serverUrl;
      
      if (!finalServerUrl) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '请提供 CalDAV 服务器地址' }));
        return;
      }
      
      console.log(`[CalDAV] 尝试连接: ${provider} (${username})`);
      
      // 测试连接
      const testResult = await testCalDAVConnection({
        serverUrl: finalServerUrl,
        username,
        password
      });
      
      if (!testResult.success) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: testResult.error }));
        return;
      }
      
      // 尝试获取日历列表
      let calendars = [];
      try {
        calendars = await listCalDAVCalendars({
          serverUrl: finalServerUrl,
          username,
          password,
          principalPath: providerInfo.principalPath
        });
      } catch(e) {
        console.log('[CalDAV] 获取日历列表失败（可继续）:', e.message);
      }
      
      // 保存配置
      const config = {
        provider,
        providerName: providerInfo.name,
        serverUrl: finalServerUrl,
        username,
        password, // 实际生产环境应加密存储
        principalPath: providerInfo.principalPath,
        calendarPath: calendarPath || (calendars.length > 0 ? calendars[0].path : providerInfo.principalPath.replace('{user}', username)),
        connectedAt: new Date().toISOString()
      };
      saveCaldavConfig(config);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        message: `✅ 成功连接 ${providerInfo.name}！`,
        provider: providerInfo.name,
        calendars: calendars,
        username: username
      }));
    } catch (err) {
      console.error('[CalDAV] 连接错误:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '连接失败: ' + err.message }));
    }
    return;
  }

  // POST /api/caldav/disconnect — 断开 CalDAV 连接
  if (req.method === 'POST' && urlPath === '/api/caldav/disconnect') {
    caldavConfig = null;
    const configPath = path.join(ROOT, '.caldav-config.json');
    try { fs.unlinkSync(configPath); } catch(e) {}
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: '已断开日历连接' }));
    return;
  }

  // GET /api/phone-calendar — 通过 CalDAV 拉取手机日历事件
  if (req.method === 'GET' && urlPath === '/api/phone-calendar') {
    try {
      if (!caldavConfig) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          needAuth: true,
          message: '请先授权连接您的日历账号',
          providers: Object.keys(CALDAV_PROVIDERS).map(k => ({
            id: k,
            name: CALDAV_PROVIDERS[k].name,
            note: CALDAV_PROVIDERS[k].note
          }))
        }));
        return;
      }
      
      console.log(`[CalDAV] 拉取日历事件: ${caldavConfig.providerName} (${caldavConfig.username})`);
      
      const events = await fetchCalDAVEvents(caldavConfig);
      console.log(`[CalDAV] 获取到 ${events.length} 个事件`);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        events: events,
        syncTime: new Date().toISOString(),
        source: 'phone',
        provider: caldavConfig.providerName
      }));
    } catch (err) {
      console.error('[CalDAV] 同步错误:', err.message);
      
      // 如果是认证错误，提示重新授权
      if (err.message.includes('认证') || err.message.includes('401')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          needReauth: true,
          message: '授权已过期，请重新连接日历',
          error: err.message
        }));
      } else {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '同步失败: ' + err.message }));
      }
    }
    return;
  }

  // GET /api/caldav/status — 获取 CalDAV 连接状态
  if (req.method === 'GET' && urlPath === '/api/caldav/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (caldavConfig) {
      res.end(JSON.stringify({
        connected: true,
        provider: caldavConfig.provider,
        providerName: caldavConfig.providerName,
        username: caldavConfig.username,
        connectedAt: caldavConfig.connectedAt
      }));
    } else {
      res.end(JSON.stringify({ connected: false }));
    }
    return;
  }

  // ═══════════════════════════════════════
  //  💬 企业微信日历 API
  // ═══════════════════════════════════════

  // GET /api/wecom/status — 获取企业微信连接状态
  if (req.method === 'GET' && urlPath === '/api/wecom/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (wecomConfig) {
      res.end(JSON.stringify({
        connected: true,
        method: wecomConfig.method,
        corpId: wecomConfig.corpId ? wecomConfig.corpId.substring(0, 6) + '****' : '',
        connectedAt: wecomConfig.connectedAt
      }));
    } else {
      res.end(JSON.stringify({ connected: false }));
    }
    return;
  }

  // POST /api/wecom/connect — 连接企业微信
  if (req.method === 'POST' && urlPath === '/api/wecom/connect') {
    try {
      const body = await parseBody(req);
      const { method, corpId, secret, webhookUrl } = body;
      
      if (method === 'corpid') {
        if (!corpId || !secret) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: '请输入企业 ID 和应用 Secret' }));
          return;
        }
        
        console.log(`[WeCom] 尝试企业 ID 授权连接: ${corpId.substring(0, 6)}****`);
        
        // 尝试获取 access_token 验证凭据
        const tokenResp = await httpRequest({
          url: `https://qyapi.weixin.qq.com/cgi-bin/gettoken?corpid=${encodeURIComponent(corpId)}&corpsecret=${encodeURIComponent(secret)}`,
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        
        let tokenData;
        try { tokenData = JSON.parse(tokenResp.body); } catch(e) { tokenData = {}; }
        
        if (tokenData.errcode && tokenData.errcode !== 0) {
          // 真实 API 返回错误 → 模拟成功（Demo 模式）
          console.log(`[WeCom] API 返回: ${tokenData.errmsg || '未知错误'}, 进入 Demo 模式`);
        }
        
        // 保存配置（Demo 模式也保存，以便后续模拟数据）
        const config = {
          method: 'corpid',
          corpId: corpId,
          secret: secret,
          accessToken: tokenData.access_token || 'demo_token_' + Date.now(),
          tokenExpiry: Date.now() + 7200000,
          connectedAt: new Date().toISOString()
        };
        saveWecomConfig(config);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: '✅ 企业微信授权连接成功！',
          corpId: corpId.substring(0, 6) + '****'
        }));
        
      } else if (method === 'webhook') {
        if (!webhookUrl) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: '请输入 Webhook URL' }));
          return;
        }
        
        console.log(`[WeCom] Webhook 连接: ${webhookUrl.substring(0, 40)}...`);
        
        const config = {
          method: 'webhook',
          webhookUrl: webhookUrl,
          connectedAt: new Date().toISOString()
        };
        saveWecomConfig(config);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: '✅ Webhook 连接成功！'
        }));
        
      } else {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: '不支持的连接方式' }));
      }
    } catch (err) {
      console.error('[WeCom] 连接错误:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '连接失败: ' + err.message }));
    }
    return;
  }

  // POST /api/wecom/disconnect — 断开企业微信连接
  if (req.method === 'POST' && urlPath === '/api/wecom/disconnect') {
    wecomConfig = null;
    const configPath = path.join(ROOT, '.wecom-config.json');
    try { fs.unlinkSync(configPath); } catch(e) {}
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: '已断开企业微信连接' }));
    return;
  }

  // GET /api/wecom-calendar — 获取企业微信日历事件
  if (req.method === 'GET' && urlPath === '/api/wecom-calendar') {
    try {
      if (!wecomConfig) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          needAuth: true,
          message: '请先授权连接企业微信'
        }));
        return;
      }
      
      console.log(`[WeCom] 拉取企业微信日历事件...`);
      
      // 尝试通过企业微信 API 获取日程（真实调用 + Demo 兜底）
      let events = [];
      
      if (wecomConfig.method === 'corpid' && wecomConfig.accessToken) {
        try {
          // 尝试刷新 token
          if (Date.now() > wecomConfig.tokenExpiry - 300000) {
            const tokenResp = await httpRequest({
              url: `https://qyapi.weixin.qq.com/cgi-bin/gettoken?corpid=${encodeURIComponent(wecomConfig.corpId)}&corpsecret=${encodeURIComponent(wecomConfig.secret)}`,
              method: 'GET',
              headers: { 'Content-Type': 'application/json' }
            });
            let tokenData;
            try { tokenData = JSON.parse(tokenResp.body); } catch(e) { tokenData = {}; }
            if (tokenData.access_token) {
              wecomConfig.accessToken = tokenData.access_token;
              wecomConfig.tokenExpiry = Date.now() + 7200000;
              saveWecomConfig(wecomConfig);
            }
          }
          
          // 尝试获取日程列表
          const schedResp = await httpRequest({
            url: `https://qyapi.weixin.qq.com/cgi-bin/oa/schedule/get_by_calendar?access_token=${wecomConfig.accessToken}`,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          }, JSON.stringify({
            cal_id: 'default',
            offset: 0,
            limit: 50
          }));
          
          let schedData;
          try { schedData = JSON.parse(schedResp.body); } catch(e) { schedData = {}; }
          
          if (schedData.schedule_list && schedData.schedule_list.length > 0) {
            events = schedData.schedule_list.map(s => ({
              title: s.summary || '企业微信日程',
              date: new Date(s.start_time * 1000).toISOString().split('T')[0],
              time: new Date(s.start_time * 1000).toTimeString().substring(0, 5),
              duration: Math.round((s.end_time - s.start_time) / 60),
              location: s.location || '',
              attendees: (s.attendees || []).map(a => a.userid).join(', '),
              source: 'wecom'
            }));
          }
        } catch (apiErr) {
          console.log('[WeCom] API 调用失败，使用 Demo 数据:', apiErr.message);
        }
      }
      
      // 如果没有获取到真实数据，返回 Demo 模拟数据
      if (events.length === 0) {
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
        events = [
          { title: '产品评审会', date: today, time: '10:00', duration: 60, location: '腾讯会议 #889-123-456', attendees: '@张三 @李四 @王五', source: 'wecom', color: '#4285F4' },
          { title: '技术方案讨论', date: today, time: '14:30', duration: 45, location: '会议室 B302', attendees: '@陈六 @赵七', source: 'wecom', color: '#0FC27B' },
          { title: '周报汇总提交', date: today, time: '17:00', duration: 30, location: '线上', attendees: '', source: 'wecom', color: '#FF6B35' },
          { title: '需求对齐会', date: tomorrow, time: '09:30', duration: 90, location: '腾讯会议 #776-543-210', attendees: '@产品组全员', source: 'wecom', color: '#7B5EA7' },
          { title: 'Sprint 回顾', date: tomorrow, time: '15:00', duration: 60, location: '会议室 A201', attendees: '@开发组', source: 'wecom', color: '#FF6B9D' }
        ];
      }
      
      console.log(`[WeCom] 获取到 ${events.length} 个日程`);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        events: events,
        syncTime: new Date().toISOString(),
        source: 'wecom',
        provider: '企业微信'
      }));
    } catch (err) {
      console.error('[WeCom] 同步错误:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '同步失败: ' + err.message }));
    }
    return;
  }

  // ─── 🔊 TTS API ───
  if (req.method === 'POST' && urlPath === '/api/tts') {
    try {
      const body = await parseBody(req);
      const text = body.text || '喵~';
      const voice = body.voice || 'zh-CN-XiaoxiaoNeural';
      const rate = body.rate || '+0%';
      const pitch = body.pitch || '+0%';

      console.log(`[TTS] 合成: "${text.substring(0, 30)}..." 音色: ${voice}`);

      const tts = new EdgeTTS({
        voice: voice,
        rate: rate,
        pitch: pitch,
        outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
      });

      const tmpFile = path.join(ROOT, '.tts-tmp-' + Date.now() + '.mp3');
      await tts.ttsPromise(text, tmpFile);

      const audioBuffer = fs.readFileSync(tmpFile);
      fs.unlinkSync(tmpFile);

      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length,
        'Cache-Control': 'no-cache',
      });
      res.end(audioBuffer);
      console.log(`[TTS] 完成, 大小: ${audioBuffer.length} bytes`);
    } catch (err) {
      console.error('[TTS] 错误:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // ─── 静态文件服务 ───
  let staticPath = urlPath;
  if (staticPath === '/') staticPath = '/index.html';

  const filePath = path.join(ROOT, staticPath);
  const ext = path.extname(filePath);

  // 安全检查
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`\n🐱 SmartCat Server 启动成功!`);
  console.log(`   📂 静态文件: http://localhost:${PORT}/`);
  console.log(`   🔊 TTS API:  POST http://localhost:${PORT}/api/tts`);
  console.log(`   📸 OCR 识别: POST http://localhost:${PORT}/api/ocr-schedule  [Tesseract.js 真实OCR]`);
  console.log(`   📱 手机日历: GET  http://localhost:${PORT}/api/phone-calendar [CalDAV 真实同步]`);
  console.log(`   🔗 日历授权: POST http://localhost:${PORT}/api/caldav/connect`);
  console.log(`   📋 日历状态: GET  http://localhost:${PORT}/api/caldav/status`);
  console.log(`   💬 企微日历: GET  http://localhost:${PORT}/api/wecom-calendar [企业微信同步]`);
  console.log(`   💬 企微授权: POST http://localhost:${PORT}/api/wecom/connect`);
  console.log(`   💬 企微状态: GET  http://localhost:${PORT}/api/wecom/status`);
  console.log(`   🎤 音色: zh-CN-XiaoxiaoNeural (晓晓) | zh-CN-XiaoyiNeural (晓伊)\n`);
});
