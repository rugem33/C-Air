// 기존의 Express/route require 부분은 모두 삭제하고, 표준 CRA 진입점으로 교체합니다.

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';            // Tailwind나 기본 CSS import
import App from './App';
import { AuthProvider } from './AuthContext'; // 로그인 상태 관리용 Context
import reportWebVitals from './reportWebVitals';  // CRA 생성시 기본 포함


const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);

// 성능 측정용(필요 없으면 지우셔도 됩니다)
reportWebVitals();
