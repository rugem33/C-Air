const express  = require('express');
const oracledb = require('oracledb');
const pool     = require('../db');
const router   = express.Router();

/**
 * POST /api/cancel
 * Body: { flightNo, departureDateTime, seatClass, refund, cno }
 */
router.post('/', async (req, res) => {
  // 디버깅 로그: 프론트에서 받은 raw body
  console.log('[Cancel] ▶️ POST /api/cancel body:', req.body);

  const { flightNo, departureDateTime, seatClass, refund, cno } = req.body;
  // 디버깅 로그: 파싱된 변수
  console.log(
    `[Cancel] ▶️ Parsed Params → flightNo: ${flightNo}, departureDateTime: ${departureDateTime}, seatClass: ${seatClass}, refund: ${refund}, cno: ${cno}`
  );

  // dtString 생성
  const dt = new Date(departureDateTime);
  const pad = n => String(n).padStart(2, '0');
  const dtString =
    `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ` +
    `${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;

  // 디버깅 로그: 변환된 dtString
  console.log('[Cancel] 🔄 Converted departureDateTime → dtString:', dtString);

  let conn;
  try {
    conn = await pool.getConnection();

    // 1) RESERVE 테이블에서 삭제 (예약이 없으면 좌석을 늘리지 않고 끝낸다)
    const deleted = await conn.execute(
      `DELETE FROM D202102669.RESERVE
         WHERE FLIGHTNO           = :flightNo
           AND DEPARTUREDATETIME  = TO_TIMESTAMP(:dtString, 'YYYY-MM-DD HH24:MI:SS')
           AND SEATCLASS          = :seatClass
           AND CNO                = :cno`,
      { flightNo, dtString, seatClass, cno },
      { autoCommit: false }
    );
    if (deleted.rowsAffected === 0) {
      await conn.rollback();
      return res.status(404).json({ message: '취소할 예약이 없습니다.' });
    }

    // 2) CANCEL 테이블에 삽입
    await conn.execute(
      `INSERT INTO D202102669.CANCEL (
         FLIGHTNO,
         DEPARTUREDATETIME,
         SEATCLASS,
         REFUND,
         CANCELDATETIME,
         CNO
       ) VALUES (
         :flightNo,
         TO_TIMESTAMP(:dtString, 'YYYY-MM-DD HH24:MI:SS'),
         :seatClass,
         :refund,
         SYSTIMESTAMP,
         :cno
       )`,
      { flightNo, dtString, seatClass, refund, cno },
      { autoCommit: false }
    );

    // 3) SEATS 테이블 잔여석 1 증가
    await conn.execute(
      `UPDATE D202102669.SEATS
          SET NO_OF_SEATS = NO_OF_SEATS + 1
        WHERE FLIGHTNO           = :flightNo
          AND DEPARTUREDATETIME  = TO_TIMESTAMP(:dtString, 'YYYY-MM-DD HH24:MI:SS')
          AND SEATCLASS          = :seatClass`,
      { flightNo, dtString, seatClass },
      { autoCommit: false }
    );

    await conn.commit();
    return res.json({ message: '취소가 완료되었습니다.' });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    return res.status(500).json({ message: '서버 오류' });
  } finally {
    if (conn) await conn.close();
  }
});

/**
 * GET /api/cancel?cno=XXX
 */
router.get('/', async (req, res) => {
  const { cno } = req.query;
  const sql = `
    SELECT
      C.FLIGHTNO,
      A.AIRLINE,
      A.DEPARTUREAIRPORT,
      A.ARRIVALAIRPORT,
      C.DEPARTUREDATETIME,
      A.ARRIVALDATETIME,
      C.SEATCLASS,
      C.REFUND,
      C.CANCELDATETIME
    FROM D202102669.CANCEL C
    JOIN D202102669.AIRPLAIN A
      ON C.FLIGHTNO          = A.FLIGHTNO
     AND C.DEPARTUREDATETIME = A.DEPARTUREDATETIME
   WHERE C.CNO = :cno
   ORDER BY C.CANCELDATETIME DESC
  `;
  try {
    const conn   = await pool.getConnection();
    const result = await conn.execute(sql, { cno }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    await conn.close();
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
