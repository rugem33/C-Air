const express  = require('express');
const oracledb = require('oracledb');
const pool     = require('../db');
const router   = express.Router();

/**
 * GET /api/airlines
 * 등록된 항공사 목록 반환
 */
router.get('/', async (req, res) => {
  try {
    const sql    = `SELECT DISTINCT AIRLINE FROM D202102669.AIRPLAIN ORDER BY AIRLINE`;
    const conn   = await pool.getConnection();
    const result = await conn.execute(sql, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });
    await conn.close();
    // ['AAR', 'KAL', ...]
    res.json(result.rows.map(r => r.AIRLINE));
  } catch (err) {
    console.error('[airlines] ❌', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;