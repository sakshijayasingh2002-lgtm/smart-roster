import { useState } from 'react';
import { apiFetch } from '../api';

const CALENDAR_LABELS = {
  every_day: 'Every Day (365)',
  off_holidays: 'Off Public Holidays',
  off_sundays_and_holidays: 'Off Sundays & Holidays',
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function BrandsProcessesTab({ data, onRefresh, onNotify }) {
  const { brands = [], brandProcesses = [] } = data;
  const [brandName, setBrandName] = useState('');
  const [bpForm, setBpForm] = useState({
    brand: brands[0]?._id || '',
    process: 'CS',
    calendar: 'every_day',
    minimumStaff: 1,
    spikeDay: '',
    spikeMin: 2,
  });

  async function handleAddBrand(e) {
    e.preventDefault();
    if (!brandName.trim()) return;
    try {
      await apiFetch('/api/setup/brands', {
        method: 'POST',
        body: JSON.stringify({ name: brandName.trim() }),
      });
      setBrandName('');
      onNotify('Brand created');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleDeleteBrand(id) {
    try {
      await apiFetch(`/api/setup/brands/${id}`, { method: 'DELETE' });
      onNotify('Brand removed');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleAddProcess(e) {
    e.preventDefault();
    const brandId = bpForm.brand || brands[0]?._id;
    if (!brandId || !bpForm.process.trim()) return;

    const specialDayMinimums =
      bpForm.spikeDay !== ''
        ? [{ dayOfWeek: Number(bpForm.spikeDay), minimumStaff: Number(bpForm.spikeMin) || 2 }]
        : [];

    try {
      await apiFetch('/api/setup/brand-processes', {
        method: 'POST',
        body: JSON.stringify({
          brand: brandId,
          process: bpForm.process.trim(),
          calendar: bpForm.calendar,
          minimumStaff: Number(bpForm.minimumStaff) || 1,
          specialDayMinimums,
        }),
      });
      onNotify('Brand process added');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function handleDeleteProcess(id) {
    try {
      await apiFetch(`/api/setup/brand-processes/${id}`, { method: 'DELETE' });
      onNotify('Process deleted');
      onRefresh();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  return (
    <div>
      <div className="card">
        <h2>Brands ({brands.length})</h2>
        <form className="form-row" onSubmit={handleAddBrand}>
          <div className="form-group">
            <label>New Brand Name</label>
            <input
              placeholder="e.g., NovaFit"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" type="submit">Add Brand</button>
        </form>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          {brands.map((b) => (
            <div
              key={b._id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.4rem 0.75rem',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
              }}
            >
              <strong>{b.name}</strong>
              <button className="btn btn-danger" onClick={() => handleDeleteBrand(b._id)}>×</button>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Brand Processes & Staffing Rules ({brandProcesses.length})</h2>
        <form className="form-row" onSubmit={handleAddProcess}>
          <div className="form-group">
            <label>Brand</label>
            <select
              value={bpForm.brand || brands[0]?._id || ''}
              onChange={(e) => setBpForm({ ...bpForm, brand: e.target.value })}
            >
              {brands.map((b) => (
                <option key={b._id} value={b._id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Process</label>
            <input
              placeholder="CS, NDR, ACC, Retention"
              value={bpForm.process}
              onChange={(e) => setBpForm({ ...bpForm, process: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Working Calendar</label>
            <select
              value={bpForm.calendar}
              onChange={(e) => setBpForm({ ...bpForm, calendar: e.target.value })}
            >
              <option value="every_day">Every Day (365)</option>
              <option value="off_holidays">Off Public Holidays</option>
              <option value="off_sundays_and_holidays">Off Sundays & Holidays</option>
            </select>
          </div>
          <div className="form-group">
            <label>Min Staff/Day</label>
            <input
              type="number"
              min="1"
              style={{ width: '80px' }}
              value={bpForm.minimumStaff}
              onChange={(e) => setBpForm({ ...bpForm, minimumStaff: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Spike Day (Optional)</label>
            <select
              value={bpForm.spikeDay}
              onChange={(e) => setBpForm({ ...bpForm, spikeDay: e.target.value })}
            >
              <option value="">None</option>
              {DAYS.map((d, idx) => (
                <option key={idx} value={idx}>{d}</option>
              ))}
            </select>
          </div>
          {bpForm.spikeDay !== '' && (
            <div className="form-group">
              <label>Spike Min Staff</label>
              <input
                type="number"
                min="1"
                style={{ width: '80px' }}
                value={bpForm.spikeMin}
                onChange={(e) => setBpForm({ ...bpForm, spikeMin: e.target.value })}
              />
            </div>
          )}
          <button className="btn btn-primary" type="submit">Add Process</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Brand</th>
                <th>Process</th>
                <th>Calendar Rule</th>
                <th>Min Staff</th>
                <th>Special Overrides</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {brandProcesses.map((bp) => (
                <tr key={bp._id}>
                  <td><strong>{bp.brand?.name}</strong></td>
                  <td><span className="badge badge-blue">{bp.process}</span></td>
                  <td>{CALENDAR_LABELS[bp.calendar] || bp.calendar}</td>
                  <td>{bp.minimumStaff} / day</td>
                  <td>
                    {bp.specialDayMinimums?.length > 0
                      ? bp.specialDayMinimums
                          .map((s) => `${s.date || DAYS[s.dayOfWeek]}: ${s.minimumStaff} staff`)
                          .join(', ')
                      : '—'}
                  </td>
                  <td>
                    <button className="btn btn-danger" onClick={() => handleDeleteProcess(bp._id)}>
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
