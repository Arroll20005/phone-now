import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import StorePage from './pages/StorePage';
import AdminPage from './pages/AdminPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />
        <Routes>
          <Route path="/" element={<StorePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <footer className="footer">
          <div className="container">
            <span>PhoneNow &copy; {new Date().getFullYear()} — Tienda de Smartphones</span>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
