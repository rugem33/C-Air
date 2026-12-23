// src/routes/reserve.js

const express    = require('express');
const oracledb   = require('oracledb');
const pool       = require('../db');
const nodemailer = require('nodemailer');  // 이메일 전송 모듈

const router = express.Router();

// ─── SMTP 설정 (환경 변수에 SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS 정의) ───
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * POST /api/reserve
 * Body: { flightNo, departureDateTime, seatClass, payment, cno }
 */
router.post('/', async (req, res) => {
  console.log('[Reserve] ▶️ POST /api/reserve body:', req.body);
  const { flightNo, departureDateTime, seatClass, payment, cno } = req.body;

  // 날짜 변환 로직
  const dt = new Date(departureDateTime);
  const dtString = [
    dt.getFullYear(),
    String(dt.getMonth()+1).padStart(2,'0'),
    String(dt.getDate()).padStart(2,'0')
  ].join('-') + ' ' + [
    String(dt.getHours()).padStart(2,'0'),
    String(dt.getMinutes()).padStart(2,'0'),
    String(dt.getSeconds()).padStart(2,'0')
  ].join(':');
  console.log('[Reserve] 🔄 변환된 departureDateTime → dtString:', dtString);

  let conn;
  try {
    conn = await pool.getConnection();

    // 1) CUSTOMER FK 체크 (기존)
    const custCheck = await conn.execute(
      `SELECT COUNT(*) AS CNT FROM CUSTOMER WHERE CNO = :cno`,
      { cno },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (custCheck.rows[0].CNT === 0) {
      return res.status(400).json({ message: '존재하지 않는 회원번호입니다.(CNO)' });
    }

    // 2) SEATS FK 체크 (추가)
    const seatCheck = await conn.execute(
      `SELECT COUNT(*) AS CNT 
         FROM SEATS 
        WHERE FLIGHTNO = :flightNo
          AND DEPARTUREDATETIME = TO_DATE(:dtString,'YYYY-MM-DD HH24:MI:SS')
          AND SEATCLASS = :seatClass`,
      { flightNo, dtString, seatClass },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (seatCheck.rows[0].CNT === 0) {
      return res.status(400)
        .json({ message: '해당 항공편·시간·좌석 등급의 좌석이 없습니다.' });
    }

    // 3) INSERT + SEATS 감소 트랜잭션 시작
    await conn.execute(
      `INSERT INTO RESERVE (
         FLIGHTNO,
         DEPARTUREDATETIME,
         SEATCLASS,
         PAYMENT,
         RESERVEDATETIME,
         CNO
       ) VALUES (
         :flightNo,
         TO_DATE(:dtString, 'YYYY-MM-DD HH24:MI:SS'),
         :seatClass,
         :payment,
         SYSTIMESTAMP,
         :cno
       )`,
      {
        flightNo,
        dtString,
        seatClass,
        payment,
        cno
      },
      { autoCommit: false }
    );

    // 잔여석 확인과 차감을 한 문장으로 처리한다. 따로 조회한 뒤 차감하면
    // 그 사이에 다른 예약이 끼어들어 초과 예약이 생길 수 있다.
    const seatUpdate = await conn.execute(
      `UPDATE D202102669.SEATS
          SET NO_OF_SEATS = NO_OF_SEATS - 1
        WHERE FLIGHTNO = :flightNo
          AND DEPARTUREDATETIME = TO_DATE(:dtString, 'YYYY-MM-DD HH24:MI:SS')
          AND SEATCLASS = :seatClass
          AND NO_OF_SEATS > 0`,
      { flightNo, dtString, seatClass },
      { autoCommit: false }
    );
    if (seatUpdate.rowsAffected === 0) {
      await conn.rollback(); // 위에서 넣은 RESERVE도 취소
      return res.status(409).json({ message: '남은 좌석이 없습니다.' });
    }

    await conn.commit();
    console.log('[Reserve] ✅ 예약 및 좌석 감소 완료');

    // ─── 예약 완료 이메일 전송 ───
    try {
      // 1) 고객 이메일 조회
      const userInfo = await conn.execute(
        `SELECT EMAIL, NAME FROM D202102669.CUSTOMER WHERE CNO = :cno`,
        { cno },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (userInfo.rows.length) {
        const { EMAIL: to, NAME: userName } = userInfo.rows[0];
        // 2) 메일 옵션 구성
        const mailOptions = {
          from: '"C-AIR" <no-reply@c-air.com>',
          to,
          subject: 'C-AIR 예약 완료 안내',
          html: `
            <h3>안녕하세요, ${userName}님</h3>
            <p>예약이 정상 완료되었습니다.</p>
            <ul>
              <li>편명: ${flightNo}</li>
              <li>출발일시: ${departureDateTime}</li>
              <li>좌석등급: ${seatClass}</li>
              <li>결제금액: ₩${payment.toLocaleString()}</li>
            </ul>
            <p>감사합니다.</p>
          `
        };
        // 3) 메일 발송
        await transporter.sendMail(mailOptions);
        console.log('[Reserve] 📧 예약 확인 메일 전송 완료:', to);
      }
    } catch (mailErr) {
      console.error('[Reserve] ❌ 예약 확인 메일 전송 실패:', mailErr);
    }

    // 4) 최종 응답
    res.json({ message: '예약이 완료되었습니다.' });

  } catch (err) {
    if (conn) await conn.rollback();
    console.error('[Reserve] ❌ 예약 중 에러:', err);

    // 중복 예약 시 UNIQUE 제약 위반 처리
    if (err.errorNum === 1) {
      return res.status(500).json({ message: '이미 예매한 좌석입니다.' });
    }

    // FK 위반 처리 (기존)
    if (err.errorNum === 2291) {
      // 1) 전체 메시지에서 괄호 안 문자열 꺼내기
      //    예: "D202102669.SYS_C008361" 반환
      const fullNameMatch = err.message.match(/\(([^)]+)\)/);
      const fullName = fullNameMatch ? fullNameMatch[1] : null;

      // 2) 만약 "SCHEMA.SYS_C008361" 형태라면 마지막 점(.) 뒤 이름만 추출
      const constraintName = fullName
        ? fullName.includes('.') 
          ? fullName.split('.').pop() 
          : fullName
        : null;

      if (constraintName) {
        // 3) 이제 제대로 조회
        const info = await conn.execute(
          `SELECT
             cc.table_name   AS child_table,
             cc.column_name  AS child_column,
             pc.table_name   AS parent_table,
             pc.column_name  AS parent_column
           FROM user_constraints c
           JOIN user_cons_columns cc
             ON c.constraint_name = cc.constraint_name
           JOIN user_constraints pk
             ON c.r_constraint_name = pk.constraint_name
           JOIN user_cons_columns pc
             ON pk.constraint_name = pc.constraint_name
           WHERE c.constraint_name = :name`,
          { name: constraintName },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        console.log('[Reserve] 🔍 FK 위반 상세 정보:', info.rows);
      }

      return res
        .status(400)
        .json({ message: '참조 무결성 위반: 부모 키가 없습니다.' });
    }

    res.status(500).json({ message: '서버 오류' });
  } finally {
    if (conn) await conn.close();
  }
});

/**
 * GET /api/reserve?cno=C001&from=YYYY-MM-DD&to=YYYY-MM-DD
 */
router.get('/', async (req, res) => {
  const { cno, from, to } = req.query;
  let sql = `
    SELECT R.FLIGHTNO,
           A.AIRLINE,
           A.DEPARTUREAIRPORT,
           A.ARRIVALAIRPORT,
           R.DEPARTUREDATETIME,
           A.ARRIVALDATETIME,
           R.SEATCLASS,                     -- ← 추가
           R.PAYMENT,
           R.RESERVEDATETIME
      FROM D202102669.RESERVE R
      JOIN D202102669.AIRPLAIN A
        ON R.FLIGHTNO = A.FLIGHTNO
       AND R.DEPARTUREDATETIME = A.DEPARTUREDATETIME
     WHERE R.CNO = :cno
  `;
  const binds = { cno };

  if (from && to) {
    sql += `
      AND R.RESERVEDATETIME BETWEEN
        TO_DATE(:from, 'YYYY-MM-DD') AND TO_DATE(:to, 'YYYY-MM-DD')
    `;
    binds.from = from;
    binds.to   = to;
  }

  try {
    const conn   = await pool.getConnection();
    const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    await conn.close();
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
