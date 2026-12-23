import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';


export function Header() {
  const { isLoggedIn, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white shadow-md p-4 flex justify-between items-center">
      <div className="text-2xl font-bold">C-AIR</div>
      <nav className="flex items-center space-x-4">
        <Link to="/" className="hover:text-blue-600">홈</Link>
        {isLoggedIn && <Link to="/search" className="hover:text-blue-600">비행편 검색</Link>}
        {isLoggedIn && <Link to="/reservations/list" className="hover:text-blue-600">내 예약</Link>}
        {isLoggedIn && <Link to="/reservations/cancellations" className="hover:text-blue-600">내 취소</Link>}
        {isLoggedIn && <Link to="/reservations/combined" className="hover:text-blue-600">예약/취소 내역</Link>}
        {/* 관리자(CNO = 'C0')에게만 통계 메뉴 표시 */}
        {isLoggedIn && user?.id === 'C0' && (
          <>
            <Link to="/admin/stats/group" className="hover:text-blue-600">그룹별 통계</Link>
            <Link to="/admin/stats/window" className="hover:text-blue-600">시간대별 통계</Link>
          </>
        )}
      </nav>
      <div>
        {isLoggedIn ? (
          <div className="flex items-center space-x-2">
            <span>{user.name}님 환영합니다</span>
            <button className="text-red-500 hover:underline" onClick={handleLogout}>
              로그아웃
            </button>
          </div>
        ) : (
          <div className="space-x-2">
            <Link to="/login" className="text-blue-600 hover:underline">로그인</Link>
            <Link to="/signup" className="text-blue-600 hover:underline">회원가입</Link>
          </div>
        )}
      </div>
    </header>
  );
}

// Footer Component
export function Footer() {
  return (
    <footer className="bg-gray-100 p-4 text-center mt-auto">
      <div>회사 정보: 서울특별시, 연락처: 02-1234-5678</div>
      <div>© 2025 C-AIR. All rights reserved.</div>
      <div className="space-x-4 mt-2">
        <Link to="/tos" className="hover:underline">서비스 이용 약관</Link>
        <Link to="/privacy" className="hover:underline">개인정보 처리방침</Link>
      </div>
    </footer>
  );
}


// =================================================================
// 주요 페이지 컴포넌트 (이전과 동일, 개선된 버전)
// =================================================================

// Home Page
export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleMainButton = () => {
    if (user) {
      navigate('/search');      // 로그인 상태: 항공편 검색 페이지로 이동
    } else {
      navigate('/login');       // 비로그인 상태: 로그인 페이지로 이동
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* App.js에서 한 번만 렌더된 Header가 Context를 읽어와 로그인 상태/유저명을 표시합니다 */}
      <main className="flex-grow flex flex-col justify-center items-center bg-gray-50">
        <h1 className="text-4xl font-bold mb-4">환영합니다, C-AIR</h1>
        <p className="text-lg mb-6">편리한 항공편 예약 서비스를 제공합니다.</p>
        <div className="text-center mt-12">
          <button
            onClick={handleMainButton}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
          >
            {user ? '항공편 검색하기' : '로그인하기'}
          </button>
        </div>
      </main>

      {/* App.js에서 한 번만 렌더된 Footer */}
    </div>
  );
}

