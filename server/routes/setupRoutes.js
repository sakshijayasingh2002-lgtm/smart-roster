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

// Quick summary endpoint to verify all 8 collections
router.get('/summary', async (req, res) => {
  try {
    const [pods, employees, brands, brandProcesses, assignments, holidays, leaves, rosters] =
      await Promise.all([
        Pod.find().populate('lead', 'name'),
        Employee.find().populate('pod', 'name'),
        Brand.find(),
        BrandProcess.find().populate('brand', 'name'),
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

// Test endpoint that inserts & reads 1 record of each model, then cleans up
router.post('/verify-models', async (req, res) => {
  try {
    const pod = await Pod.create({ name: '__Test Pod__' });
    const emp = await Employee.create({ name: '__Test Employee__', pod: pod._id, preferredOffDay: 0 });
    pod.lead = emp._id;
    await pod.save();

    const brand = await Brand.create({ name: '__Test Brand__' });
    const bp = await BrandProcess.create({
      brand: brand._id,
      process: 'CS',
      calendar: 'every_day',
      minimumStaff: 1,
    });
    const assignment = await Assignment.create({
      employee: emp._id,
      brandProcess: bp._id,
      role: 'primary',
    });
    const holiday = await Holiday.create({ date: '2099-01-01', name: '__Test Holiday__' });
    const leave = await Leave.create({
      employee: emp._id,
      date: '2099-01-02',
      type: 'leave',
      approved: true,
    });
    const roster = await Roster.create({
      month: '2099-01',
      status: 'draft',
      entries: [
        {
          employee: emp._id,
          date: '2099-01-03',
          status: 'work',
          brandProcessesCovered: [bp._id],
          locked: false,
        },
      ],
    });

    // Clean up test records so DB stays spotless for Step 4 seeding
    await Promise.all([
      Pod.deleteOne({ _id: pod._id }),
      Employee.deleteOne({ _id: emp._id }),
      Brand.deleteOne({ _id: brand._id }),
      BrandProcess.deleteOne({ _id: bp._id }),
      Assignment.deleteOne({ _id: assignment._id }),
      Holiday.deleteOne({ _id: holiday._id }),
      Leave.deleteOne({ _id: leave._id }),
      Roster.deleteOne({ _id: roster._id }),
    ]);

    res.json({
      success: true,
      message: 'All 8 data models created, validated, read, and cleaned up successfully!',
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Seed / Reset sample data endpoint (useful for local & live demo resets)
router.post('/seed', async (req, res) => {
  try {
    const counts = await seedDatabase();
    res.json({
      success: true,
      message: 'Sample data seeded successfully!',
      counts,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
