import { useState } from 'react';
import { apiFetch } from '../api';

export default function AssignmentsTab({ data, onRefresh, onNotify }) {
  const { employees = [], brandProcesses = [], assignments = [] } = data;
  const [form, setForm] = useState({
    employee: employees[0]?._id || '',
    brandProcess: brandProcesses[0]?._id || '',
    role: 'primary',
  });

  async function handleAdd(e) {
    e.preventDefault();
    const empId = form.employee || employees[0]?._id;
    const bpId = form.brandProcess || brandProcesses[0]?._id;
    if (!empId || !bpId) return;

    try {
      await apiFetch('/api/setup/assignments', {
        method: 'POST',
        body: JSON.stringify({ employee: empId, brandProcess: bpId, role: form.role }),
      });
      onNotify('Assignment saved');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleDelete(id) {
    try {
      await apiFetch(`/api/setup/assignments/${id}`, { method: 'DELETE' });
      onNotify('Assignment removed');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  return (
    <div className="card">
      <h2>Primary & Backup Responsibility Matrix ({assignments.length})</h2>
      <form className="form-row" onSubmit={handleAdd}>
        <div className="form-group">
          <label>Employee</label>
          <select
            value={form.employee || employees[0]?._id || ''}
            onChange={(e) => setForm({ ...form, employee: e.target.value })}
          >
            {employees.map((emp) => (
              <option key={emp._id} value={emp._id}>{emp.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Brand Process</label>
          <select
            value={form.brandProcess || brandProcesses[0]?._id || ''}
            onChange={(e) => setForm({ ...form, brandProcess: e.target.value })}
          >
            {brandProcesses.map((bp) => (
              <option key={bp._id} value={bp._id}>
                {bp.brand?.name} — {bp.process}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Role</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="primary">Primary</option>
            <option value="backup">Backup</option>
          </select>
        </div>
        <button className="btn btn-primary" type="submit">Assign</button>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Brand</th>
              <th>Process</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((a) => (
              <tr key={a._id}>
                <td><strong>{a.employee?.name}</strong></td>
                <td>{a.brandProcess?.brand?.name}</td>
                <td>{a.brandProcess?.process}</td>
                <td>
                  <span className={`badge ${a.role === 'primary' ? 'badge-blue' : 'badge-purple'}`}>
                    {a.role.toUpperCase()}
                  </span>
                </td>
                <td>
                  <button className="btn btn-danger" onClick={() => handleDelete(a._id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
