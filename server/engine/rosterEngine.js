/**
 * Pure Scheduling & Validation Engine for Smart Roster Management System
 * Decoupled from Express/Mongoose models so it operates cleanly on plain JS data.
 */

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getDaysInMonth(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days = [];
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayOfWeek = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    days.push({ date: dateStr, dayOfWeek, dayNum: d });
  }
  return days;
}

function getPreviousMonthStr(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
}

function isProcessActiveOnDay(bp, dayOfWeek, isHoliday) {
  if (bp.calendar === 'off_holidays' && isHoliday) return false;
  if (bp.calendar === 'off_sundays_and_holidays' && (dayOfWeek === 0 || isHoliday)) return false;
  return true;
}

function getRequiredStaff(bp, dateStr, dayOfWeek) {
  if (Array.isArray(bp.specialDayMinimums) && bp.specialDayMinimums.length > 0) {
    const dateOverride = bp.specialDayMinimums.find((s) => s.date === dateStr);
    if (dateOverride) return dateOverride.minimumStaff;
    const dowOverride = bp.specialDayMinimums.find(
      (s) => s.dayOfWeek !== undefined && s.dayOfWeek !== null && s.dayOfWeek === dayOfWeek
    );
    if (dowOverride) return dowOverride.minimumStaff;
  }
  return bp.minimumStaff || 1;
}

/**
 * Generates roster entries for a given month ('YYYY-MM').
 */
