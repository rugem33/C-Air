const express  = require('express');
const oracledb = require('oracledb');
const pool     = require('../../db');
const router   = express.Router();

router.get('/', async (req, res) => {
  // 1) 쿼리 파라미터 확인
  console.log('🛠️ statsGroup req.query:', req.query);
  const { from, to, airline } = req.query;

  // 2) SQL 작성: AIRPLAIN 조인 후 통계 집계
  //    바인드 변수명(fromDate, toDate)에 맞춰 SQL placeholder 변경
  let sql = `
    SELECT
      A.AIRLINE        AS AIRLINE,        -- 항공사 코드
      COUNT(*)         AS RESERVATIONS,   -- 예약 건수
      SUM(R.PAYMENT)   AS TOTALREVENUE,   -- 매출 합계
      SUM(
        CASE WHEN EXISTS (
          SELECT 1 FROM D202102669.CANCEL C
           WHERE C.CNO = R.CNO
             AND C.FLIGHTNO = R.FLIGHTNO
        ) THEN 1 ELSE 0 END
      )                 AS CANCELLATIONS  -- 취소 건수
    FROM D202102669.RESERVE R
    JOIN D202102669.AIRPLAIN A
      ON R.FLIGHTNO = A.FLIGHTNO
     AND R.DEPARTUREDATETIME = A.DEPARTUREDATETIME
  /*
    TO_DATE('YYYY-MM-DD') 로는 '25/06/01 00:00:00.000000000' 형태를 처리할 수 없어
    ORA-01830 오류가 발생합니다.
    전달된 full timestamp 문자열을 그대로 비교하려면
    TO_TIMESTAMP(formatMask) 으로 변환하세요.
  */
   WHERE R.RESERVEDATETIME
        BETWEEN TO_TIMESTAMP(:fromDate, 'YY/MM/DD HH24:MI:SS.FF9')
            AND TO_TIMESTAMP(:toDate,   'YY/MM/DD HH24:MI:SS.FF9')
  `;
  // bind 객체: fromDate, toDate 이름과 일치시킵니다.
  const binds = { fromDate: from, toDate: to };

  // 3) Optional: 특정 항공사만 필터
  if (airline && airline !== '전체') {
    sql += ` AND A.AIRLINE = :bAirline`;
    binds.bAirline = airline;
  }

  // 4) 그룹화 & 정렬
  sql += `
    GROUP BY A.AIRLINE
    ORDER BY RESERVATIONS DESC
  `;

  // 5) 실행 및 결과 반환
  try {
    const conn   = await pool.getConnection();
    const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    await conn.close();
    
    // 6) 결과 합계 계산
    const summary = result.rows.reduce((acc, r) => ({
      reservations: acc.reservations + r.RESERVATIONS,
      revenue:       acc.revenue       + r.TOTALREVENUE,
      cancellations: acc.cancellations + r.CANCELLATIONS
    }), { reservations: 0, revenue: 0, cancellations: 0 });
    
    // ─── 디버깅: SQL·바인드·결과를 터미널에 출력 ───
    console.log('🛠️ statsGroup SQL:', sql);
    console.log('🛠️ statsGroup binds:', binds);
    console.log('🛠️ statsGroup rows:', result.rows);
    console.log('🛠️ statsGroup summary:', summary);
    // 7) 통계 데이터와 합계 함께 반환
    res.json({ rows: result.rows, summary });
  } catch (err) {
    console.error('[statsGroup] ❌', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
