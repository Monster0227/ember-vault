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

function roomSentence(hit) {
  if (!hit) return '';
  const where = hit.buildingName + ' ' + hit.number;
  if (!hit.known) {
    return where + ' 不在这份二教平面图的编号里，只到这栋楼的入口。';
  }
  const assumed = hit.assumed ? '一教、三教内部先按二教估计。' : '';
  return where + ' 在 ' + hit.floor + ' 楼' + hit.side + '，' + hit.near + '。南侧朝一食堂和宿舍。' + assumed;
}

  AG.Rooms = { locateRoom, roomSentence, teachingRooms };
})(window.AG = window.AG || {});
