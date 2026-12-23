// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import {
  Header,
  Footer,
  HomePage,
  LoginPage,
  SignUpPage,
  FlightSearchPage,
  ReservationConfirmPage,
  CancellationPage,
  ReservationListPage,
  CancellationListPage,
  CombinedHistoryPage,
  GroupStatsPage,
  WindowStatsPage
} from './CairUI';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Header />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/search" element={<FlightSearchPage />} />
            <Route path="/reservation/confirm" element={<ReservationConfirmPage />} />
            <Route path="/cancel" element={<CancellationPage />} />
            <Route path="/reservations/list" element={<ReservationListPage />} />
            <Route path="/reservations/cancellations" element={<CancellationListPage />} />
            <Route path="/reservations/combined" element={<CombinedHistoryPage />} />
            <Route path="/admin/stats/group" element={<GroupStatsPage />} />
            <Route path="/admin/stats/window" element={<WindowStatsPage />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </AuthProvider>
  );
}
