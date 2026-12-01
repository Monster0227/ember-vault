(function (AG) {
  'use strict';
// 教室相对楼梯的位置来自「临港二教平面图」。
// 图上的票箱、志愿者不使用。一教、三教没有另附平面图，内部排列先按二教估计。
// 图的上方标着一食堂和宿舍楼。校园里这两处在二教南边，所以上方当作南侧。

const missing = new Set(['205', '306', '405', '505']);

function row(list, floor, side, stair) {
  return list.map((number, index) => [
    number,
    {
      floor,
      side,
      stair,
      near: index === 0 ? '靠近楼梯口' + stair : '与楼梯口' + stair + '隔着' + index + '间',
    },
  ]);
}

const entries = [
  ['101', { floor: 1, side: '南侧西端', stair: 1, near: '靠近楼梯口1，在102靠食堂的一侧' }],
  ...row(['102', '103', '104', '105'], 1, '南侧', 1),
  ['106', { floor: 1, side: '中部', stair: 1, near: '离开时走楼梯口1，不走东侧楼梯' }],
  ...row(['107', '108', '109'], 1, '东侧', 2),
  ...row(['112', '111', '110'], 1, '北侧', 4),
  ...row(['201', '202', '203', '204'], 2, '南侧', 1),
  ...row(['206', '207', '208'], 2, '东侧', 2),
  ...row(['211', '210', '209'], 2, '北侧', 4),
  ['301', { floor: 3, side: '楼梯口1旁', stair: 1, near: '靠近楼梯口1，图上注明非学部教室' }],
  ...row(['302', '303', '304', '305'], 3, '南侧', 1),
  ...row(['307', '308', '309'], 3, '东侧', 2),
  ...row(['312', '311', '310'], 3, '北侧', 4),
  ...row(['401', '402', '403', '404'], 4, '南侧', 1),
  ...row(['406', '407', '408'], 4, '东侧', 2),
  ...row(['411', '410', '409'], 4, '北侧', 4),
  ...row(['501', '502', '503', '504'], 5, '南侧', 1),
  ...row(['506', '507', '508'], 5, '东侧', 2),
  ...row(['511', '510', '509'], 5, '北侧', 4),
];

const teachingRooms = Object.fromEntries(entries);

const buildingName = { A1: '一教', A2: '二教', A3: '三教' };

function locateRoom(text) {
  const compact = String(text || '').replace(/\s+/g, '');
  const building = /三教|3教|A3/i.test(compact)
    ? 'A3'
    : /一教|1教|A1/i.test(compact)
      ? 'A1'
      : /二教|2教|A2/i.test(compact)
        ? 'A2'
        : null;
  const found = compact.match(/([1-5]\d{2})/);
  if (!building || !found) return null;
  const number = found[1];
  const known = teachingRooms[number];
  return {
    building,
    buildingName: buildingName[building],
    number,
    assumed: building !== 'A2',
    known: !!known,
    missing: missing.has(number),
    ...(known || {}),
  };
}

function sideKey(side) {
  if (side.startsWith('南') || side.startsWith('楼梯口1')) return 'south';
  if (side.startsWith('东')) return 'east';
  if (side.startsWith('北')) return 'north';
  return 'middle';
}

function alongSide(info) {
  if (info.near.startsWith('靠近')) return 0;
  const gap = info.near.match(/隔着(\d+)间/);
  return gap ? Number(gap[1]) : 50;
}

function floorNumbers(floor) {
  const groups = { south: [], east: [], north: [], middle: [] };
  for (const [number, info] of Object.entries(teachingRooms)) {
    if (info.floor !== floor) continue;
    groups[sideKey(info.side)].push({ number, order: alongSide(info) });
  }
  for (const key of Object.keys(groups)) {
    groups[key] = groups[key].sort((a, b) => a.order - b.order).map((item) => item.number);
  }
  return groups;
}

function labelFloor(rooms, floor) {
  const groups = floorNumbers(floor);
  const teach = rooms.filter((room) =>
    ['class', 'aud', 'study', 'meeting', 'lab', 'office'].includes(room.kind)
  );
  const rows = [...new Set(teach.map((room) => room.row))].sort((a, b) => a - b);
  if (!rows.length) return 0;
  const southRow = rows[0];
  const northRow = rows[rows.length - 1];
  const south = teach.filter((room) => room.row === southRow).sort((a, b) => a.x0 - b.x0);
  const north =
    northRow === southRow ? [] : teach.filter((room) => room.row === northRow).sort((a, b) => a.x0 - b.x0);
  const middle = teach
    .filter((room) => room.row !== southRow && room.row !== northRow)
    .sort((a, b) => a.z0 - b.z0 || a.x0 - b.x0);
  let count = 0;
  function stamp(list, numbers) {
    const free = list.filter((room) => !room.roomNumber);
    const n = Math.min(free.length, numbers.length);
    for (let i = 0; i < n; i++) {
      free[i].name = numbers[i];
      free[i].roomNumber = numbers[i];
      count++;
    }
  }
  function stampEast(list, numbers) {
    const free = list.filter((room) => !room.roomNumber);
    const n = Math.min(free.length, numbers.length);
    for (let i = 0; i < n; i++) {
      const room = free[free.length - 1 - i];
      room.name = numbers[i];
      room.roomNumber = numbers[i];
      count++;
    }
  }
  stamp(south, [...groups.south, ...groups.middle]);
  stamp(north, groups.north);
  if (middle.length) stamp(middle, groups.east);
  else stampEast(south, groups.east);
  return count;
}

function roomSentence(hit) {
  if (!hit) return '';
  const where = hit.buildingName + ' ' + hit.number;
  if (!hit.known) {
    return where + ' 不在这份二教平面图的编号里，只到这栋楼的入口。';
  }
  const assumed = hit.assumed ? '一教、三教内部先按二教估计。' : '';
  return where + ' 在 ' + hit.floor + ' 楼' + hit.side + '，' + hit.near + '。南侧朝一食堂和宿舍。' + assumed;
}

  AG.Rooms = { locateRoom, roomSentence, teachingRooms, labelFloor, floorNumbers };
})(window.AG = window.AG || {});
