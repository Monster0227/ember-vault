import test from 'node:test';
import assert from 'node:assert/strict';
import { locateRoom, roomSentence, labelFloor } from '../rooms.mjs';
import {
  parsePlace,
  walkMinutes,
  judge,
  breakMinutes,
  coursesOn,
  pairAround,
  demoCourses,
  parseCourseList,
  weekOf,
  dayIndex,
} from '../guide-core.mjs';

const term = '2026-09-14';

test('课表教室落到临港的楼', () => {
  assert.equal(parsePlace('二教 206'), 'A2');
  assert.equal(parsePlace('数理 B2 楼'), 'B2');
  assert.equal(parsePlace('体育场'), 'D3');
  assert.equal(parsePlace('三教105'), 'A3');
  assert.equal(parsePlace('一教 203'), 'A1');
  assert.equal(parsePlace('一号食堂'), 'C10');
  assert.equal(parsePlace('三号学生公寓'), 'C3');
  assert.equal(parsePlace('还没标的新实验室'), null);
});

test('过河比相邻教学楼更久，同一栋楼不用走', () => {
  assert.equal(walkMinutes('A2', 'A2'), 0);
  const nextDoor = walkMinutes('A1', 'A2');
  const across = walkMinutes('A2', 'B2');
  assert.ok(nextDoor >= 2 && nextDoor <= 5, String(nextDoor));
  assert.ok(across >= 6 && across <= 12, String(across));
  assert.ok(across > nextDoor);
});

test('周二示例：二教到数理，课间 15 分钟，来得及', () => {
  const key = '2026-12-01';
  assert.equal(dayIndex(key), 1);
  assert.equal(weekOf(key, term), 12);
  const today = coursesOn(demoCourses(), key, term);
  assert.deepEqual(
    today.map((course) => course.name),
    ['机械设计基础', '物理实验 A']
  );
  const gap = breakMinutes(today[0], today[1]);
  assert.equal(gap, 15);
  const walk = walkMinutes(parsePlace(today[0].room), parsePlace(today[1].room));
  assert.equal(judge(walk, gap).code, 'ok');
});

test('课间只有 5 分钟、要过河时提前走', () => {
  const walk = walkMinutes('A2', 'B2');
  assert.equal(judge(walk, 5).code, 'early');
  assert.equal(judge(0, 5).code, 'same');
});

test('上午 10:02 还在二教到数理的课间', () => {
  const pair = pairAround(demoCourses(), '2026-12-01', '10:02', term);
  assert.equal(pair.previous.room, '二教 206');
  assert.equal(pair.next.room, '数理 B2 楼');
  assert.equal(pair.current, null);
});

test('坐在第二节里，下一节就是数理', () => {
  const pair = pairAround(demoCourses(), '2026-12-01', '09:30', term);
  assert.equal(pair.current.name, '机械设计基础');
  assert.equal(pair.next.name, '物理实验 A');
});

test('二教 206 落到东侧楼梯口2，一教按同一排列估计', () => {
  const room = locateRoom('二教 206');
  assert.equal(room.building, 'A2');
  assert.equal(room.floor, 2);
  assert.equal(room.side, '东侧');
  assert.equal(room.stair, 2);
  assert.equal(room.assumed, false);
  assert.match(roomSentence(room), /靠近楼梯口2/);
  const same = locateRoom('一教206');
  assert.equal(same.assumed, true);
  assert.equal(same.stair, 2);
  assert.equal(locateRoom('二教211').stair, 4);
  assert.equal(locateRoom('二教201').side, '南侧');
  assert.equal(locateRoom('二教205').known, false);
});

test('二楼南侧从西往东编 201 起，206 留在东端', () => {
  const south = [0, 1, 2, 3, 4].map((i) => ({ name: '标准教室', kind: 'class', row: 0, x0: i * 8, z0: 0 }));
  const north = [0, 1, 2].map((i) => ({ name: '标准教室', kind: 'class', row: 1, x0: i * 8, z0: 20 }));
  labelFloor([...south, ...north], 2);
  assert.deepEqual(south.map((room) => room.roomNumber), ['201', '202', '203', '204', '206']);
  assert.deepEqual(north.map((room) => room.roomNumber), ['211', '210', '209']);
});

test('粘贴一行课表', () => {
  const [course] = parseCourseList('机械设计基础 二教206 周二 1-2');
  assert.equal(course.name, '机械设计基础');
  assert.equal(course.room, '二教206');
  assert.equal(course.day, 1);
  assert.equal(course.first, 1);
  assert.equal(course.last, 2);
  assert.equal(parsePlace(course.room), 'A2');
});
