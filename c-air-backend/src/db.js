// src/db.js
/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Oracle DB Pool 설정 모듈
 *  - createPool: 커넥션 풀 생성
 *  - getConnection: 풀에서 커넥션 한 개를 꺼내 반환
 * ─────────────────────────────────────────────────────────────────────────────
 */
const oracledb = require('oracledb');

const poolPromise = oracledb.createPool({
  user          : process.env.DB_USER,        // DB 사용자
  password      : process.env.DB_PASSWORD,
  connectString : process.env.DB_CONNECT_STRING,       // 접속 식별자
  poolMin       : 2,                    // 풀 최소 커넥션 수
  poolMax       : 10,                   // 풀 최대 커넥션 수
  poolIncrement : 1                     // 풀 확장 단위
})
.then(pool => {
  console.log('🔗 Oracle DB pool 생성 완료');
  return pool;
})
.catch(err => {
  console.error('❌ Oracle DB pool 생성 실패:', err);
  process.exit(1);
});

module.exports = {
  /**
   * getConnection()
   *  - pool 준비 완료 후 실제 커넥션 반환
   */
  getConnection: () => poolPromise.then(pool => pool.getConnection())
};
