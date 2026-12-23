/**
 * Oracle 없이 라우트를 시험하기 위한 대역.
 * 라우트의 SQL을 SQLite에서 그대로 실행하고, 세션마다 연결을 따로 열어 커밋된 데이터만 서로 보이게 한다.
 * 쓰기는 커밋/롤백까지 한 세션만 진행한다. (Oracle은 행 단위로 잠그지만, 같은 좌석 행을 두고는 똑같이 기다린다)
 */
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const os = require('os');
const path = require('path');
const oracledb = require('oracledb');

const SCHEMA = `
  CREATE TABLE CUSTOMER (CNO TEXT PRIMARY KEY, NAME TEXT, EMAIL TEXT);
  CREATE TABLE SEATS (FLIGHTNO TEXT, DEPARTUREDATETIME TEXT, SEATCLASS TEXT, NO_OF_SEATS INTEGER,
    PRIMARY KEY (FLIGHTNO, DEPARTUREDATETIME, SEATCLASS));
  CREATE TABLE RESERVE (FLIGHTNO TEXT, DEPARTUREDATETIME TEXT, SEATCLASS TEXT, PAYMENT NUMERIC, RESERVEDATETIME TEXT, CNO TEXT,
    PRIMARY KEY (FLIGHTNO, DEPARTUREDATETIME, SEATCLASS, CNO),
    FOREIGN KEY (FLIGHTNO, DEPARTUREDATETIME, SEATCLASS) REFERENCES SEATS, FOREIGN KEY (CNO) REFERENCES CUSTOMER);
  CREATE TABLE CANCEL (FLIGHTNO TEXT, DEPARTUREDATETIME TEXT, SEATCLASS TEXT, REFUND NUMERIC, CANCELDATETIME TEXT, CNO TEXT,
    PRIMARY KEY (FLIGHTNO, DEPARTUREDATETIME, SEATCLASS, CNO),
    FOREIGN KEY (FLIGHTNO, DEPARTUREDATETIME, SEATCLASS) REFERENCES SEATS, FOREIGN KEY (CNO) REFERENCES CUSTOMER);
`;

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cair-')), 'test.db');

function open() {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.function('TO_DATE', (v, _format) => v);
  db.function('TO_TIMESTAMP', (v, _format) => v);
  return db;
}

const admin = open();
admin.exec(SCHEMA);

let tail = Promise.resolve();
const lock = () => {
  let release;
  const before = tail;
  tail = new Promise(resolve => { release = resolve; });
  return before.then(() => release);
};
const roundTrip = () => new Promise(resolve => setImmediate(resolve));

const stats = { statements: 0 };

class Connection {
  constructor() { this.db = open(); this.release = null; }

  async execute(sql, binds = {}, options = {}) {
    stats.statements++;
    await roundTrip();
    const query = sql.replaceAll('D202102669.', '').replaceAll('SYSTIMESTAMP', "datetime('now')");
    const isSelect = /^\s*SELECT/i.test(query);
    if (!isSelect && !this.release) {
      this.release = await lock();
      this.db.exec('BEGIN IMMEDIATE');
    }
    try {
      const statement = this.db.prepare(query);
      if (isSelect) return { rows: statement.all(binds) };
      const { changes } = statement.run(binds);
      if (options.autoCommit) await this.commit();
      return { rowsAffected: Number(changes) };
    } catch (err) {
      if (/UNIQUE/.test(err.message)) err.errorNum = 1;
      if (/FOREIGN KEY/.test(err.message)) err.errorNum = 2291;
      throw err;
    }
  }

  end(command) {
    if (!this.release) return;
    this.db.exec(command);
    this.release();
    this.release = null;
  }
  async commit() { await roundTrip(); this.end('COMMIT'); }
  async rollback() { await roundTrip(); this.end('ROLLBACK'); }
  // node-oracledb처럼 커밋하지 않은 변경은 풀에 반납할 때 롤백된다.
  async close() { this.end('ROLLBACK'); this.db.close(); }
}

oracledb.createPool = async () => ({ getConnection: async () => new Connection() });

module.exports = { admin, stats };
