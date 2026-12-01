(function (AG) {
  'use strict';
// 课表节次、教学周和示例课程与「上电日常」一致。
// 楼的相对位置按临港校区公开平面图示意，用来判断课间，不是测绘。

const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

const slots = [
  ['08:20', '09:05'],
  ['09:10', '09:55'],
  ['10:10', '10:55'],
  ['11:00', '11:45'],
  ['11:50', '12:30'],
  ['13:20', '14:05'],
  ['14:10', '14:55'],
  ['15:10', '15:55'],
  ['16:00', '16:45'],
  ['16:50', '17:30'],
  ['18:15', '19:00'],
  ['19:05', '19:50'],
  ['19:55', '20:35'],
];

// 坐标取自临港导览平面图的楼位。1 个图上单位大约按 1.05 米估算。
const METERS_PER_UNIT = 1.05;
const METERS_PER_MINUTE = 70;
const BRIDGES = [
  { x: 635, y: 189 },
  { x: 620, y: 270 },
  { x: 595, y: 354 },
  { x: 570, y: 430 },
  { x: 551, y: 480 },
];

const places = [
  { id: 'A0', name: '图文信息中心', x: 483, y: 297 },
  { id: 'A1', name: '一号公共教学楼', x: 395, y: 375 },
  { id: 'A2', name: '二号公共教学楼', x: 456, y: 375 },
  { id: 'A3', name: '三号公共教学楼', x: 528, y: 375 },
  { id: 'A6', name: '能机学院楼', x: 455, y: 227 },
  { id: 'A7', name: '学术交流及学生事务中心', x: 519, y: 229 },
  { id: 'A8', name: '二号食堂', x: 579, y: 234 },
  { id: 'A9', name: '电力科技大楼', x: 392, y: 270 },
  { id: 'B1', name: '经外楼', x: 767, y: 251 },
  { id: 'B2', name: '数理楼', x: 767, y: 348 },
  { id: 'B3', name: '电计楼', x: 688, y: 355 },
  { id: 'B4', name: '学生活动中心', x: 633, y: 350 },
  { id: 'B5', name: '环化楼', x: 767, y: 176 },
  { id: 'B6', name: '留学生及教师公寓', x: 693, y: 156 },
  { id: 'C12', name: '十号学生公寓西楼', x: 574, y: 94 },
  { id: 'C13', name: '十号学生公寓东楼', x: 620, y: 94 },
  { id: 'C1', name: '一号学生公寓', x: 393, y: 466 },
  { id: 'C2', name: '二号学生公寓', x: 452, y: 466 },
  { id: 'C3', name: '三号学生公寓', x: 422, y: 511 },
  { id: 'C4', name: '四号学生公寓', x: 504, y: 511 },
  { id: 'C5', name: '五号学生公寓', x: 584, y: 511 },
  { id: 'C6', name: '六号学生公寓', x: 634, y: 511 },
  { id: 'C7', name: '七号学生公寓', x: 677, y: 511 },
  { id: 'C8', name: '八号学生公寓', x: 629, y: 466 },
  { id: 'C9', name: '九号学生公寓', x: 672, y: 466 },
  { id: 'C10', name: '一号食堂', x: 511, y: 465 },
  { id: 'C11', name: '卫生所', x: 588, y: 470 },
  { id: 'Z1', name: '一站式学生社区', x: 609, y: 511 },
  { id: 'D2', name: '综合体育馆', x: 288, y: 497 },
  { id: 'D3', name: '田径场', x: 325, y: 414 },
  { id: 'E1', name: '建设指挥部', x: 190, y: 384 },
  { id: 'E2', name: '创新创业工程训练中心', x: 163, y: 330 },
  { id: 'E3', name: '能源中心、动力馆', x: 192, y: 275 },
  { id: 'EXP2', name: '二号门快递站', x: 704, y: 449 },
  { id: 'G1', name: '一号门', x: 831, y: 301 },
  { id: 'G2', name: '二号门', x: 723, y: 528 },
  { id: 'G3', name: '三号门', x: 355, y: 528 },
  { id: 'G8', name: '八号门', x: 484, y: 74 },
];

const byId = Object.fromEntries(places.map((place) => [place.id, place]));

const placeRules = [
  [/快递|EXP2/i, 'EXP2'],
  [/十号(?:学生公寓)?西|十号西|C12/i, 'C12'],
  [/十号(?:学生公寓)?东|十号东|C13/i, 'C13'],
  [/十号/, 'C12'],
  [/一号门|G1/i, 'G1'],
  [/二号门|G2/i, 'G2'],
  [/三号门|G3/i, 'G3'],
  [/八号门|G8/i, 'G8'],
  [/一号?食堂|一食堂|C10/i, 'C10'],
  [/二号?食堂|二食堂|A8/i, 'A8'],
  [/卫生所|校医院|C11/i, 'C11'],
  [/一站式|学生社区|Z1/i, 'Z1'],
  [/体育场|田径场|看台|D3/i, 'D3'],
  [/体育馆|D2/i, 'D2'],
  [/创新创业|工程训练|双创|E2/i, 'E2'],
  [/能源中心|动力馆|E3/i, 'E3'],
  [/指挥部|E1/i, 'E1'],
  [/电力科技|科技楼|A9/i, 'A9'],
  [/图文|图书馆|A0/i, 'A0'],
  [/数理|B2/i, 'B2'],
  [/电计|电信|计算机学院|计科|B3/i, 'B3'],
  [/能机|能源与机械|A6/i, 'A6'],
  [/学术交流|学生事务|A7/i, 'A7'],
  [/经外|经管|外语学院|国交|B1/i, 'B1'],
  [/环化|环境与化学|B5/i, 'B5'],
  [/留学生|教师公寓|教师宿舍|B6/i, 'B6'],
  [/学生活动|活动中心|B4/i, 'B4'],
  [/一号?公共教学楼|一教|1教|A1/i, 'A1'],
  [/二号?公共教学楼|二教|2教|A2/i, 'A2'],
  [/三号?公共教学楼|三教|3教|A3/i, 'A3'],
  [/正门|校门/, 'G1'],
];

function building(id) {
  return byId[id] || null;
}

function riverX(y) {
  const samples = [];
  function quad(a, c, b, steps) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      samples.push({
        x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
      });
    }
  }
  quad({ x: 694, y: -35 }, { x: 654, y: 134 }, { x: 624, y: 232 }, 6);
  quad({ x: 624, y: 232 }, { x: 592, y: 345 }, { x: 567, y: 426 }, 6);
  samples.push({ x: 509, y: 681 });
  let best = samples[0];
  for (let i = 1; i < samples.length; i++) {
    const p = samples[i - 1];
    const q = samples[i];
    if ((y - p.y) * (y - q.y) <= 0 && p.y !== q.y) {
      const t = (y - p.y) / (q.y - p.y);
      return p.x + (q.x - p.x) * t;
    }
    if (Math.abs(q.y - y) < Math.abs(best.y - y)) best = q;
  }
  return best.x;
}

