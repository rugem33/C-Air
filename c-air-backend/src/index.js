/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Express 서버 엔트리포인트
 *  - 전역 미들웨어 설정 (CORS, body-parser)
 *  - 라우트 모듈 등록
 *  - 서버 리스닝
 * ─────────────────────────────────────────────────────────────────────────────
 */
// DB와 SMTP 접속 정보는 c-air-backend/.env에서 읽는다. 라우트 모듈보다 먼저 실행해야 한다.
const fs         = require('fs');
const path       = require('path');
const envPath    = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) process.loadEnvFile(envPath);

const express    = require('express');
const bodyParser = require('body-parser');
const cors       = require('cors');

// ── 라우트 모듈 import ──
const flights    = require('./routes/airplain');
const reserve    = require('./routes/reserve');
const cancel     = require('./routes/cancel');
const auth       = require('./routes/auth');
const members    = require('./routes/admin/members');
const statsG     = require('./routes/admin/statsGroup');
const statsW     = require('./routes/admin/statsWindow');
const seats      = require('./routes/seats');
const airports   = require('./routes/airports');
const airlines   = require('./routes/airlines');

const app = express();

// ── 미들웨어 설정 ──
// CORS 허용 정책 (프론트 3000에서 호출 허용)
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));

// JSON 처리 미들웨어
app.use(bodyParser.json());
app.use(express.json());

// ── API 엔드포인트 매핑 ──
app.use('/api/flights',            flights);
app.use('/api/reserve',            reserve);
app.use('/api/cancel',             cancel);
app.use('/api/auth',               auth);
app.use('/api/admin/members',      members);
app.use('/api/admin/stats/group',  statsG);
app.use('/api/admin/stats/window', statsW);
app.use('/api/seats',              seats);
app.use('/api/airports',           airports);
app.use('/api/airlines',           airlines);

// ── 서버 시작 ──
const PORT = 3039;
app.listen(PORT, () => console.log(`API 서버 실행 중 (http://localhost:${PORT})`));
