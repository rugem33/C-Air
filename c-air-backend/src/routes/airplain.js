const express = require('express');
const oracledb = require('oracledb');
const pool = require('../db');
const router = express.Router();

// GET /api/flights?departure=ICN&arrival=JFK&date=2025-06-01
router.get('/', async (req, res) => {
  // 0) 디버깅: 요청된 쿼리 파라미터 확인
  console.log('[Flights] ▶ GET /api/flights query:', req.query);

  const { departure, arrival, date, seatClass } = req.query;
  let sql = `
    SELECT A.AIRLINE,
           A.FLIGHTNO,
           A.DEPARTUREDATETIME,
           A.DEPARTUREAIRPORT,
           A.ARRIVALDATETIME,
           A.ARRIVALAIRPORT,
           S.PRICE,
           S.NO_OF_SEATS
      FROM D202102669.AIRPLAIN A
      JOIN D202102669.SEATS S
        ON A.FLIGHTNO = S.FLIGHTNO
       AND A.DEPARTUREDATETIME = S.DEPARTUREDATETIME
     WHERE A.DEPARTUREAIRPORT = :dep
       AND A.ARRIVALAIRPORT = :arr
       AND TRUNC(A.DEPARTUREDATETIME) = TO_DATE(:dt,'YYYY-MM-DD')
       AND S.NO_OF_SEATS > 0
  `;
  const binds = { dep: departure, arr: arrival, dt: date };

  if (seatClass) {
    sql += ` AND S.SEATCLASS = :sc`;
    // 클라이언트는 'economy'|'business' 소문자로 보낼 테니 포맷
    binds.sc = seatClass.charAt(0).toUpperCase() + seatClass.slice(1).toLowerCase();
  }

  try {
    const conn = await pool.getConnection();
    const result = await conn.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT
    });
    await conn.close();
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