export function generateRosterEntries({
  month,
  employees,
  brandProcesses,
  assignments,
  holidays,
  leaves,
  existingEntries = [],
  prevMonthEntries = [],
}) {
  const days = getDaysInMonth(month);
  const activeEmployees = employees.filter((e) => e.active !== false);

  const holidaySet = new Set(holidays.map((h) => h.date));
  const leaveMap = new Map();
  for (const l of leaves) {
    if (l.approved !== false) {
      leaveMap.set(`${l.employee.toString()}_${l.date}`, l.type || 'leave');
    }
  }

  // Preserve locked entries if regenerating
  const lockedMap = new Map();
  for (const entry of existingEntries) {
    if (entry.locked) {
      lockedMap.set(`${entry.employee.toString()}_${entry.date}`, {
        employee: entry.employee.toString(),
        date: entry.date,
        status: entry.status,
        brandProcessesCovered: (entry.brandProcessesCovered || []).map((id) => id.toString()),
        locked: true,
      });
    }
  }

  // Map assignments by brandProcess and by employee (both primary and all)
  const bpAssignments = new Map(); // bpId -> { primary: empId[], backup: empId[] }
  const empPrimaryBps = new Map(); // empId -> Set<bpId>
  const empAllBps = new Map(); // empId -> Set<bpId>

  for (const bp of brandProcesses) {
    bpAssignments.set(bp._id.toString(), { primary: [], backup: [] });
  }
  for (const emp of activeEmployees) {
    const id = emp._id.toString();
    empPrimaryBps.set(id, new Set());
    empAllBps.set(id, new Set());
  }
  for (const a of assignments) {
    const bpId = a.brandProcess.toString();
    const empId = a.employee.toString();
    if (!bpAssignments.has(bpId) || !empAllBps.has(empId)) continue;
    empAllBps.get(empId).add(bpId);
    if (a.role === 'primary') {
      bpAssignments.get(bpId).primary.push(empId);
      empPrimaryBps.get(empId).add(bpId);
    } else {
      bpAssignments.get(bpId).backup.push(empId);
    }
  }

  // Calculate trailing consecutive workdays from previous month (last 6 days)
  const trailingStreak = new Map();
  for (const emp of activeEmployees) {
    const empId = emp._id.toString();
    const prevEmpDays = prevMonthEntries
      .filter((e) => e.employee.toString() === empId)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-6);
    let streak = 0;
    for (let i = prevEmpDays.length - 1; i >= 0; i--) {
      if (prevEmpDays[i].status === 'work') streak++;
      else break;
    }
    trailingStreak.set(empId, streak);
  }

  // Initialize grid
  const grid = new Map();
  for (const emp of activeEmployees) {
    const empId = emp._id.toString();
    const empDays = new Map();
    for (const d of days) {
      const key = `${empId}_${d.date}`;
      if (lockedMap.has(key)) {
        empDays.set(d.date, lockedMap.get(key));
      } else if (leaveMap.has(key)) {
        empDays.set(d.date, {
          employee: empId,
          date: d.date,
          status: leaveMap.get(key),
          brandProcessesCovered: [],
          locked: false,
        });
      } else if (holidaySet.has(d.date)) {
        empDays.set(d.date, {
          employee: empId,
          date: d.date,
          status: 'holiday',
          brandProcessesCovered: [],
          locked: false,
        });
      } else {
        empDays.set(d.date, {
          employee: empId,
          date: d.date,
          status: 'work',
          brandProcessesCovered: [],
          locked: false,
        });
      }
    }
    grid.set(empId, empDays);
  }

  // Helper: check if giving an employee an 'off' on `date` keeps ALL assigned processes (primary & backup) viable
  function canSafelyTakeOff(empId, dateStr, dayOfWeek) {
    const isHoliday = holidaySet.has(dateStr);
    const assignedBps = empAllBps.get(empId) || new Set();

    for (const bp of brandProcesses) {
      const bpId = bp._id.toString();
      if (!assignedBps.has(bpId)) continue;
      if (!isProcessActiveOnDay(bp, dayOfWeek, isHoliday)) continue;

      const required = getRequiredStaff(bp, dateStr, dayOfWeek);
      const { primary, backup } = bpAssignments.get(bpId);

      let availableCount = 0;
      for (const candidateId of [...primary, ...backup]) {
        if (candidateId === empId) continue;
        const cell = grid.get(candidateId)?.get(dateStr);
        if (cell && cell.status === 'work') {
          availableCount++;
        }
      }
      if (availableCount < required) {
        return false;
      }
    }
    return true;
  }

  // Step A: Assign weekly offs cleanly so nobody exceeds 6 consecutive working days
  for (const emp of activeEmployees) {
    const empId = emp._id.toString();
    const empDays = grid.get(empId);
    let streak = trailingStreak.get(empId) || 0;

    for (let i = 0; i < days.length; i++) {
      const d = days[i];
      const cell = empDays.get(d.date);

      if (
        cell.status === 'leave' ||
        cell.status === 'comp-off' ||
        cell.status === 'holiday' ||
        cell.status === 'off'
      ) {
        streak = 0;
        continue;
      }

      const isPreferred = emp.preferredOffDay !== null && emp.preferredOffDay === d.dayOfWeek;
      const mustTakeOffForStreak = streak >= 6;
      // For flexible employees (preferredOffDay === null), look for a safe off day between streak 4 and 6
      const flexibleWindow = emp.preferredOffDay === null && streak >= 4;

      if (mustTakeOffForStreak && !cell.locked) {
        cell.status = 'off';
        streak = 0;
        continue;
      }

      if ((isPreferred || flexibleWindow) && !cell.locked) {
        if (canSafelyTakeOff(empId, d.date, d.dayOfWeek)) {
          cell.status = 'off';
          streak = 0;
          continue;
        } else if (isPreferred) {
          // Shift preferred off day up to 2 days ahead if needed for coverage
          for (let lookahead = 1; lookahead <= 2 && i + lookahead < days.length; lookahead++) {
            const futureDay = days[i + lookahead];
            const futureCell = empDays.get(futureDay.date);
            if (
              futureCell.status === 'work' &&
              !futureCell.locked &&
              streak + lookahead <= 6 &&
              canSafelyTakeOff(empId, futureDay.date, futureDay.dayOfWeek)
            ) {
              futureCell.status = 'off';
              break;
            }
          }
        }
      }

      streak++;
    }
  }

  // Step B: Assign Brand-Processes per day (Primary first, Backup second)
  const totalWorkLoads = new Map(activeEmployees.map((e) => [e._id.toString(), 0]));
  const holidayWorkEarned = new Map(activeEmployees.map((e) => [e._id.toString(), 0]));

  for (const emp of activeEmployees) {
    const empId = emp._id.toString();
    for (const d of days) {
      const cell = grid.get(empId).get(d.date);
      if (cell.locked && cell.status === 'work') {
        totalWorkLoads.set(empId, totalWorkLoads.get(empId) + cell.brandProcessesCovered.length);
      }
    }
  }

  for (const d of days) {
    const isHoliday = holidaySet.has(d.date);

    // Staff processes with fewer total eligible staff or higher minimums first
    const sortedBps = [...brandProcesses].sort((a, b) => {
      const reqB = getRequiredStaff(b, d.date, d.dayOfWeek);
      const reqA = getRequiredStaff(a, d.date, d.dayOfWeek);
      if (reqB !== reqA) return reqB - reqA;
      const poolA = bpAssignments.get(a._id.toString());
      const poolB = bpAssignments.get(b._id.toString());
      return poolA.primary.length + poolA.backup.length - (poolB.primary.length + poolB.backup.length);
    });

    for (const bp of sortedBps) {
      const bpId = bp._id.toString();
      if (!isProcessActiveOnDay(bp, d.dayOfWeek, isHoliday)) continue;

      const required = getRequiredStaff(bp, d.date, d.dayOfWeek);
      const { primary, backup } = bpAssignments.get(bpId);

      let assignedCount = 0;
      const alreadyAssignedToday = new Set();
      for (const emp of activeEmployees) {
        const empId = emp._id.toString();
        const cell = grid.get(empId).get(d.date);
        if (cell.status === 'work' && cell.brandProcessesCovered.includes(bpId)) {
          assignedCount++;
          alreadyAssignedToday.add(empId);
        }
      }

      const pickFromPool = (pool, allowHolidayCallIn = false) => {
        const candidates = pool
          .filter((empId) => !alreadyAssignedToday.has(empId))
          .map((empId) => {
            const emp = activeEmployees.find((e) => e._id.toString() === empId);
            const cell = grid.get(empId).get(d.date);
            return { emp, empId, cell };
          })
          .filter(({ emp, cell }) => {
            if (!emp || !cell) return false;
            if (cell.locked) return false;
            if (cell.brandProcessesCovered.length >= (emp.dailyCapacity || 4)) return false;
            if (cell.status === 'work') return true;
            if (allowHolidayCallIn && cell.status === 'holiday') return true;
            return false;
          })
          .sort((a, b) => {
            if (a.cell.status !== b.cell.status) {
              return a.cell.status === 'work' ? -1 : 1;
            }
            const diffToday = a.cell.brandProcessesCovered.length - b.cell.brandProcessesCovered.length;
            if (diffToday !== 0) return diffToday;
            return (totalWorkLoads.get(a.empId) || 0) - (totalWorkLoads.get(b.empId) || 0);
          });

        for (const { empId, cell } of candidates) {
          if (assignedCount >= required) break;
          if (cell.status === 'holiday') {
            cell.status = 'work';
            holidayWorkEarned.set(empId, (holidayWorkEarned.get(empId) || 0) + 1);
          }
          cell.brandProcessesCovered.push(bpId);
          alreadyAssignedToday.add(empId);
          totalWorkLoads.set(empId, (totalWorkLoads.get(empId) || 0) + 1);
          assignedCount++;
        }
      };

      pickFromPool(primary, false);
      if (assignedCount < required) pickFromPool(backup, false);
      if (assignedCount < required && isHoliday) {
        pickFromPool(primary, true);
        if (assignedCount < required) pickFromPool(backup, true);
      }
    }

    // Step C: Attach remaining active primary processes for working employees within daily capacity
    for (const emp of activeEmployees) {
      const empId = emp._id.toString();
      const cell = grid.get(empId).get(d.date);
      if (cell.status !== 'work' || cell.locked) continue;

      for (const bpId of empPrimaryBps.get(empId)) {
        if (cell.brandProcessesCovered.length >= (emp.dailyCapacity || 4)) break;
        if (cell.brandProcessesCovered.includes(bpId)) continue;
        const bp = brandProcesses.find((b) => b._id.toString() === bpId);
        if (bp && isProcessActiveOnDay(bp, d.dayOfWeek, isHoliday)) {
          cell.brandProcessesCovered.push(bpId);
        }
      }
    }
  }

  const entries = [];
  for (const emp of activeEmployees) {
    const empId = emp._id.toString();
    for (const d of days) {
      entries.push(grid.get(empId).get(d.date));
    }
  }

  return {
    entries,
    holidayWorkEarned: Object.fromEntries(holidayWorkEarned),
  };
}

