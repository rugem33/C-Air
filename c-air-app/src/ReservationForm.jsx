import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function ReservationForm({ flightNo, date /* '2025-06-02' 등 */ }) {
  const [seatOptions, setSeatOptions] = useState([]);
  const [seatClass, setSeatClass] = useState('');
  const [payment, setPayment] = useState(0);
  const navigate = useNavigate();

  // 1) 컴포넌트 마운트 시 가능한 seatClass만 한 번에 로드
  useEffect(() => {
    async function fetchSeats() {
      const res = await fetch(`/api/seats?flightNo=${flightNo}&date=${date}`);
      const json = await res.json();
      const classes = json.map(r => r.SEATCLASS);
      setSeatOptions(classes);
      if (classes.length) setSeatClass(classes[0]);
    }
    fetchSeats();
  }, [flightNo, date]);

  // 2) 선택 후 확인 클릭
  const handleConfirm = () => {
    navigate('/reserve/confirm', {
      state: { flightNo, date, seatClass, payment }
    });
  };

  return (
    <div>
      <h2>예약하기</h2>
      <label>
        좌석 등급:
        <select
          value={seatClass}
          onChange={e => setSeatClass(e.target.value)}
        >
          {seatOptions.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        결제 금액:
        <input 
          type="number" 
          value={payment} 
          onChange={e => setPayment(+e.target.value)} 
        />
      </label>
      <button onClick={handleConfirm}>확인</button>
    </div>
  );
}