const express  = require('express');
const oracledb = require('oracledb');
const pool     = require('../db');
const router   = express.Router();

/**
 * GET /api/airports?type=departure|arrival
 */
router.get('/', async (req, res) => {
  const { type } = req.query;
  if (!['departure','arrival'].includes(type)) {
    return res.status(400).json({ error: 'type must be "departure" or "arrival"' });
  }
  const col = type === 'departure'
    ? 'DEPARTUREAIRPORT'
    : 'ARRIVALAIRPORT';
  const sql = `
    SELECT DISTINCT ${col} AS AIRPORT
      FROM D202102669.AIRPLAIN
     ORDER BY ${col}
  `;
  try {
    const conn = await pool.getConnection();
    const result = await conn.execute(sql, [], {
      outFormat: oracledb.OUT_FORMAT_OBJECT
    });
    await conn.close();
    res.json(result.rows);  // [{ AIRPORT: 'ICN' }, { AIRPORT: 'GMP' }, ...]
  } catch (err) {
    console.error('[Airports] ❌', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;