function sameBank(a, b) {
  return a.x < riverX(a.y) === b.x < riverX(b.y);
}

function parsePlace(text) {
  const raw = String(text || '').replace(/\s+/g, '');
  if (!raw) return null;
  for (const [rule, id] of placeRules) if (rule.test(raw)) return id;
  const numerals = { 一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9' };
  const dorm = raw.match(/([一二三四五六七八九1-9])号(?:学生)?公寓/);
  if (dorm) return 'C' + (numerals[dorm[1]] || dorm[1]);
  const code = raw.match(/\bC([1-9])\b/i);
  if (code && code[1] !== '10' && code[1] !== '11') return 'C' + code[1];
  return null;
}

function hypot(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function route(fromId, toId) {
  const a = byId[fromId];
  const b = byId[toId];
  if (!a || !b || fromId === toId) return [a];
  if (sameBank(a, b)) return [a, b];
  const bridge = BRIDGES.slice().sort(
    (p, q) => hypot(a, p) + hypot(p, b) - (hypot(a, q) + hypot(q, b))
  )[0];
  return [a, bridge, b];
}

function walkMinutes(fromId, toId) {
  if (fromId === toId) return 0;
  const points = route(fromId, toId);
  let units = 0;
  for (let i = 1; i < points.length; i++) units += hypot(points[i - 1], points[i]);
  if (points.length === 2) units *= 1.18;
  return Math.max(2, Math.round((units * METERS_PER_UNIT) / METERS_PER_MINUTE + 1));
}

function judge(walkMin, breakMin) {
  if (walkMin === 0) {
    return { code: 'same', text: '两节课在同一栋楼，下课后直接去教室。' };
  }
  if (breakMin == null || Number.isNaN(breakMin)) {
    return { code: 'place', text: `步行大约 ${walkMin} 分钟。` };
  }
  const margin = breakMin - walkMin;
  if (margin >= 5) {
    return {
      code: 'ok',
      margin,
      text: `来得及。课间 ${breakMin} 分钟，步行大约 ${walkMin} 分钟，还剩约 ${margin} 分钟。`,
    };
  }
  if (margin >= 0) {
    return {
      code: 'tight',
      margin,
      text: `刚好赶上。课间 ${breakMin} 分钟，步行大约 ${walkMin} 分钟。下课后直接走，别在教室停留。`,
    };
  }
  return {
    code: 'early',
    margin,
    text: `提前走。课间只有 ${breakMin} 分钟，步行大约 ${walkMin} 分钟，差约 ${-margin} 分钟。上一节结束前就出门。`,
  };
}

function clockMinutes(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

function periodSpan(first, last) {
  return `${slots[first - 1][0]}–${slots[last - 1][1]}`;
}

function breakMinutes(previous, next) {
  if (!previous || !next) return null;
  return clockMinutes(slots[next.first - 1][0]) - clockMinutes(slots[previous.last - 1][1]);
}

function chinaParts(time = Date.now()) {
  const iso = new Date(+new Date(time) + 28800000).toISOString();
  return { key: iso.slice(0, 10), hm: iso.slice(11, 16) };
}

function dayIndex(key) {
  return (new Date(key + 'T12:00:00Z').getUTCDay() + 6) % 7;
}

function weekOf(key, term) {
  return 1 + Math.floor((Date.parse(key) - Date.parse(term)) / 604800000);
}

function onDay(course, key, term) {
  const week = weekOf(key, term);
  return (
    course.day === dayIndex(key) &&
    week >= course.firstWeek &&
    week <= course.lastWeek &&
    (course.parity === 'all' || (course.parity === 'odd') === (week % 2 === 1))
  );
}

function demoCourses() {
  return [
    ['体育（高尔夫）', '体育场', 0, 3, 4],
    ['普通化学 B', '二教 206', 0, 6, 7],
    ['机械设计基础', '二教 206', 1, 1, 2],
    ['物理实验 A', '数理 B2 楼', 1, 3, 4],
    ['学术英语读写', '三教 105', 2, 6, 7],
    ['思想政治理论', '二教 101', 2, 3, 5],
    ['工程热力学 B', '三教 106', 3, 3, 5],
    ['电工与电子学', '一教 203', 3, 6, 7],
    ['概率论与数理统计', '二教 206', 4, 1, 2],
    ['大学物理 B', '二教 201', 4, 3, 5],
  ].map(([name, room, day, first, last], index) => ({
    id: 'demo-' + index,
    name,
    room,
    day,
    first,
    last,
    firstWeek: 1,
    lastWeek: 20,
    parity: 'all',
  }));
}

function coursesOn(courses, key, term) {
  return courses
    .filter((course) => onDay(course, key, term))
    .slice()
    .sort((a, b) => a.first - b.first || a.last - b.last);
}

function pairAround(courses, key, hm, term) {
  const today = coursesOn(courses, key, term);
  const now = clockMinutes(hm);
  const upcoming = today.findIndex((course) => clockMinutes(slots[course.first - 1][0]) > now);
  if (upcoming === 0) return { today, previous: null, next: today[0], current: null };
  if (upcoming > 0) {
    const previous = today[upcoming - 1];
    const inPrevious = clockMinutes(slots[previous.last - 1][1]) > now;
    return { today, previous, next: today[upcoming], current: inPrevious ? previous : null };
  }
  const current =
    today.filter((course) => clockMinutes(slots[course.last - 1][1]) > now).pop() || null;
  return { today, previous: current, next: null, current };
}

const dayNames = { 周一: 0, 周二: 1, 周三: 2, 周四: 3, 周五: 4, 周六: 5, 周日: 6, 周天: 6 };

function parseCourseLine(line, index) {
  const text = line.trim();
  if (!text || text.startsWith('#') || text.startsWith('例')) return null;
  const day = text.match(/周[一二三四五六日天]/);
  const span = text.match(/(\d{1,2})\s*[-~到至]\s*(\d{1,2})/);
  if (!day || !span) return null;
  const first = Number(span[1]);
  const last = Number(span[2]);
  if (first < 1 || last > 13 || first > last) return null;
  let body = text.replace(day[0], ' ').replace(span[0], ' ').replace(/\s+/g, ' ').trim();
  const roomMatch = body.match(
    /(\S*(?:教|楼|食堂|体育场|体育馆|图文|图书馆|公寓|学院|中心|卫生所|动力馆|校门|南门|东门)\S*)$/
  );
  const room = roomMatch ? roomMatch[1] : body.split(' ').slice(-1)[0];
  const name = body.slice(0, body.length - room.length).trim() || '未命名课程';
  return {
    id: 'line-' + index,
    name,
    room,
    day: dayNames[day[0]],
    first,
    last,
    firstWeek: 1,
    lastWeek: 20,
    parity: 'all',
  };
}

function parseCourseList(text) {
  return text
    .split(/\n+/)
    .map((line, index) => parseCourseLine(line, index))
    .filter(Boolean);
}


  const storageKey = 'suep-break-courses';
  const term = '2026-09-14';
  const $ = (id) => document.getElementById(id);
  let courses = load();
  let manual = false;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (e) {}
    return demoCourses();
  }
  function save() { localStorage.setItem(storageKey, JSON.stringify(courses)); }
  function option(place) {
    const node = document.createElement('option');
    node.value = place.id;
    node.textContent = place.name;
    return node;
  }
  function fill() {
    for (const id of ['breakFrom', 'breakTo']) {
      const select = $(id);
      const current = select.value;
      select.replaceChildren();
      for (const place of places) select.append(option(place));
      if (current) select.value = current;
    }
  }
  function autoGap(fromId, toId) {
    const { key } = chinaParts();
    const today = coursesOn(courses, key, term);
    let best = null;
    for (const previous of today) {
      if (parsePlace(previous.room) !== fromId) continue;
      for (const next of today) {
        if (next === previous || parsePlace(next.room) !== toId || next.first < previous.last) continue;
        const gap = breakMinutes(previous, next);
        if (gap != null && gap >= 0 && (best == null || gap < best)) best = gap;
      }
    }
    return best;
  }
  function renderToday() {
    const { key, hm } = chinaParts();
    const today = coursesOn(courses, key, term);
    const pair = pairAround(courses, key, hm, term);
    const week = weekOf(key, term);
    $('breakToday').textContent = today.length
      ? '第 ' + week + ' 教学周 · ' + weekdays[dayIndex(key)] + ' ' + key + ' · 现在 ' + hm
      : '第 ' + week + ' 教学周 · ' + weekdays[dayIndex(key)] + '没有课';
    const list = $('breakClasses');
    list.replaceChildren();
    for (const course of today) {
      const place = building(parsePlace(course.room));
      const item = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = course.name + ' · ' + course.room + ' · 第' + course.first + '–' + course.last + '节 ' + periodSpan(course.first, course.last);
      item.append(text);
      if (!place) {
        const miss = document.createElement('em');
        miss.textContent = '平面图上还没有这个地点';
        item.append(miss);
      }
      const from = document.createElement('button');
      from.type = 'button';
      from.textContent = '从这里';
      from.disabled = !place;
      from.addEventListener('click', () => setPlace('breakFrom', place && place.id, course.room));
      const to = document.createElement('button');
      to.type = 'button';
      to.textContent = '到这里';
      to.disabled = !place;
      to.addEventListener('click', () => setPlace('breakTo', place && place.id, course.room));
      item.append(from, to);
      if (pair.previous && pair.previous.id === course.id) item.classList.add('from');
      if (pair.next && pair.next.id === course.id) item.classList.add('to');
      list.append(item);
    }
    return pair;
  }
  function setPlace(id, value, room) {
    if (!value) return;
    const select = $(id);
    select.value = value;
    if (room) select.dataset.room = room;
    else delete select.dataset.room;
    manual = false;
    syncGap();
  }
  function syncGap() {
    if (manual) return;
    const gap = autoGap($('breakFrom').value, $('breakTo').value);
    if (gap != null) $('breakGap').value = String(gap);
  }
  function applyPair(pair) {
    const from = pair.previous ? parsePlace(pair.previous.room) : 'G1';
    const to = pair.next ? parsePlace(pair.next.room) : (pair.previous ? parsePlace(pair.previous.room) : 'A0');
    if (from) setPlace('breakFrom', from, pair.previous && pair.previous.room);
    if (to) setPlace('breakTo', to, pair.next && pair.next.room);
    manual = false;
    syncGap();
  }
  function roomLine(select) {
    if (!window.AG || !AG.Rooms) return '';
    return AG.Rooms.roomSentence(AG.Rooms.locateRoom(select.dataset.room || ''));
  }
  function show(text, code) {
    const node = $('breakResult');
    node.textContent = text;
    node.dataset.code = code || '';
  }
  function go() {
    const fromId = $('breakFrom').value;
    const toId = $('breakTo').value;
    const from = building(fromId);
    const to = building(toId);
    const gap = Number($('breakGap').value);
    const walk = walkMinutes(fromId, toId);
    const verdict = judge(walk, Number.isFinite(gap) ? gap : null);
    let text = '从' + from.name + '到' + to.name + '。' + verdict.text;
    const rooms = [roomLine($('breakFrom')), roomLine($('breakTo'))].filter(Boolean);
    if (rooms.length) text += rooms.join('');
    const info = window.AG && AG.World && AG.World.info;
    show(text, verdict.code);
    $('roomWhere').textContent = rooms.join('');
    if (info && Object.hasOwn(info, toId) && AG.UI && AG.UI.app && AG.UI.showInfo) {
      try {
        AG.UI.showInfo(toId);
        show(text + ' 镜头已落到这栋楼的入口。', verdict.code);
      } catch (e) {}
    } else if (toId.startsWith('G')) {
      show(text + ' 校门在平面图上，三维场景里用步行漫游从对应校门进入。', verdict.code);
    }
  }
  function boot() {
    fill();
    const pair = renderToday();
    applyPair(pair);
    $('breakGo').addEventListener('click', go);
    $('breakSample').addEventListener('click', () => {
      setPlace('breakFrom', 'A2', '二教206');
      setPlace('breakTo', 'B2', '');
      $('breakGap').value = '15';
      manual = true;
      go();
    });
    $('breakFrom').addEventListener('change', () => { delete $('breakFrom').dataset.room; manual = false; syncGap(); });
    $('breakTo').addEventListener('change', () => { delete $('breakTo').dataset.room; manual = false; syncGap(); });
    $('breakGap').addEventListener('input', () => { manual = true; });
    $('breakToggle').addEventListener('click', () => {
      const body = $('breakBody');
      const open = body.hidden;
      body.hidden = !open;
      $('breakToggle').textContent = open ? '收起' : '课间';
      $('breakToggle').setAttribute('aria-expanded', String(open));
    });
    $('breakApply').addEventListener('click', () => {
      const parsed = parseCourseList($('breakPaste').value);
      if (!parsed.length) {
        show('没读出课程。一行写成：课程名 教室 周几 开始节-结束节。', 'early');
        return;
      }
      courses = parsed;
      save();
      manual = false;
      applyPair(renderToday());
      show('已换上 ' + parsed.length + ' 门课。', 'ok');
    });
    $('breakReset').addEventListener('click', () => {
      courses = demoCourses();
      save();
      manual = false;
      applyPair(renderToday());
      show('已恢复上电日常里的示例课表。', 'ok');
    });
    if (location.hash === '#sample') $('breakSample').click();
  }
  const wait = setInterval(() => {
    if (!window.AG || !AG.UI || !AG.UI.app || !AG.UI.app.renderer || !AG.World || !AG.World.info || !AG.World.info.A2) return;
    clearInterval(wait);
    boot();
  }, 200);

})(window.AG = window.AG || {});