/**
 * Validates a roster against all hard constraints and soft preferences.
 */
export function validateRoster({
  month,
  entries,
  employees,
  brands = [],
  brandProcesses,
  holidays,
  leaves,
  prevMonthEntries = [],
}) {
  const warnings = [];
  const days = getDaysInMonth(month);
  const holidaySet = new Set(holidays.map((h) => h.date));
  const brandNameMap = new Map(brands.map((b) => [b._id.toString(), b.name]));

  const leaveMap = new Map();
  for (const l of leaves) {
    if (l.approved !== false) {
      leaveMap.set(`${l.employee.toString()}_${l.date}`, l.type || 'leave');
    }
  }

  const cellMap = new Map();
  const entriesByDate = new Map();
  for (const d of days) entriesByDate.set(d.date, []);

  for (const entry of entries) {
    const empId = entry.employee.toString();
    cellMap.set(`${empId}_${entry.date}`, entry);
    if (entriesByDate.has(entry.date)) {
      entriesByDate.get(entry.date).push(entry);
    }
  }

  // 1. Check daily brand-process minimum coverage
  for (const d of days) {
    const isHoliday = holidaySet.has(d.date);
    const dayEntries = entriesByDate.get(d.date) || [];

    for (const bp of brandProcesses) {
      if (!isProcessActiveOnDay(bp, d.dayOfWeek, isHoliday)) continue;
      const bpId = bp._id.toString();
      const required = getRequiredStaff(bp, d.date, d.dayOfWeek);
      const actual = dayEntries.filter(
        (e) =>
          e.status === 'work' &&
          (e.brandProcessesCovered || []).some((id) => id.toString() === bpId)
      ).length;

      if (actual < required) {
        const bName =
          (bp.brand && typeof bp.brand === 'object' ? bp.brand.name : null) ||
          brandNameMap.get(bp.brand?.toString()) ||
          'Brand';
        warnings.push({
          type: 'UNDERSTAFFED',
          severity: 'error',
          date: d.date,
          brandProcessId: bpId,
          message: `${bName} (${bp.process}) on ${d.date} has ${actual}/${required} staff assigned.`,
        });
      }
    }
  }

  // 2. Per-employee checks: 6-day streak, daily capacity, leave conflicts, preferred off-day
  for (const emp of employees.filter((e) => e.active !== false)) {
    const empId = emp._id.toString();

    const prevEmpDays = prevMonthEntries
      .filter((e) => e.employee.toString() === empId)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-6);
    let consecutiveWork = 0;
    for (let i = prevEmpDays.length - 1; i >= 0; i--) {
      if (prevEmpDays[i].status === 'work') consecutiveWork++;
      else break;
    }

    for (const d of days) {
      const cell = cellMap.get(`${empId}_${d.date}`);
      if (!cell) continue;

      const approvedLeaveType = leaveMap.get(`${empId}_${d.date}`);
      if (approvedLeaveType && cell.status === 'work') {
        warnings.push({
          type: 'LEAVE_CONFLICT',
          severity: 'error',
          date: d.date,
          employeeId: empId,
          message: `${emp.name} is scheduled to work on ${d.date} despite an approved ${approvedLeaveType}.`,
        });
      }

      if (cell.status === 'work') {
        consecutiveWork++;
        if (consecutiveWork > 6) {
          warnings.push({
            type: 'MAX_CONSECUTIVE_DAYS',
            severity: 'error',
            date: d.date,
            employeeId: empId,
            message: `${emp.name} has worked ${consecutiveWork} consecutive days as of ${d.date} (max 6 allowed).`,
          });
        }
      } else {
        consecutiveWork = 0;
      }

      const load = (cell.brandProcessesCovered || []).length;
      const cap = emp.dailyCapacity || 4;
      if (cell.status === 'work' && load > cap) {
        warnings.push({
          type: 'CAPACITY_OVERLOAD',
          severity: 'error',
          date: d.date,
          employeeId: empId,
          message: `${emp.name} is assigned ${load} overlapping processes on ${d.date} (daily capacity: ${cap}).`,
        });
      }

      if (
        emp.preferredOffDay !== null &&
        emp.preferredOffDay === d.dayOfWeek &&
        cell.status === 'work'
      ) {
        warnings.push({
          type: 'PREFERRED_OFF_MISSED',
          severity: 'info',
          date: d.date,
          employeeId: empId,
          message: `${emp.name} worked on their preferred off-day (${DAY_NAMES[d.dayOfWeek]}, ${d.date}) to maintain coverage.`,
        });
      }
    }
  }

  const summary = {
    totalWarnings: warnings.length,
    errors: warnings.filter((w) => w.severity === 'error').length,
    info: warnings.filter((w) => w.severity === 'info').length,
    isValid: warnings.filter((w) => w.severity === 'error').length === 0,
  };

  return { summary, warnings };
}

export { getPreviousMonthStr };
