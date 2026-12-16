import { useEffect, useState } from 'react';
import { apiFetch } from './api';
import MonthlyRosterTab from './components/MonthlyRosterTab';
import EmployeesPodsTab from './components/EmployeesPodsTab';
import BrandsProcessesTab from './components/BrandsProcessesTab';
import AssignmentsTab from './components/AssignmentsTab';
import HolidaysLeavesTab from './components/HolidaysLeavesTab';

const TABS = [
  { id: 'roster', label: 'Monthly Roster' },
  { id: 'employees', label: 'Employees & Pods' },
  { id: 'brands', label: 'Brands & Processes' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'leaves', label: 'Holidays & Leaves' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('roster');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  function notify(msg, isError = false) {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3500);
  }

  async function loadSummary() {
    try {
      setLoading(true);
      const res = await apiFetch('/api/setup/summary');
      setSummary(res);
    } catch (err) {
      notify(err.message, true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
  }, []);

  async function handleResetSeed() {
    if (!window.confirm('Reset database to default December 2026 sample data?')) return;
    try {
      await apiFetch('/api/setup/seed', { method: 'POST' });
      notify('Sample data reset successfully!');
      loadSummary();
    } catch (err) {
      notify(err.message, true);
    }
  }

  return (
    <div>
      <header className="topbar">
        <div>
          <h1>Smart Roster Management System</h1>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            {summary
              ? `${summary.counts.pods} Pods · ${summary.counts.employees} Employees · ${summary.counts.brands} Brands · ${summary.counts.brandProcesses} Processes`
              : 'Connecting to backend...'}
          </div>
        </div>
        <button className="btn btn-secondary" onClick={handleResetSeed}>
          Reset Demo Data
        </button>
      </header>

      <main className="container">
        {toast && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              background: toast.isError ? '#fee2e2' : '#dcfce7',
              color: toast.isError ? '#991b1b' : '#166534',
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          >
            {toast.msg}
          </div>
        )}

        <nav className="nav-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {loading && !summary ? (
          <div className="card">Loading management data...</div>
        ) : !summary ? (
          <div className="card">Could not connect to server. Check that your backend is running.</div>
        ) : (
          <>
            {activeTab === 'roster' && (
              <MonthlyRosterTab
                data={summary.data}
                onRefreshSetup={loadSummary}
                onNotify={notify}
              />
            )}
            {activeTab === 'employees' && (
              <EmployeesPodsTab data={summary.data} onRefresh={loadSummary} onNotify={notify} />
            )}
            {activeTab === 'brands' && (
              <BrandsProcessesTab data={summary.data} onRefresh={loadSummary} onNotify={notify} />
            )}
            {activeTab === 'assignments' && (
              <AssignmentsTab data={summary.data} onRefresh={loadSummary} onNotify={notify} />
            )}
            {activeTab === 'leaves' && (
              <HolidaysLeavesTab data={summary.data} onRefresh={loadSummary} onNotify={notify} />
            )}
          </>
        )}
      </main>
    </div>
  );
}