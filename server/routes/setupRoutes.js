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
        Roster.find().select('month status createdAt'),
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

// --- LEAVES & COMP-OFFS ---
router.post('/leaves', async (req, res) => {
  try {
    const leave = await Leave.findOneAndUpdate(
      { employee: req.body.employee, date: req.body.date },
      { type: req.body.type || 'leave', approved: req.body.approved !== false },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(leave);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/leaves/:id', async (req, res) => {
  try {
    await Leave.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