/** LoginPage */
export function LoginPage({ onLogin }) {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();            // onLogin 대신 이걸 씁니다
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = { id, password };
    // 여기서 보낼 바디 확인
    console.log('[LoginPage] ▶️ 보낼 요청 바디', body);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      // 응답 상태 확인
      console.log('[LoginPage] ⬇️ 응답 상태', res.status);
      const data = await res.json();
      console.log('[LoginPage] 📥 응답 JSON', data);
      if (res.ok) {
        login({ id: data.userId, name: data.name }, data.token);
        navigate('/');
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error('[LoginPage] ❌ 네트워크 오류', err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header는 App.js에서 렌더되므로 여기서는 생략해도 됩니다 */}
      <main className="flex-grow flex justify-center items-center bg-gray-50">
        <form
          onSubmit={handleSubmit}
          className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md space-y-4"
        >
          <h2 className="text-2xl font-semibold text-center">로그인</h2>
          <div>
            <label className="block mb-1">회원번호(ID)</label>
            <input
              placeholder="회원번호"
              value={id}
              onChange={e => setId(e.target.value)}
              type="text"
              className="w-full border rounded p-2"
            />
          </div>
          <div>
            <label className="block mb-1">비밀번호</label>
            <input
              type="password"
              placeholder="비밀번호"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border rounded p-2"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
          >
            로그인
          </button>
          <p className="text-center">
            회원이 아니신가요?{' '}
            <Link to="/signup" className="text-blue-600 hover:underline">
              회원가입
            </Link>
          </p>
        </form>
      </main>
      {/* Footer는 App.js에서 렌더됩니다 */}
    </div>
  );
}
// SignUp Page
export function SignUpPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    passport: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (!res.ok) {
        const { error: msg } = await res.json();
        throw new Error(msg || '회원가입에 실패했습니다');
      }
      alert('회원가입 성공! 로그인 페이지로 이동합니다.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow flex justify-center items-center bg-gray-50">
        <form
          onSubmit={handleSubmit}
          className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md space-y-4"
        >
          <h2 className="text-2xl font-semibold text-center">회원가입</h2>
          {error && (
            <p className="text-red-500 text-center">{error}</p>
          )}
          <div>
            <label className="block mb-1">이름</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              type="text"
              className="w-full border rounded p-2"
              placeholder="이름"
              required
            />
          </div>
          <div>
            <label className="block mb-1">이메일</label>
            <input
              name="email"
              value={form.email}
              onChange={handleChange}
              type="email"
              className="w-full border rounded p-2"
              placeholder="이메일"
              required
            />
          </div>
          <div>
            <label className="block mb-1">비밀번호</label>
            <input
              name="password"
              value={form.password}
              onChange={handleChange}
              type="password"
              className="w-full border rounded p-2"
              placeholder="비밀번호"
              required
            />
          </div>
          <div>
            <label className="block mb-1">여권 번호</label>
            <input
              name="passport"
              value={form.passport}
              onChange={handleChange}
              type="text"
              className="w-full border rounded p-2"
              placeholder="여권 번호"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700"
          >
            회원가입
          </button>
          <p className="text-center">
            이미 계정이 있으신가요?{' '}
            <Link
              to="/login"
              className="text-blue-600 hover:underline"
            >
              로그인
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}


