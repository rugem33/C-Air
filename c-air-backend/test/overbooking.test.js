const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { admin, stats } = require('./fake-oracle');

require('nodemailer').createTransport = () => ({ sendMail: async () => {} });
console.log = console.error = () => {};

const express = require('express');
const app = express().use(express.json())
  .use('/api/reserve', require('../src/routes/reserve'))
  .use('/api/cancel', require('../src/routes/cancel'));

const FLIGHT = { flightNo: 'F100', departureDateTime: '2025-06-01T08:00:00', seatClass: 'Economy' };
const cno = i => 'C' + String(i).padStart(3, '0');

let server, base;
before(() => new Promise(resolve => {
  server = app.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; resolve(); });
}));
after(() => server.close());

beforeEach(() => {
  admin.exec('DELETE FROM CANCEL; DELETE FROM RESERVE; DELETE FROM SEATS; DELETE FROM CUSTOMER');
  for (let i = 1; i <= 100; i++) admin.prepare('INSERT INTO CUSTOMER VALUES (?, ?, ?)').run(cno(i), 'N' + i, 'test@example.com');
});

const setSeats = n => admin.prepare('INSERT INTO SEATS VALUES (?, ?, ?, ?)').run('F100', '2025-06-01 08:00:00', 'Economy', n);
const seats = () => admin.prepare('SELECT NO_OF_SEATS AS N FROM SEATS').get().N;
const count = table => admin.prepare(`SELECT COUNT(*) AS N FROM ${table}`).get().N;
const post = async (path, body) => (await fetch(base + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...FLIGHT, ...body })
})).status;
const reserve = i => post('/api/reserve', { payment: 1000, cno: cno(i) });
const cancel = i => post('/api/cancel', { refund: 1000, cno: cno(i) });
const all = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i + 1)));
const times = (list, status) => list.filter(s => s === status).length;

test('좌석 5개에 100명이 동시에 예약하면 5명만 성공한다', async t => {
  setSeats(5);
  const result = await all(100, reserve);
  t.diagnostic(`성공 ${times(result, 200)}건, 예약 ${count('RESERVE')}건, 잔여석 ${seats()}`);
  assert.deepEqual([times(result, 200), times(result, 409), count('RESERVE'), seats()], [5, 95, 5, 0]);
});

test('잔여석이 0이면 예약을 거절하고 기록을 남기지 않는다', async () => {
  setSeats(0);
  assert.deepEqual([await reserve(1), count('RESERVE'), seats()], [409, 0, 0]);
});

test('같은 고객이 동시에 여러 번 예약해도 좌석은 하나만 줄어든다', async () => {
  setSeats(5);
  const result = await all(10, () => reserve(1));
  assert.deepEqual([times(result, 200), count('RESERVE'), seats()], [1, 1, 4]);
});

test('예약하지 않은 고객의 취소는 좌석을 늘리지 않는다', async t => {
  setSeats(0);
  const result = await all(10, cancel);
  t.diagnostic(`취소 성공 ${times(result, 200)}건, 잔여석 ${seats()}`);
  assert.deepEqual([times(result, 404), count('CANCEL'), seats()], [10, 0, 0]);
});

test('같은 예약을 동시에 여러 번 취소해도 좌석은 하나만 늘어난다', async () => {
  setSeats(1);
  assert.equal(await reserve(1), 200);
  const result = await all(10, () => cancel(1));
  assert.deepEqual([times(result, 200), count('RESERVE'), count('CANCEL'), seats()], [1, 0, 1, 1]);
});

test('취소로 나온 좌석은 다른 고객이 예약할 수 있다', async () => {
  setSeats(1);
  assert.deepEqual([await reserve(1), await reserve(2), await cancel(1), await reserve(2), seats()], [200, 409, 200, 200, 0]);
});

test('예약과 취소가 섞여도 예약 수와 잔여석의 합은 그대로다', async () => {
  setSeats(20);
  await all(20, reserve);
  await Promise.all([...Array(100).keys()].map(i => (i % 2 ? cancel(i % 20 + 1) : reserve(i + 1))));
  assert.equal(count('RESERVE') + seats(), 20);
  assert.ok(seats() >= 0);
});

test('예약 1건의 SQL 실행 횟수', async t => {
  setSeats(1);
  stats.statements = 0;
  await reserve(1);
  t.diagnostic(`SQL ${stats.statements}회`);
});
