import { useState } from 'react';
import { apiFetch } from '../api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function EmployeesPodsTab({ data, onRefresh, onNotify }) {
  const { pods = [], employees = [] } = data;
  const [podName, setPodName] = useState('');
  const [empForm, setEmpForm] = useState({
    name: '',
    pod: pods[0]?._id || '',
    preferredOffDay: '0',
    dailyCapacity: 4,
  });

  async function handleAddPod(e) {
    e.preventDefault();
    if (!podName.trim()) return;
    try {
      await apiFetch('/api/setup/pods', {
        method: 'POST',
        body: JSON.stringify({ name: podName.trim() }),
      });
      setPodName('');
      onNotify('Pod created');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleChangePodLead(podId, leadId) {
    try {
      await apiFetch(`/api/setup/pods/${podId}`, {
        method: 'PATCH',
        body: JSON.stringify({ lead: leadId || null }),
      });
      onNotify('Pod lead updated');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleAddEmployee(e) {
    e.preventDefault();
    const podId = empForm.pod || pods[0]?._id;
    if (!empForm.name.trim() || !podId) return;
    try {
      await apiFetch('/api/setup/employees', {
        method: 'POST',
        body: JSON.stringify({
          name: empForm.name.trim(),
          pod: podId,
          preferredOffDay: empForm.preferredOffDay === '' ? null : Number(empForm.preferredOffDay),
          dailyCapacity: Number(empForm.dailyCapacity) || 4,
        }),
      });
      setEmpForm({ ...empForm, name: '' });
      onNotify('Employee added');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleToggleActive(emp) {
    try {
      await apiFetch(`/api/setup/employees/${emp._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !emp.active }),
      });
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleDeleteEmployee(id) {
    try {
      await apiFetch(`/api/setup/employees/${id}`, { method: 'DELETE' });
      onNotify('Employee deleted');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  return (
    <div>
      <div className="card">
        <h2>Pods & Pod Leads ({pods.length})</h2>
        <form className="form-row" onSubmit={handleAddPod}>
          <div className="form-group">
            <label>New Pod Name</label>
            <input
              placeholder="e.g., Pod Gamma"
              value={podName}
              onChange={(e) => setPodName(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" type="submit">Add Pod</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pod Name</th>
                <th>Pod Lead</th>
                <th>Members</th>
              </tr>
            </thead>
            <tbody>
              {pods.map((pod) => {
                const members = employees.filter((e) => e.pod?._id === pod._id);
                return (
                  <tr key={pod._id}>
                    <td><strong>{pod.name}</strong></td>
                    <td>
                      <select
                        value={pod.lead?._id || ''}
                        onChange={(e) => handleChangePodLead(pod._id, e.target.value)}
                      >
                        <option value="">-- No Lead --</option>
                        {members.map((m) => (
                          <option key={m._id} value={m._id}>{m.name}</option>
                        ))}
                      </select>
                    </td>
                    <td>{members.length} employees</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Employees ({employees.length})</h2>
        <form className="form-row" onSubmit={handleAddEmployee}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              placeholder="e.g., Kabir Singh"
              value={empForm.name}
              onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Pod</label>
            <select
              value={empForm.pod || pods[0]?._id || ''}
              onChange={(e) => setEmpForm({ ...empForm, pod: e.target.value })}
            >
              {pods.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Preferred Off Day</label>
            <select
              value={empForm.preferredOffDay}
              onChange={(e) => setEmpForm({ ...empForm, preferredOffDay: e.target.value })}
            >
              <option value="">Flexible (No Preference)</option>
              {DAYS.map((d, idx) => (
                <option key={idx} value={idx}>{d}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Daily Capacity</label>
            <input
              type="number"
              min="1"
              max="8"
              style={{ width: '80px' }}
              value={empForm.dailyCapacity}
              onChange={(e) => setEmpForm({ ...empForm, dailyCapacity: e.target.value })}
            />
          </div>
          <button className="btn btn-primary" type="submit">Add Employee</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Pod</th>
                <th>Preferred Off</th>
                <th>Daily Capacity</th>
                <th>Comp-Off Credits</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id}>
                  <td><strong>{emp.name}</strong></td>
                  <td>{emp.pod?.name || '—'}</td>
                  <td>{emp.preferredOffDay !== null && emp.preferredOffDay !== undefined ? DAYS[emp.preferredOffDay] : 'Flexible'}</td>
                  <td>{emp.dailyCapacity} processes/day</td>
                  <td><span className="badge badge-amber">{emp.compOffCredits || 0}</span></td>
                  <td>
                    <span className={`badge ${emp.active !== false ? 'badge-green' : 'badge-gray'}`}>
                      {emp.active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <button className="btn btn-secondary" onClick={() => handleToggleActive(emp)}>
                      {emp.active !== false ? 'Deactivate' : 'Activate'}
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDeleteEmployee(emp._id)}>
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