// Flight Search Page
export function FlightSearchPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    departure: '',
    arrival: '',
    date: '',
    seatClass: 'economy'
  });
  const [departureOptions, setDepartureOptions] = useState([]);
  const [arrivalOptions, setArrivalOptions]   = useState([]);
  const [flights, setFlights]                 = useState([]);
  const [isLoading, setIsLoading]             = useState(false);
  const [error, setError]                     = useState('');

  // 정렬 상태
  const [sortField, setSortField] = useState('');      // 'price' or 'seats'
  const [sortOrder, setSortOrder] = useState('asc');   // 'asc' or 'desc'

  // 마운트 시 공항 목록 로드
  useEffect(() => {
    fetch('/api/airports?type=departure')
      .then(r => r.json()).then(rows => setDepartureOptions(rows.map(r => r.AIRPORT)));
    fetch('/api/airports?type=arrival')
      .then(r => r.json()).then(rows => setArrivalOptions(rows.map(r => r.AIRPORT)));
  }, []);

  const handleSearch = async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = new URLSearchParams(filters);
      const res    = await fetch(`/api/flights?${params}`);
      if (!res.ok) throw new Error('항공편 조회 실패');
      setFlights(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReserveClick = flight => {
    navigate('/reservation/confirm', {
      state: {
        reservationData: {
          ...flight,
          seatClass: filters.seatClass,
          price: flight.PRICE    // ← PRICE를 price로 전달
        }
      }
    });
  };

  // 정렬 핸들러: 같은 필드 클릭 시 asc/desc 토글
  const handleSort = field => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // flights 배열을 정렬해서 반환
  const sortedFlights = useMemo(() => {
    if (!sortField) return flights;
    return [...flights].sort((a, b) => {
      const aVal = sortField === 'price' ? a.PRICE : a.NO_OF_SEATS;
      const bVal = sortField === 'price' ? b.PRICE : b.NO_OF_SEATS;
      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });
  }, [flights, sortField, sortOrder]);

  return (
    <div className="p-4">
      {/* 검색 폼 */}
      <div className="mb-4 space-x-2">
        <select
          value={filters.departure}
          onChange={e => setFilters(f => ({ ...f, departure: e.target.value }))}
        >
          <option value="">출발지 선택</option>
          {departureOptions.map(code => (
            <option key={code} value={code}>{code}</option>
          ))}
        </select>

        <select
          value={filters.arrival}
          onChange={e => setFilters(f => ({ ...f, arrival: e.target.value }))}
        >
          <option value="">도착지 선택</option>
          {arrivalOptions.map(code => (
            <option key={code} value={code}>{code}</option>
          ))}
        </select>

        <input
          type="date"
          value={filters.date}
          onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
        />

        <label>
          <input
            type="radio"
            name="seatClass"
            value="economy"
            checked={filters.seatClass === 'economy'}
            onChange={e => setFilters(f => ({ ...f, seatClass: e.target.value }))}
          /> Economy
        </label>
        <label>
          <input
            type="radio"
            name="seatClass"
            value="business"
            checked={filters.seatClass === 'business'}
            onChange={e => setFilters(f => ({ ...f, seatClass: e.target.value }))}
          /> Business
        </label>

        <button
          onClick={handleSearch}
          disabled={isLoading}
          className="bg-blue-600 text-white px-4 py-1 rounded"
        >
          {isLoading ? '검색 중…' : '검색'}
        </button>
      </div>
      {error && <p className="text-red-500 mb-4">{error}</p>}

      {/* 정렬 버튼 */}
      <div className="mb-4 space-x-4">
        <button
          onClick={() => handleSort('price')}
          className="px-3 py-1 border rounded"
        >
          요금 {sortField === 'price' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
        </button>
        <button
          onClick={() => handleSort('seats')}
          className="px-3 py-1 border rounded"
        >
          남은 좌석 {sortField === 'seats' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
        </button>
      </div>

      {/* 조회 결과 */}
      <ul>
        {sortedFlights.map(f => (
          <li
            key={`${f.FLIGHTNO}-${f.DEPARTUREDATETIME}`}
            onClick={() => handleReserveClick(f)}
            className="cursor-pointer hover:bg-gray-100 p-3 rounded mb-2"
          >
            <div><strong>항공사:</strong> {f.AIRLINE}</div>
            <div><strong>편명:</strong> {f.FLIGHTNO}</div>
            <div><strong>구간:</strong> {f.DEPARTUREAIRPORT} → {f.ARRIVALAIRPORT}</div>
            <div>
              <strong>출발일시:</strong> {new Date(f.DEPARTUREDATETIME).toLocaleString()}
              {'  '}
              <strong>도착일시:</strong> {new Date(f.ARRIVALDATETIME).toLocaleString()}
            </div>
            <div>
              <strong>요금:</strong> ₩{f.PRICE.toLocaleString()}
              {'  '}
              <strong>남은 좌석:</strong> {f.NO_OF_SEATS}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Reservation Confirm Page
export function ReservationConfirmPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reservationData = location.state?.reservationData;

  // useEffect를 컴포넌트 최상단에 배치해 항상 호출되도록 합니다.
  useEffect(() => {
    if (!reservationData) {
      alert('예약 정보가 없습니다.');
      navigate('/search', { replace: true });
    }
  }, [reservationData, navigate]);

  // reservationData가 없으면 렌더링하지 않고 null을 반환
  if (!reservationData) {
    return null;
  }

  const handleConfirm = async () => {
    const rawClass = reservationData.seatClass;
    const seatClassFormatted =
      rawClass.charAt(0).toUpperCase() + rawClass.slice(1).toLowerCase();

    const body = {
      flightNo: reservationData.FLIGHTNO,
      departureDateTime: reservationData.DEPARTUREDATETIME,
      seatClass: seatClassFormatted,
      payment: reservationData.price,
      cno: user.id
    };
    try {
      const res = await fetch('/api/reserve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      // ↓ 잘못된 부분 수정
      if (!res.ok) {
        // 서버가 보낸 JSON 에러 메시지 파싱
        const errJson = await res.json();
        throw new Error(errJson.message || `Error ${res.status}`);
      }

      alert('예약 완료');
      navigate('/reservations/list');
    } catch (err) {
      alert(err.message);
    }
  };

  // 4) toLocaleString 안전호출
  const price = reservationData.price ?? 0;

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow flex justify-center items-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-lg space-y-4">
          <h2 className="text-2xl font-semibold mb-6 text-center">예약 확인</h2>
          <div>
            <strong>항공편:</strong> {reservationData.FLIGHTNO}{' '}
            ({reservationData.AIRLINE})
          </div>
          <div>
            <strong>구간:</strong>{' '}
            {reservationData.DEPARTUREAIRPORT} →{' '}
            {reservationData.ARRIVALAIRPORT}
          </div>
          <div>
            <strong>출발일시:</strong> {new Date(reservationData.DEPARTUREDATETIME).toLocaleString()}
          </div>
          <div>
            <strong>도착일시:</strong> {new Date(reservationData.ARRIVALDATETIME).toLocaleString()}
          </div>
          <div><strong>좌석 등급:</strong> {reservationData.seatClass}</div>
          <div className="text-xl font-bold text-right">
            결제 금액: ₩{price.toLocaleString()}
          </div>
          <button
            onClick={handleConfirm}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
          >
            결제하기
          </button>
        </div>
      </main>
    </div>
  );
}

// =================================================================
// 나머지 페이지들 (개선된 버전)
// =================================================================

// Cancellation Page
export function CancellationPage() {
  const { user }       = useAuth();
  const navigate       = useNavigate();
  const location       = useLocation();
  const reservation    = location.state?.reservation;
  const [refund, setRefund] = useState(0);
  const [penalty, setPenalty] = useState(0);

  // 1) reservation 없으면 리스트로
  useEffect(() => {
    if (!reservation) navigate('/reservations/cancellations', { replace: true });
    else {
      const dep = new Date(reservation.DEPARTUREDATETIME);
      const now = new Date();
      const diffDays = Math.ceil((dep - now)/(1000*60*60*24));
      let p = 0;
      if (diffDays > 15)          p = 150000;
      else if (diffDays >= 4)     p = 180000;
      else if (diffDays >= 1)     p = 250000;
      else                        p = reservation.PAYMENT; // 당일 취소 전액 위약
      setPenalty(p);
      setRefund(reservation.PAYMENT - p);
    }
  }, [reservation, navigate]);

  if (!reservation) return null;

  const handleConfirmCancel = async () => {
    const body = {
      flightNo: reservation.FLIGHTNO,
      departureDateTime: reservation.DEPARTUREDATETIME,
      seatClass: reservation.SEATCLASS,
      refund,
      cno: user.id
    };
    const res = await fetch('/api/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      alert('취소 완료');
      navigate('/reservations/cancellations');
    } else {
      const err = await res.json();
      alert(err.message || '취소 실패');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow flex justify-center items-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md space-y-4">
          <h2 className="text-2xl font-semibold mb-4 text-center">취소 확인</h2>
          <div><strong>항공편:</strong> {reservation.FLIGHTNO} ({reservation.AIRLINE})</div>
          <div><strong>구간:</strong> {reservation.DEPARTUREAIRPORT} → {reservation.ARRIVALAIRPORT}</div>
          <div><strong>출발일시:</strong> {new Date(reservation.DEPARTUREDATETIME).toLocaleString()}</div>
          <div><strong>좌석 등급:</strong> {reservation.SEATCLASS}</div>
          <div><strong>원 결제 금액:</strong> ₩{reservation.PAYMENT.toLocaleString()}</div>
          <div className="text-red-500"><strong>위약금:</strong> ₩{penalty.toLocaleString()}</div>
          <div className="text-green-600 font-bold"><strong>환불 금액:</strong> ₩{refund.toLocaleString()}</div>
          <button
            onClick={handleConfirmCancel}
            className="w-full bg-red-600 text-white py-2 rounded hover:bg-red-700"
          >
            최종 취소하기
          </button>
        </div>
      </main>
    </div>
  );
}

// Reservation List Page
export function ReservationListPage() {
  const { user } = useAuth();
  const [list, setList] = useState([]);

  useEffect(() => {
    fetch(`/api/reserve?cno=${user.id}`)
      .then(res => {
        if (!res.ok) throw new Error('내 예약 조회 실패');
        return res.json();
      })
      .then(setList)
      .catch(err => alert(err.message));
  }, [user.id]);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow p-8 bg-gray-50">
        <div className="bg-white p-6 rounded-lg shadow-lg max-w-6xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">내 예약 조회</h2>
          <table className="min-w-full bg-white text-center">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2">항공사</th>
                <th className="px-4 py-2">편명</th>
                <th className="px-4 py-2">출발공항</th>
                <th className="px-4 py-2">도착공항</th>
                <th className="px-4 py-2">출발일시</th>
                <th className="px-4 py-2">도착일시</th>
                <th className="px-4 py-2">요금</th>
                <th className="px-4 py-2">예약일시</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r, idx) => (
                <tr key={idx} className="border-t">
                  <td className="px-4 py-2">{r.AIRLINE}</td>
                  <td className="px-4 py-2">{r.FLIGHTNO}</td>
                  <td className="px-4 py-2">{r.DEPARTUREAIRPORT}</td>
                  <td className="px-4 py-2">{r.ARRIVALAIRPORT}</td>
                  <td className="px-4 py-2">
                    {new Date(r.DEPARTUREDATETIME).toLocaleString()}
                  </td>
                  <td className="px-4 py-2">
                    {new Date(r.ARRIVALDATETIME).toLocaleString()}
                  </td>
                  <td className="px-4 py-2">₩{r.PAYMENT.toLocaleString()}</td>
                  <td className="px-4 py-2">
                    {new Date(r.RESERVEDATETIME).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

// Cancellation List Page
export function CancellationListPage() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`/api/reserve?cno=${user.id}`)
      .then(res => res.json())
      .then(setList)
      .catch(err => alert(err.message));
  }, [user.id]);

  const handleCancelClick = r => {
    navigate('/cancel', { state: { reservation: r } });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow p-8 bg-gray-50">
        <div className="bg-white p-6 rounded-lg shadow-lg max-w-6xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">내 예약 취소</h2>
          <table className="min-w-full bg-white text-center">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2">항공사</th>
                <th className="px-4 py-2">편명</th>
                <th className="px-4 py-2">출발공항</th>
                <th className="px-4 py-2">도착공항</th>
                <th className="px-4 py-2">출발일시</th>
                <th className="px-4 py-2">도착일시</th>
                <th className="px-4 py-2">좌석 등급</th>        {/* ← 추가 */}
                <th className="px-4 py-2">요금</th>
                <th className="px-4 py-2">예약일시</th>
                <th className="px-4 py-2">취소</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r, i) => (
                <tr key={i} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2">{r.AIRLINE}</td>
                  <td className="px-4 py-2">{r.FLIGHTNO}</td>
                  <td className="px-4 py-2">{r.DEPARTUREAIRPORT}</td>
                  <td className="px-4 py-2">{r.ARRIVALAIRPORT}</td>
                  <td className="px-4 py-2">{new Date(r.DEPARTUREDATETIME).toLocaleString()}</td>
                  <td className="px-4 py-2">{new Date(r.ARRIVALDATETIME).toLocaleString()}</td>
                  <td className="px-4 py-2">{r.SEATCLASS}</td>  {/* ← 추가 */}
                  <td className="px-4 py-2">₩{r.PAYMENT.toLocaleString()}</td>
                  <td className="px-4 py-2">{new Date(r.RESERVEDATETIME).toLocaleString()}</td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => handleCancelClick(r)}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    >
                      취소
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

// Combined History Page
export function CombinedHistoryPage() {
  const { user } = useAuth();
  const [rawHistory, setRawHistory] = useState([]);
  const [history, setHistory] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // 1) 예약·취소 내역 로드
  useEffect(() => {
    async function load() {
      try {
        const resR = await fetch(`/api/reserve?cno=${user.id}`);
        const resC = await fetch(`/api/cancel?cno=${user.id}`);
        if (!resR.ok) throw new Error('예약 내역 조회 실패');
        if (!resC.ok) throw new Error('취소 내역 조회 실패');
        const arrR = await resR.json();
        const arrC = await resC.json();
        const mappedR = arrR.map(r => ({
          ...r,
          type: '예약',
          amount: r.PAYMENT,
          eventTime: r.RESERVEDATETIME,
          depTime: r.DEPARTUREDATETIME,
          arrTime: r.ARRIVALDATETIME
        }));
        const mappedC = arrC.map(c => ({
          ...c,
          type: '취소',
          amount: c.REFUND,
          eventTime: c.CANCELDATETIME,
          depTime: c.DEPARTUREDATETIME,
          arrTime: c.ARRIVALDATETIME
        }));
        const combined = [...mappedR, ...mappedC]
          .sort((a,b) => new Date(b.eventTime) - new Date(a.eventTime));
        setRawHistory(combined);
        setHistory(combined);
      } catch (err) {
        alert(err.message);
      }
    }
    load();
  }, [user.id]);

  // 2) 출발일자 필터링
  useEffect(() => {
    let filtered = rawHistory;

    if (startDate) {
      // 로컬 자정 기준으로 파싱
      const from = new Date(`${startDate}T00:00:00`);
      filtered = filtered.filter(h => new Date(h.depTime) >= from);
    }
    if (endDate) {
      // 23:59:59까지 포함
      const to = new Date(`${endDate}T23:59:59`);
      filtered = filtered.filter(h => new Date(h.depTime) <= to);
    }

    setHistory(filtered);
  }, [startDate, endDate, rawHistory]);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow p-8 bg-gray-50">
        <div className="bg-white p-6 rounded-lg shadow-lg max-w-7xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">예약/취소 내역 통합</h2>
          <div className="mb-4 flex items-center space-x-4">
            <label className="flex items-center">
              출발일자(시작):
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="ml-2 border rounded p-1"
              />
            </label>
            <label className="flex items-center">
              출발일자(종료):
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="ml-2 border rounded p-1"
              />
            </label>
            <button
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="ml-auto text-sm text-blue-600 hover:underline"
            >
              필터 초기화
            </button>
          </div>
          <table className="min-w-full bg-white text-center">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2">구분</th>
                <th className="px-4 py-2">항공사</th>
                <th className="px-4 py-2">편명</th>
                <th className="px-4 py-2">출발공항</th>
                <th className="px-4 py-2">도착공항</th>
                <th className="px-4 py-2">출발일시</th>
                <th className="px-4 py-2">도착일시</th>
                <th className="px-4 py-2">금액/환불금액(₩)</th>
                <th className="px-4 py-2">이벤트 일시</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h,i) => (
                <tr key={i} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2">{h.type}</td>
                  <td className="px-4 py-2">{h.AIRLINE}</td>
                  <td className="px-4 py-2">{h.FLIGHTNO}</td>
                  <td className="px-4 py-2">{h.DEPARTUREAIRPORT}</td>
                  <td className="px-4 py-2">{h.ARRIVALAIRPORT}</td>
                  <td className="px-4 py-2">
                    {new Date(h.depTime).toLocaleString()}
                  </td>
                  <td className="px-4 py-2">
                    {new Date(h.arrTime).toLocaleString()}
                  </td>
                  <td className="px-4 py-2">₩{h.amount.toLocaleString()}</td>
                  <td className="px-4 py-2">
                    {new Date(h.eventTime).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

// 관리자용 그룹 통계 페이지 컴포넌트
export function GroupStatsPage() {
  // 날짜 · 항공사 필터
  const [from, setFrom]               = useState('');
  const [to, setTo]                   = useState('');
  const [airline, setAirline]         = useState('전체');
  const [airlineOptions, setAirlineOptions] = useState([]);
  
  // 조회 결과 & 상태
  const [rows, setRows]               = useState([]);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');

  // 마운트 시: 등록된 항공사 목록 로드
  useEffect(() => {
    fetch('/api/airlines')
      .then(res => res.ok ? res.json() : Promise.reject('조회 실패'))
      .then(list => setAirlineOptions(list))
      .catch(console.error);
  }, []);

  // 통계 조회 핸들러
  const handleSearch = async () => {
    if (!from || !to) {
      alert('시작일과 종료일을 모두 선택하세요.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // 1) 날짜를 DB가 기대하는 'YY/MM/DD 00:00:00.000000000' 포맷으로 변환
      const formatDB = iso => {
        const [yy, mm, dd] = iso.split('-');
        return `${yy.slice(2)}/${mm}/${dd} 00:00:00.000000000`;
      };
      const params = new URLSearchParams({
        from: formatDB(from),
        to:   formatDB(to)
      });
      if (airline !== '전체') params.append('airline', airline);

      // 2) API 호출 → { rows, summary } 형태로 반환됨
      const res = await fetch(`/api/admin/stats/group?${params}`);
      if (!res.ok) throw new Error('그룹 통계 조회 실패');
      const data = await res.json();

      // 3) rows는 배열이므로 map 사용 가능
      setRows(data.rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow p-8 bg-gray-50">
        {/* 필터 섹션 */}
        <div className="bg-white p-6 rounded-lg shadow-lg max-w-4xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">그룹별 통계</h2>
          <div className="mb-4 flex items-center space-x-4">
            {/* 시작일 */}
            <label>
              시작일:
              <input
                type="date"
                value={from}
                onChange={e=>setFrom(e.target.value)}
                className="ml-2 border rounded p-1"
              />
            </label>
            {/* 종료일 */}
            <label>
              종료일:
              <input
                type="date"
                value={to}
                onChange={e=>setTo(e.target.value)}
                className="ml-2 border rounded p-1"
              />
            </label>
            {/* 항공사 필터 */}
            <label>
              항공사:
              <select
                value={airline}
                onChange={e=>setAirline(e.target.value)}
                className="ml-2 border rounded p-1"
              >
                <option value="전체">전체</option>
                {airlineOptions.map(code=>(
                  <option key={code} value={code}>{code}</option>
                ))}
              </select>
            </label>
            {/* 조회 버튼 */}
            <button
              onClick={handleSearch}
              disabled={loading}
              className="ml-auto bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700"
            >
              {loading?'조회 중…':'조회'}
            </button>
          </div>
          {error && <p className="text-red-500 mb-4">{error}</p>}

          {/* 결과 테이블 */}
          <table className="min-w-full bg-white text-center">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2">항공사</th>
                <th className="px-4 py-2">예약 건수</th>
                <th className="px-4 py-2">매출 합계(₩)</th>
                <th className="px-4 py-2">취소 건수</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r,i)=>(
                <tr key={i} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2">{r.AIRLINE}</td>
                  <td className="px-4 py-2">{r.RESERVATIONS}</td>
                  <td className="px-4 py-2">₩{r.TOTALREVENUE.toLocaleString()}</td>
                  <td className="px-4 py-2">{r.CANCELLATIONS}</td>
                </tr>
              ))}
              {!rows.length&&!loading && (
                <tr><td colSpan={4} className="py-4">데이터가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

// Window Stats Page (Admin)
export function WindowStatsPage() {
  const [from, setFrom]       = useState('');
  const [to, setTo]           = useState('');
  const [seatClass, setSeatClass] = useState('전체');
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSearch = async () => {
    if (!from || !to) {
      alert('기간을 입력해주세요.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ from, to });
      if (seatClass !== '전체') params.append('seatClass', seatClass);
      const res = await fetch(`/api/admin/stats/window?${params}`);
      if (!res.ok) throw new Error('윈도우 통계 조회 실패');
      const data = await res.json();
      setRows(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow p-8 bg-gray-50">
        <div className="bg-white p-6 rounded-lg shadow-lg max-w-4xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">시간대별 통계</h2>
          <div className="mb-4 flex items-center space-x-4">
            <label>
              시작일:
              <input
                type="date"
                value={from}
                onChange={e => setFrom(e.target.value)}
                className="ml-2 border rounded p-1"
              />
            </label>
            <label>
              종료일:
              <input
                type="date"
                value={to}
                onChange={e => setTo(e.target.value)}
                className="ml-2 border rounded p-1"
              />
            </label>
            <label>
              좌석 등급:
              <select
                value={seatClass}
                onChange={e => setSeatClass(e.target.value)}
                className="ml-2 border rounded p-1"
              >
                <option>전체</option>
                <option>Economy</option>
                <option>Business</option>
              </select>
            </label>
            <button
              onClick={handleSearch}
              disabled={loading}
              className="ml-auto bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700"
            >
              {loading ? '조회 중…' : '조회'}
            </button>
          </div>
          {error && <p className="text-red-500 mb-4">{error}</p>}
          <table className="min-w-full bg-white text-center">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2">편명</th>
                <th className="px-4 py-2">좌석 등급</th>
                <th className="px-4 py-2">예약 건수</th>
                <th className="px-4 py-2">순위</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r,i) => (
                <tr key={i} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2">{r.FLIGHT}</td>
                  <td className="px-4 py-2">{r.SEATCLASS}</td>
                  <td className="px-4 py-2">{r.RESERVATIONS}</td>
                  <td className="px-4 py-2">{r.RANK}</td>
                </tr>
              ))}
              {rows.length === 0 && !loading && (
                <tr><td colSpan={4} className="py-4">데이터가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}