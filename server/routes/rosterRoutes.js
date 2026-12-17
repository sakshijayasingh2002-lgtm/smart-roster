import express from 'express';
import Roster from '../models/Roster.js';
import Employee from '../models/Employee.js';
import Brand from '../models/Brand.js';
import BrandProcess from '../models/BrandProcess.js';
import Assignment from '../models/Assignment.js';
import Holiday from '../models/Holiday.js';
import Leave from '../models/Leave.js';
import {
  generateRosterEntries,
  validateRoster,
  getPreviousMonthStr,
} from '../engine/rosterEngine.js';

const router = express.Router();

async function loadContextAndValidate(month, rosterDoc) {
  const prevMonthStr = getPreviousMonthStr(month);
  const [employees, brands, brandProcesses, assignments, holidays, leaves, prevRoster] =
    await Promise.all([
      Employee.find().populate('pod', 'name'),
      Brand.find(),
      BrandProcess.find().populate('brand', 'name'),
      Assignment.find(),
      Holiday.find(),
      Leave.find({ approved: true }),
      Roster.findOne({ month: prevMonthStr }),
    ]);

  const validation = validateRoster({
    month,
    entries: rosterDoc.entries,
    employees,
    brands,
    brandProcesses,
    assignments,
    holidays,
    leaves,
    prevMonthEntries: prevRoster ? prevRoster.entries : [],
  });

  return { employees, brands, brandProcesses, holidays, leaves, validation };
}


// Generate or regenerate roster for a month ('YYYY-MM')
router.post('/generate', async (req, res) => {
  try {
    const { month = '2026-12', preserveLocked = true } = req.body;
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ error: 'Invalid month format. Expected YYYY-MM.' });
    }

    const prevMonthStr = getPreviousMonthStr(month);
    const [employees, brandProcesses, assignments, holidays, leaves, existingRoster, prevRoster] =
      await Promise.all([
        Employee.find(),
        BrandProcess.find(),
        Assignment.find(),
        Holiday.find(),
        Leave.find({ approved: true }),
        Roster.findOne({ month }),
        Roster.findOne({ month: prevMonthStr }),
      ]);

    const { entries, holidayWorkEarned } = generateRosterEntries({
      month,
      employees,
      brandProcesses,
      assignments,
      holidays,
      leaves,
      existingEntries: preserveLocked && existingRoster ? existingRoster.entries : [],
      prevMonthEntries: prevRoster ? prevRoster.entries : [],
    });

    // Credit compOffCredits for employees who worked on a public holiday
    const creditUpdates = Object.entries(holidayWorkEarned)
      .filter(([, earned]) => earned > 0)
      .map(([empId, earned]) =>
        Employee.findByIdAndUpdate(empId, { $inc: { compOffCredits: earned } })
      );
    if (creditUpdates.length > 0) {
      await Promise.all(creditUpdates);
    }

    const roster = await Roster.findOneAndUpdate(
  { month },
  { month, status: 'draft', podReviewed: false, entries },
  { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const { validation } = await loadContextAndValidate(month, roster);

    res.json({
      success: true,
      month,
      status: roster.status,
      entryCount: roster.entries.length,
      holidayWorkEarned,
      validation,
      roster,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get roster by month ('YYYY-MM') with live validation
router.get('/:month', async (req, res) => {
  try {
    const { month } = req.params;
    const roster = await Roster.findOne({ month });
    if (!roster) {
      return res.status(404).json({ error: `No roster found for ${month}` });
    }

    const { validation } = await loadContextAndValidate(month, roster);
    res.json({ roster, validation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edit a single cell in the roster and re-validate live
router.patch('/:month/entry', async (req, res) => {
  try {
    const { month } = req.params;
    const { employeeId, date, status, brandProcessesCovered, locked } = req.body;

    const roster = await Roster.findOne({ month });
    if (!roster) {
      return res.status(404).json({ error: `No roster found for ${month}` });
    }

    const entry = roster.entries.find(
      (e) => e.employee.toString() === employeeId && e.date === date
    );
    if (!entry) {
      return res.status(404).json({ error: 'Roster cell not found' });
    }

    if (status !== undefined) entry.status = status;
    if (brandProcessesCovered !== undefined) entry.brandProcessesCovered = brandProcessesCovered;
    if (locked !== undefined) entry.locked = locked;

    await roster.save();

    const { validation } = await loadContextAndValidate(month, roster);
    res.json({ success: true, entry, validation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle roster status between draft and published
router.post('/:month/publish', async (req, res) => {
  try {
    const { month } = req.params;
    const { status = 'published' } = req.body;
    if (!['draft', 'published'].includes(status)) {
      return res.status(400).json({ error: 'Status must be draft or published' });
    }
    const roster = await Roster.findOneAndUpdate(
      { month },
      { status },
      { new: true }
    );
    if (!roster) {
      return res.status(404).json({ error: `No roster found for ${month}` });
    }
    res.json({ success: true, month: roster.month, status: roster.status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle Pod Lead review sign-off status
router.post('/:month/pod-review', async (req, res) => {
  try {
    const { month } = req.params;
    const { podReviewed = true } = req.body;
    const roster = await Roster.findOneAndUpdate(
      { month },
      { podReviewed },
      { new: true }
    );
    if (!roster) {
      return res.status(404).json({ error: `No roster found for ${month}` });
    }
    res.json({ success: true, month: roster.month, podReviewed: roster.podReviewed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;