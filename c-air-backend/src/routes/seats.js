const express = require('express');
const oracledb = require('oracledb');
const pool = require('../db');
const router = express.Router();

/**
 * GET /api/seats?flightNo=F103&date=2025-06-02
 * → 해당 일자·항공편의 SEATCLASS 목록과 잔여좌석 수 반환
 */
router.get('/', async (req, res) => {
  const { flightNo, date } = req.query;
  const sql = `
    SELECT SEATCLASS,
           NO_OF_SEATS
      FROM D202102669.SEATS
     WHERE FLIGHTNO           = :fn
       AND TRUNC(DEPARTUREDATETIME) = TO_DATE(:dt,'YYYY-MM-DD')
       AND NO_OF_SEATS > 0                       -- ← 잔여석 있는 클래스만
     ORDER BY SEATCLASS
  `;
  const binds = { fn: flightNo, dt: date };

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