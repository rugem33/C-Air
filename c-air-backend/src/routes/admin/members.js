const express = require('express');
const oracledb = require('oracledb');
const pool = require('../../db');
const router = express.Router();

/**
 * GET /api/admin/members?search=홍
 */
router.get('/', async (req, res) => {
  const { search } = req.query;
  let sql = `
    SELECT CNO AS id, NAME AS name, EMAIL AS email,
           PASSPORTNO AS passport, JOINEDDATE AS joined
      FROM D202102669.CUSTOMER
  `;
  const binds = {};
  if (search) {
    sql += ` WHERE LOWER(NAME) LIKE '%'||LOWER(:s)||'%' OR CNO LIKE '%'||:s||'%'`;
    binds.s = search;
  }
  try {
    const conn = await pool.getConnection();
    const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    await conn.close();
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
