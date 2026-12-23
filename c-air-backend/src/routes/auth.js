// src/routes/auth.js

const express    = require('express');
const oracledb   = require('oracledb');
const pool       = require('../db');
const router     = express.Router();

// 혹은 쿼리 바로 위에 위치
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

// 시퀀스 대신 CUSTOMER 테이블의 현재 최대 CNO 기반으로 다음 CNO 생성
const getNextCno = async (connection) => {
  const result = await connection.execute(
    `SELECT NVL(MAX(TO_NUMBER(SUBSTR(CNO,2))), 0) AS MAX_NO
       FROM CUSTOMER`,
    [], 
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );
  const maxNo = result.rows[0].MAX_NO;
  const nextNo = maxNo + 1;
  // 'C007' 처럼 4자리로 패딩
  return 'C' + nextNo.toString().padStart(3, '0');
};

// POST /api/login
// body: { cno, password }
router.post('/login', async (req, res) => {
  console.log('[Auth → POST /login] 요청 바디', req.body);
  
  // 기존
  // const { cno, password } = req.body;
  
  // 수정: 클라이언트가 보내는 'id' 필드를 DB의 cno로 사용
  const { id, password } = req.body;

  let connection;
  try {
    connection = await pool.getConnection();
    console.log('[Auth] 🗄️ DB 연결 성공');

    const result = await connection.execute(
      `SELECT CNO, NAME, PASSWD 
         FROM CUSTOMER 
        WHERE CNO = :cno
          AND PASSWD = :pwd`,
      { cno: id, pwd: password }
    );
    console.log('[Auth] 🔍 쿼리 결과 rows:', result.rows);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
    }

    const row = result.rows[0];
    const user = { cno: row.CNO, name: row.NAME?.toUpperCase() || '' };
    console.log('[Auth] ✅ 로그인 성공, user:', user);
    res.json({ userId: user.cno, name: user.name, token: '…' });

  } catch (err) {
    console.error('[Auth] ❌ 로그인 처리 중 에러:', err);
    res.status(500).json({ message: '서버 내부 오류' });
  } finally {
    if (connection) await connection.close();
  }
});

// POST /api/signup
// body: { name, email, password, passport }
router.post('/signup', async (req, res, next) => {
  // 순서를 password → email, passport 추가
  const { name, password, email, passport } = req.body;

  try {
    const conn = await pool.getConnection();

    // 1) CNO 생성
    const cno = await getNextCno(conn);

    // 2) INSERT 시 CNO 포함
    await conn.execute(
      `INSERT INTO CUSTOMER (CNO, NAME, PASSWD, EMAIL, PASSPORTNUMBER)
       VALUES (:cno, :name, :password, :email, :passport)`,
      { cno, name, password, email, passport },
      { autoCommit: true }
    );

    res.status(201).json({ message: '회원가입 성공', cno });
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close(); // 커넥션 반환
  }
});

module.exports = router;