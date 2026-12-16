import { useEffect, useState } from 'react';

function App() {
  const [serverStatus, setServerStatus] = useState('Connecting to server...');
  const [error, setError] = useState(null);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    fetch(`${apiUrl}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setServerStatus(`${data.message} (DB: ${data.dbState})`);
      })
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <h1>Smart Roster Management System</h1>
      <div
        style={{
          padding: '1rem',
          borderRadius: '8px',
          background: error ? '#fee2e2' : '#dcfce7',
          color: error ? '#991b1b' : '#166534',
        }}
      >
        <strong>Backend Status:</strong> {error ? `Failed — ${error}` : serverStatus}
      </div>
    </div>
  );
}

export default App;
