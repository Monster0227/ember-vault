import test from 'node:test';
import assert from 'node:assert/strict';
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

test('粘贴一行课表', () => {
  const [course] = parseCourseList('机械设计基础 二教206 周二 1-2');
  assert.equal(course.name, '机械设计基础');
  assert.equal(course.room, '二教206');
  assert.equal(course.day, 1);
  assert.equal(course.first, 1);
  assert.equal(course.last, 2);
  assert.equal(parsePlace(course.room), 'A2');
});
