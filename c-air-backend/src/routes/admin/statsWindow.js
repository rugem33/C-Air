// c-air-backend/src/routes/admin/statsWindow.js
const express = require('express');
const oracledb = require('oracledb');
const pool = require('../../db');
const router = express.Router();

/**
 * GET /api/admin/stats/window?from=2025-06-01&to=2025-06-30&seatClass=economy
 */
router.get('/', async (req, res) => {
  const { from, to, seatClass } = req.query;
  let sql = `
    SELECT FLIGHTNO   AS flight,
           SEATCLASS  AS seatClass,
           COUNT(*)    AS reservations,
           ROW_NUMBER() OVER (
             PARTITION BY SEATCLASS
             ORDER BY COUNT(*) DESC
           ) AS rank
      FROM D202102669.RESERVE
     WHERE TRUNC(RESERVEDATETIME)
           BETWEEN TO_DATE(:f,'YYYY-MM-DD') AND TO_DATE(:t,'YYYY-MM-DD')
  `;
  const binds = { f: from, t: to };
  if (seatClass && seatClass !== '전체') {
    sql += ` AND SEATCLASS = :sc`;
    binds.sc = seatClass;
  }
  sql += ` GROUP BY FLIGHTNO, SEATCLASS`;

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
