import express from 'express';
import Pod from '../models/Pod.js';
import Employee from '../models/Employee.js';
import Brand from '../models/Brand.js';
import BrandProcess from '../models/BrandProcess.js';
import Assignment from '../models/Assignment.js';
import Holiday from '../models/Holiday.js';
import Leave from '../models/Leave.js';
import Roster from '../models/Roster.js';
import { seedDatabase } from '../seedData.js';

const router = express.Router();

// Get full summary across all collections
router.get('/summary', async (req, res) => {
  try {
    const [pods, employees, brands, brandProcesses, assignments, holidays, leaves, rosters] =
      await Promise.all([
        Pod.find().populate('lead', 'name').sort({ name: 1 }),
        Employee.find().populate('pod', 'name').sort({ name: 1 }),
        Brand.find().sort({ name: 1 }),
        BrandProcess.find().populate('brand', 'name').sort({ process: 1 }),
        Assignment.find()
          .populate('employee', 'name')
          .populate({ path: 'brandProcess', populate: { path: 'brand', select: 'name' } }),
        Holiday.find().sort({ date: 1 }),
        Leave.find().populate('employee', 'name').sort({ date: 1 }),
        Roster.find().select('month status podReviewed createdAt'),
      ]);

    res.json({
      counts: {
        pods: pods.length,
        employees: employees.length,
        brands: brands.length,
        brandProcesses: brandProcesses.length,
        assignments: assignments.length,
        holidays: holidays.length,
        leaves: leaves.length,
        rosters: rosters.length,
      },
      data: { pods, employees, brands, brandProcesses, assignments, holidays, leaves, rosters },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Seed / Reset sample data
router.post('/seed', async (req, res) => {
  try {
    const counts = await seedDatabase();
    res.json({ success: true, message: 'Sample data seeded successfully!', counts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- PODS ---
router.post('/pods', async (req, res) => {
  try {
    const pod = await Pod.create(req.body);
    res.status(201).json(pod);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/pods/:id', async (req, res) => {
  try {
    const pod = await Pod.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(pod);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/pods/:id', async (req, res) => {
  try {
    await Pod.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- EMPLOYEES ---
router.post('/employees', async (req, res) => {
  try {
    const emp = await Employee.create(req.body);
    res.status(201).json(emp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/employees/:id', async (req, res) => {
  try {
    const emp = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(emp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/employees/:id', async (req, res) => {
  try {
    await Assignment.deleteMany({ employee: req.params.id });
    await Leave.deleteMany({ employee: req.params.id });
    await Employee.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- BRANDS ---
router.post('/brands', async (req, res) => {
  try {
    const brand = await Brand.create(req.body);
    res.status(201).json(brand);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/brands/:id', async (req, res) => {
  try {
    const bps = await BrandProcess.find({ brand: req.params.id });
    const bpIds = bps.map((b) => b._id);
    await Assignment.deleteMany({ brandProcess: { $in: bpIds } });
    await BrandProcess.deleteMany({ brand: req.params.id });
    await Brand.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- BRAND PROCESSES ---
router.post('/brand-processes', async (req, res) => {
  try {
    const bp = await BrandProcess.create(req.body);
    res.status(201).json(bp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/brand-processes/:id', async (req, res) => {
  try {
    const bp = await BrandProcess.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(bp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/brand-processes/:id', async (req, res) => {
  try {
    await Assignment.deleteMany({ brandProcess: req.params.id });
    await BrandProcess.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- ASSIGNMENTS ---
router.post('/assignments', async (req, res) => {
  try {
    const assignment = await Assignment.findOneAndUpdate(
      { employee: req.body.employee, brandProcess: req.body.brandProcess },
      { role: req.body.role || 'primary' },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(assignment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/assignments/:id', async (req, res) => {
  try {
    await Assignment.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- HOLIDAYS ---
router.post('/holidays', async (req, res) => {
  try {
    const holiday = await Holiday.create(req.body);
    res.status(201).json(holiday);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/holidays/:id', async (req, res) => {
  try {
    await Holiday.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- LEAVES & COMP-OFFS (with Live Roster Auto-Sync) ---
router.post('/leaves', async (req, res) => {
  try {
    const { employee, date, type = 'leave' } = req.body;
    const leave = await Leave.findOneAndUpdate(
      { employee, date },
      { type, approved: req.body.approved !== false },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Auto-sync with existing monthly roster if present
    let syncInfo = null;
    const monthStr = date.slice(0, 7);
    const roster = await Roster.findOne({ month: monthStr });

    if (roster) {
      const empEntry = roster.entries.find(
        (e) => e.employee.toString() === employee.toString() && e.date === date
      );

      if (empEntry) {
        const orphanedBps =
          empEntry.status === 'work' ? [...(empEntry.brandProcessesCovered || [])] : [];
        empEntry.status = type;
        empEntry.brandProcessesCovered = [];

        let reassignedCount = 0;

        // Try to re-route orphaned brand-processes to available backup/primary staff
        if (orphanedBps.length > 0) {
          const [employees, brandProcesses, assignments] = await Promise.all([
            Employee.find({ active: { $ne: false } }),
            BrandProcess.find({ _id: { $in: orphanedBps } }),
            Assignment.find({ brandProcess: { $in: orphanedBps } }),
          ]);

          const empMap = new Map(employees.map((e) => [e._id.toString(), e]));
          const dow = new Date(`${date}T00:00:00Z`).getUTCDay();

          for (const bp of brandProcesses) {
            const bpId = bp._id.toString();
            let required = bp.minimumStaff || 1;
            const dowOv = (bp.specialDayMinimums || []).find((s) => s.dayOfWeek === dow);
            const dateOv = (bp.specialDayMinimums || []).find((s) => s.date === date);
            if (dateOv) required = dateOv.minimumStaff;
            else if (dowOv) required = dowOv.minimumStaff;

            const currentCount = roster.entries.filter(
              (e) =>
                e.date === date &&
                e.status === 'work' &&
                (e.brandProcessesCovered || []).some((id) => id.toString() === bpId)
            ).length;

            if (currentCount < required) {
              const eligible = assignments
                .filter(
                  (a) =>
                    a.brandProcess.toString() === bpId &&
                    a.employee.toString() !== employee.toString()
                )
                .sort((a, b) => (a.role === 'primary' ? -1 : 1));

              for (const assign of eligible) {
                const candId = assign.employee.toString();
                const candEmp = empMap.get(candId);
                const candCell = roster.entries.find(
                  (e) => e.employee.toString() === candId && e.date === date
                );
                if (
                  candEmp &&
                  candCell &&
                  candCell.status === 'work' &&
                  (candCell.brandProcessesCovered || []).length < (candEmp.dailyCapacity || 4) &&
                  !(candCell.brandProcessesCovered || []).some((id) => id.toString() === bpId)
                ) {
                  candCell.brandProcessesCovered.push(bp._id);
                  reassignedCount++;
                  break;
                }
              }
            }
          }
        }

        await roster.save();
        syncInfo = { synced: true, month: monthStr, reassignedCount };
      }
    }

    res.status(201).json({ leave, syncInfo });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/leaves/:id', async (req, res) => {
  try {
    const leave = await Leave.findByIdAndDelete(req.params.id);
    if (leave) {
      const monthStr = leave.date.slice(0, 7);
      const [roster, isHoliday] = await Promise.all([
        Roster.findOne({ month: monthStr }),
        Holiday.exists({ date: leave.date }),
      ]);
      if (roster) {
        const entry = roster.entries.find(
          (e) => e.employee.toString() === leave.employee.toString() && e.date === leave.date
        );
        if (entry && (entry.status === 'leave' || entry.status === 'comp-off')) {
          entry.status = isHoliday ? 'holiday' : 'work';
          await roster.save();
        }
      }
    }
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
