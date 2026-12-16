import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api';

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildMonthDays(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const list = [];
  for (let d = 1; d <= totalDays; d++) {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dow = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    list.push({ date, dow, dayNum: d });
  }
  return list;
}

export default function MonthlyRosterTab({ data, onRefreshSetup, onNotify }) {
  const { pods = [], employees = [], brandProcesses = [], assignments = [], holidays = [] } = data;

  const [month, setMonth] = useState('2026-12');
  const [podFilter, setPodFilter] = useState('all');
  const [preserveLocked, setPreserveLocked] = useState(true);
  const [roster, setRoster] = useState(null);
  const [validation, setValidation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showInfoWarnings, setShowInfoWarnings] = useState(false);

  // Cell editor modal state
  const [editingCell, setEditingCell] = useState(null); // { emp, date, status, brandProcessesCovered, locked }

  const days = useMemo(() => buildMonthDays(month), [month]);
  const holidayMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h.name])),
    [holidays]
  );

  const bpMap = useMemo(
    () => new Map(brandProcesses.map((bp) => [bp._id, bp])),
    [brandProcesses]
  );

  // Load existing roster whenever month changes
  useEffect(() => {
    let ignore = false;
    async function fetchRoster() {
      setBusy(true);
      try {
        const res = await apiFetch(`/api/rosters/${month}`);
        if (!ignore) {
          setRoster(res.roster);
          setValidation(res.validation);
        }
      } catch {
        if (!ignore) {
          setRoster(null);
          setValidation(null);
        }
      } finally {
        if (!ignore) setBusy(false);
      }
    }
    fetchRoster();
    return () => {
      ignore = true;
    };
  }, [month]);

  async function handleGenerate() {
    setBusy(true);
    try {
      const res = await apiFetch('/api/rosters/generate', {
        method: 'POST',
        body: JSON.stringify({ month, preserveLocked }),
      });
      setRoster(res.roster);
      setValidation(res.validation);
      onRefreshSetup();
      onNotify(`Generated ${month} roster (${res.entryCount} entries)`);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish() {
    if (!roster) return;
    const nextStatus = roster.status === 'published' ? 'draft' : 'published';
    setBusy(true);
    try {
      await apiFetch(`/api/rosters/${month}/publish`, {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus }),
      });
      setRoster({ ...roster, status: nextStatus });
      onNotify(`Roster marked as ${nextStatus.toUpperCase()}`);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  function openCellEditor(emp, date) {
    const entry = entryLookup.get(`${emp._id}_${date}`) || {
      employee: emp._id,
      date,
      status: 'work',
      brandProcessesCovered: [],
      locked: false,
    };
    setEditingCell({
      emp,
      date,
      status: entry.status,
      brandProcessesCovered: [...(entry.brandProcessesCovered || [])],
      locked: Boolean(entry.locked),
    });
  }

  function toggleProcessInEditor(bpId) {
    if (!editingCell) return;
    const exists = editingCell.brandProcessesCovered.includes(bpId);
    const updated = exists
      ? editingCell.brandProcessesCovered.filter((id) => id !== bpId)
      : [...editingCell.brandProcessesCovered, bpId];
    setEditingCell({ ...editingCell, brandProcessesCovered: updated });
  }

  async function handleSaveCell() {
    if (!editingCell || !roster) return;
    setBusy(true);
    try {
      const payload = {
        employeeId: editingCell.emp._id,
        date: editingCell.date,
        status: editingCell.status,
        brandProcessesCovered:
          editingCell.status === 'work' ? editingCell.brandProcessesCovered : [],
        locked: editingCell.locked,
      };
      const res = await apiFetch(`/api/rosters/${month}/entry`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      const updatedEntries = roster.entries.map((e) =>
        e.employee === payload.employeeId && e.date === payload.date ? res.entry : e
      );
      setRoster({ ...roster, entries: updatedEntries });
      setValidation(res.validation);
      setEditingCell(null);
      onNotify('Cell updated & validated');
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  // Index entries by `${empId}_${date}`
  const entryLookup = useMemo(() => {
    const map = new Map();
    if (roster?.entries) {
      for (const e of roster.entries) {
        map.set(`${e.employee}_${e.date}`, e);
      }
    }
    return map;
  }, [roster]);

  // Index error cells by `${empId}_${date}`
  const errorCells = useMemo(() => {
    const set = new Set();
    if (validation?.warnings) {
      for (const w of validation.warnings) {
        if (w.severity === 'error' && w.employeeId && w.date) {
          set.add(`${w.employeeId}_${w.date}`);
        }
      }
    }
    return set;
  }, [validation]);

  const visibleEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (e.active === false) return false;
      if (podFilter !== 'all' && e.pod?._id !== podFilter) return false;
      return true;
    });
  }, [employees, podFilter]);

  function handleExportCsv() {
    if (!roster) return;
    const header = ['Employee', 'Pod', ...days.map((d) => `${d.date} (${DAY_SHORT[d.dow]})`)];
    const rows = visibleEmployees.map((emp) => {
      const cells = days.map((d) => {
        const entry = entryLookup.get(`${emp._id}_${d.date}`);
        if (!entry) return '';
        if (entry.status !== 'work') return entry.status.toUpperCase();
        const bps = (entry.brandProcessesCovered || [])
          .map((id) => {
            const bp = bpMap.get(id);
            return bp ? `${bp.brand?.name}:${bp.process}` : '';
          })
          .filter(Boolean)
          .join(' + ');
        return bps ? `WORK (${bps})` : 'WORK';
      });
      return [emp.name, emp.pod?.name || '', ...cells];
    });

    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-roster-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const displayedWarnings = useMemo(() => {
    if (!validation?.warnings) return [];
    return showInfoWarnings
      ? validation.warnings
      : validation.warnings.filter((w) => w.severity === 'error');
  }, [validation, showInfoWarnings]);

  return (
    <div>
      {/* Top Action & Filter Bar */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '1rem',
          }}
        >
          <div className="form-row" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Roster Month</label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Filter by Pod</label>
              <select value={podFilter} onChange={(e) => setPodFilter(e.target.value)}>
                <option value="all">All Pods ({employees.length})</option>
                {pods.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.82rem',
                color: '#334155',
                paddingBottom: '0.45rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={preserveLocked}
                onChange={(e) => setPreserveLocked(e.target.checked)}
              />
              Preserve locked cells on regenerate
            </label>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {roster && (
              <span className={`badge ${roster.status === 'published' ? 'badge-green' : 'badge-amber'}`}>
                {roster.status.toUpperCase()}
              </span>
            )}
            <button className="btn btn-primary" disabled={busy} onClick={handleGenerate}>
              {busy ? 'Working...' : roster ? 'Regenerate Roster' : 'Generate Roster'}
            </button>
            {roster && (
              <>
                <button className="btn btn-secondary" disabled={busy} onClick={handleTogglePublish}>
                  {roster.status === 'published' ? 'Revert to Draft' : 'Publish Roster'}
                </button>
                <button className="btn btn-secondary" onClick={handleExportCsv}>
                  Export CSV
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Live Validation & Conflict Panel */}
      {validation && (
        <div
          className="card"
          style={{
            borderLeft: `4px solid ${validation.summary.isValid ? '#16a34a' : '#dc2626'}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <div>
              <strong style={{ fontSize: '0.95rem' }}>
                Constraint Validation:{' '}
                {validation.summary.isValid ? (
                  <span style={{ color: '#166534' }}>All Hard Constraints Passed (0 Errors)</span>
                ) : (
                  <span style={{ color: '#991b1b' }}>
                    {validation.summary.errors} Conflict(s) Detected
                  </span>
                )}
              </strong>
              <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: '#64748b' }}>
                ({validation.summary.info} soft preference notice(s))
              </span>
            </div>

            {validation.summary.info > 0 && (
              <button
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                onClick={() => setShowInfoWarnings(!showInfoWarnings)}
              >
                {showInfoWarnings ? 'Hide Soft Notices' : `Show Soft Notices (${validation.summary.info})`}
              </button>
            )}
          </div>

          {displayedWarnings.length > 0 && (
            <ul style={{ marginTop: '0.75rem', paddingLeft: '1.25rem', fontSize: '0.84rem' }}>
              {displayedWarnings.map((w, idx) => (
                <li
                  key={idx}
                  style={{
                    color: w.severity === 'error' ? '#991b1b' : '#475569',
                    marginBottom: '0.25rem',
                  }}
                >
                  <strong>[{w.type}]</strong> {w.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Main Monthly Roster Matrix */}
      {!roster ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>No Roster Generated for {month} Yet</h2>
          <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '1rem' }}>
            Click <strong>Generate Roster</strong> above to automatically schedule shifts, weekly offs,
            holiday coverage, and leave backups.
          </p>
          <button className="btn btn-primary" disabled={busy} onClick={handleGenerate}>
            Generate {month} Roster Now
          </button>
        </div>
      ) : (
        <>
          <div className="card">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.75rem',
                gap: '0.5rem',
              }}
            >
              <h2 style={{ marginBottom: 0 }}>
                Employee Schedule Grid — {month} (Click any cell to edit)
              </h2>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', fontSize: '0.75rem' }}>
                <span className="badge cell-work">WORK</span>
                <span className="badge cell-off">OFF</span>
                <span className="badge cell-leave">LEAVE</span>
                <span className="badge cell-comp-off">COMP-OFF</span>
                <span className="badge cell-holiday">HOLIDAY</span>
              </div>
            </div>

            <div className="roster-grid-wrap">
              <table className="roster-table">
                <thead>
                  <tr>
                    <th className="sticky-col" style={{ textAlign: 'left' }}>Employee</th>
                    {days.map((d) => {
                      const holidayName = holidayMap.get(d.date);
                      const isSun = d.dow === 0;
                      return (
                        <th
                          key={d.date}
                          title={holidayName || ''}
                          style={{
                            background: holidayName ? '#ede9fe' : isSun ? '#f1f5f9' : '#f8fafc',
                            color: holidayName ? '#5b21b6' : '#334155',
                          }}
                        >
                          <div>{d.dayNum}</div>
                          <div style={{ fontSize: '0.68rem', fontWeight: 500 }}>
                            {DAY_SHORT[d.dow]}
                          </div>
                          {holidayName && (
                            <div style={{ fontSize: '0.62rem', color: '#6d28d9' }}>★ Holiday</div>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {visibleEmployees.map((emp) => {
                    let workDays = 0;
                    let offDays = 0;
                    for (const d of days) {
                      const c = entryLookup.get(`${emp._id}_${d.date}`);
                      if (c?.status === 'work') workDays++;
                      else if (c) offDays++;
                    }

                    return (
                      <tr key={emp._id}>
                        <td className="sticky-col">
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{emp.name}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {emp.pod?.name} · {workDays}W / {offDays}O
                          </div>
                        </td>
                        {days.map((d) => {
                          const cell = entryLookup.get(`${emp._id}_${d.date}`);
                          if (!cell) return <td key={d.date}>—</td>;
                          const hasError = errorCells.has(`${emp._id}_${d.date}`);
                          return (
                            <td
                              key={d.date}
                              className={`roster-cell cell-${cell.status} ${hasError ? 'cell-error-ring' : ''}`}
                              onClick={() => openCellEditor(emp, d.date)}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  fontWeight: 700,
                                  fontSize: '0.68rem',
                                  textTransform: 'uppercase',
                                  marginBottom: '2px',
                                }}
                              >
                                <span>{cell.status}</span>
                                {cell.locked && <span title="Manually locked">🔒</span>}
                              </div>
                              {cell.status === 'work' &&
                                (cell.brandProcessesCovered || []).map((bpId) => {
                                  const bp = bpMap.get(bpId);
                                  if (!bp) return null;
                                  return (
                                    <span key={bpId} className="bp-chip">
                                      {bp.brand?.name?.slice(0, 4)}:{bp.process}
                                    </span>
                                  );
                                })}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daily Brand-Process Coverage Matrix */}
          <div className="card">
            <h2>Daily Brand-Process Coverage Verification ({month})</h2>
            <div className="roster-grid-wrap">
              <table className="roster-table">
                <thead>
                  <tr>
                    <th className="sticky-col" style={{ textAlign: 'left' }}>Brand — Process</th>
                    {days.map((d) => (
                      <th key={d.date} style={{ minWidth: '48px' }}>
                        <div>{d.dayNum}</div>
                        <div style={{ fontSize: '0.65rem' }}>{DAY_SHORT[d.dow]}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {brandProcesses.map((bp) => (
                    <tr key={bp._id}>
                      <td className="sticky-col">
                        <strong>{bp.brand?.name}</strong> — {bp.process}
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          Base min: {bp.minimumStaff}
                        </div>
                      </td>
                      {days.map((d) => {
                        const isHoliday = holidayMap.has(d.date);
                        const inactive =
                          (bp.calendar === 'off_holidays' && isHoliday) ||
                          (bp.calendar === 'off_sundays_and_holidays' &&
                            (d.dow === 0 || isHoliday));

                        if (inactive) {
                          return (
                            <td
                              key={d.date}
                              style={{
                                textAlign: 'center',
                                background: '#f8fafc',
                                color: '#94a3b8',
                              }}
                            >
                              —
                            </td>
                          );
                        }

                        let req = bp.minimumStaff || 1;
                        if (bp.specialDayMinimums?.length) {
                          const dateOv = bp.specialDayMinimums.find((s) => s.date === d.date);
                          const dowOv = bp.specialDayMinimums.find((s) => s.dayOfWeek === d.dow);
                          if (dateOv) req = dateOv.minimumStaff;
                          else if (dowOv) req = dowOv.minimumStaff;
                        }

                        let actual = 0;
                        for (const emp of employees) {
                          const c = entryLookup.get(`${emp._id}_${d.date}`);
                          if (
                            c?.status === 'work' &&
                            (c.brandProcessesCovered || []).includes(bp._id)
                          ) {
                            actual++;
                          }
                        }

                        const ok = actual >= req;
                        return (
                          <td
                            key={d.date}
                            style={{
                              textAlign: 'center',
                              fontWeight: 700,
                              background: ok ? '#dcfce7' : '#fee2e2',
                              color: ok ? '#166534' : '#991b1b',
                            }}
                          >
                            {actual}/{req}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Cell Editor Modal */}
      {editingCell && (
        <div className="modal-backdrop" onClick={() => setEditingCell(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '0.25rem' }}>
              Edit Shift — {editingCell.emp.name}
            </h2>
            <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '1rem' }}>
              Date: <strong>{editingCell.date}</strong> · Daily Capacity:{' '}
              <strong>{editingCell.emp.dailyCapacity || 4} processes</strong>
            </p>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Day Status</label>
              <select
                value={editingCell.status}
                onChange={(e) => setEditingCell({ ...editingCell, status: e.target.value })}
              >
                <option value="work">Work</option>
                <option value="off">Weekly Off</option>
                <option value="leave">Planned Leave</option>
                <option value="comp-off">Comp-Off</option>
                <option value="holiday">Public Holiday</option>
              </select>
            </div>

            {editingCell.status === 'work' && (
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#475569',
                    marginBottom: '0.4rem',
                  }}
                >
                  Brand-Processes Covered ({editingCell.brandProcessesCovered.length} /{' '}
                  {editingCell.emp.dailyCapacity || 4} capacity)
                </label>
                <div
                  style={{
                    maxHeight: '210px',
                    overflowY: 'auto',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    padding: '0.5rem',
                  }}
                >
                  {brandProcesses.map((bp) => {
                    const checked = editingCell.brandProcessesCovered.includes(bp._id);
                    const assign = assignments.find(
                      (a) =>
                        a.employee?._id === editingCell.emp._id &&
                        a.brandProcess?._id === bp._id
                    );
                    return (
                      <label
                        key={bp._id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.35rem 0.4rem',
                          borderBottom: '1px solid #f1f5f9',
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                        }}
                      >
                        <span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProcessInEditor(bp._id)}
                            style={{ marginRight: '0.5rem' }}
                          />
                          <strong>{bp.brand?.name}</strong> — {bp.process}
                        </span>
                        {assign && (
                          <span
                            className={`badge ${
                              assign.role === 'primary' ? 'badge-blue' : 'badge-purple'
                            }`}
                          >
                            {assign.role}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                marginBottom: '1.25rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={editingCell.locked}
                onChange={(e) => setEditingCell({ ...editingCell, locked: e.target.checked })}
              />
              Lock this cell (preserve during future roster regeneration)
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setEditingCell(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={busy} onClick={handleSaveCell}>
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}