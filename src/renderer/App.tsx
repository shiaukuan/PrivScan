import React, { useState } from 'react';
import { ScanPage } from './pages/ScanPage';
import { SettingsPage } from './pages/SettingsPage';

type Page = 'scan' | 'settings';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('scan');

  return (
    <div className="app">
      <header className="header">
        <h1>PrivScan 個資掃描工具</h1>
        <nav className="nav">
          <button
            className={`nav-btn ${currentPage === 'scan' ? 'active' : ''}`}
            onClick={() => setCurrentPage('scan')}
          >
            掃描
          </button>
          <button
            className={`nav-btn ${currentPage === 'settings' ? 'active' : ''}`}
            onClick={() => setCurrentPage('settings')}
          >
            設定
          </button>
        </nav>
      </header>
      <main className="main-content">
        {currentPage === 'scan' && <ScanPage />}
        {currentPage === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

export default App;
