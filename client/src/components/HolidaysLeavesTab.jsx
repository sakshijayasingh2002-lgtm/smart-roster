import { useState } from 'react';
import { apiFetch } from '../api';

export default function HolidaysLeavesTab({ data, onRefresh, onNotify }) {
  const { holidays = [], leaves = [], employees = [] } = data;
  const [holidayForm, setHolidayForm] = useState({ date: '2026-12-26', name: '' });
  const [leaveForm, setLeaveForm] = useState({
    employee: employees[0]?._id || '',
    date: '2026-12-15',
    type: 'leave',
  });

  async function handleAddHoliday(e) {
    e.preventDefault();
    if (!holidayForm.date || !holidayForm.name.trim()) return;
    try {
      await apiFetch('/api/setup/holidays', {
        method: 'POST',
        body: JSON.stringify(holidayForm),
      });
      setHolidayForm({ ...holidayForm, name: '' });
      onNotify('Holiday added');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleDeleteHoliday(id) {
    try {
      await apiFetch(`/api/setup/holidays/${id}`, { method: 'DELETE' });
      onNotify('Holiday deleted');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleAddLeave(e) {
    e.preventDefault();
    const empId = leaveForm.employee || employees[0]?._id;
    if (!empId || !leaveForm.date) return;
    try {
      await apiFetch('/api/setup/leaves', {
        method: 'POST',
        body: JSON.stringify({ ...leaveForm, employee: empId, approved: true }),
      });
      onNotify('Leave / Comp-Off added');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleDeleteLeave(id) {
    try {
      await apiFetch(`/api/setup/leaves/${id}`, { method: 'DELETE' });
      onNotify('Leave removed');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  return (
    <div className="grid-2">
      <div className="card">
        <h2>Public Holidays ({holidays.length})</h2>
        <form className="form-row" onSubmit={handleAddHoliday}>
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={holidayForm.date}
              onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Holiday Name</label>
            <input
              placeholder="e.g., Boxing Day"
              value={holidayForm.name}
              onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
            />
          </div>
          <button className="btn btn-primary" type="submit">Add Holiday</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Holiday</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {holidays.map((h) => (
                <tr key={h._id}>
                  <td><strong>{h.date}</strong></td>
                  <td>{h.name}</td>
                  <td>
                    <button className="btn btn-danger" onClick={() => handleDeleteHoliday(h._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Approved Leaves & Comp-Offs ({leaves.length})</h2>
        <form className="form-row" onSubmit={handleAddLeave}>
          <div className="form-group">
            <label>Employee</label>
            <select
              value={leaveForm.employee || employees[0]?._id || ''}
              onChange={(e) => setLeaveForm({ ...leaveForm, employee: e.target.value })}
            >
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>{emp.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={leaveForm.date}
              onChange={(e) => setLeaveForm({ ...leaveForm, date: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select
              value={leaveForm.type}
              onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value })}
            >
              <option value="leave">Planned Leave</option>
              <option value="comp-off">Comp-Off</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit">Add</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Date</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((l) => (
                <tr key={l._id}>
                  <td><strong>{l.employee?.name}</strong></td>
                  <td>{l.date}</td>
                  <td>
                    <span className={`badge ${l.type === 'comp-off' ? 'badge-amber' : 'badge-red'}`}>
                      {l.type}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-danger" onClick={() => handleDeleteLeave(l._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}