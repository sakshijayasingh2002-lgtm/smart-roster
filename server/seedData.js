import Pod from './models/Pod.js';
import Employee from './models/Employee.js';
import Brand from './models/Brand.js';
import BrandProcess from './models/BrandProcess.js';
import Assignment from './models/Assignment.js';
import Holiday from './models/Holiday.js';
import Leave from './models/Leave.js';
import Roster from './models/Roster.js';

export async function seedDatabase() {
  // 1. Clear existing collections for a clean reset
  await Promise.all([
    Roster.deleteMany({}),
    Leave.deleteMany({}),
    Holiday.deleteMany({}),
    Assignment.deleteMany({}),
    BrandProcess.deleteMany({}),
    Brand.deleteMany({}),
    Employee.deleteMany({}),
    Pod.deleteMany({}),
  ]);

  // 2. Create Pods
  const [podAlpha, podBeta] = await Pod.create([
    { name: 'Pod Alpha' },
    { name: 'Pod Beta' },
  ]);

  // 3. Create Employees (0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat)
  const employees = await Employee.create([
    // Pod Alpha (5 members)
    { name: 'Aarav Sharma', pod: podAlpha._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 1 }, // Lead
    { name: 'Priya Nair', pod: podAlpha._id, preferredOffDay: 3, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Rohan Verma', pod: podAlpha._id, preferredOffDay: 6, dailyCapacity: 4, compOffCredits: 2 },
    { name: 'Sneha Kulkarni', pod: podAlpha._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Vikram Joshi', pod: podAlpha._id, preferredOffDay: null, dailyCapacity: 3, compOffCredits: 1 },

    // Pod Beta (5 members)
    { name: 'Ananya Menon', pod: podBeta._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 1 }, // Lead
    { name: 'Karthik Reddy', pod: podBeta._id, preferredOffDay: 2, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Meera Iyer', pod: podBeta._id, preferredOffDay: 5, dailyCapacity: 4, compOffCredits: 1 },
    { name: 'Devansh Patel', pod: podBeta._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Neha Gupta', pod: podBeta._id, preferredOffDay: 4, dailyCapacity: 3, compOffCredits: 0 },
  ]);

  const empMap = Object.fromEntries(employees.map((e) => [e.name, e]));

  // Assign Pod Leads
  podAlpha.lead = empMap['Aarav Sharma']._id;
  podBeta.lead = empMap['Ananya Menon']._id;
  await Promise.all([podAlpha.save(), podBeta.save()]);

  // 4. Create Brands
  const [auraSkin, voltGear, pureBite, urbanNest] = await Brand.create([
    { name: 'AuraSkin' },
    { name: 'VoltGear' },
    { name: 'PureBite' },
    { name: 'UrbanNest' },
  ]);

  // 5. Create Brand Processes
  const brandProcesses = await BrandProcess.create([
    // AuraSkin
    { brand: auraSkin._id, process: 'CS', calendar: 'every_day', minimumStaff: 2 },
    {
      brand: auraSkin._id,
      process: 'NDR',
      calendar: 'off_sundays_and_holidays',
      minimumStaff: 1,
      specialDayMinimums: [{ dayOfWeek: 1, minimumStaff: 2 }], // Extra Monday NDR spike
    },
    { brand: auraSkin._id, process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    // VoltGear
    { brand: voltGear._id, process: 'CS', calendar: 'every_day', minimumStaff: 2 },
    { brand: voltGear._id, process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },
    { brand: voltGear._id, process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    // PureBite
    { brand: pureBite._id, process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: pureBite._id, process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },
    { brand: pureBite._id, process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },

    // UrbanNest
    { brand: urbanNest._id, process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: urbanNest._id, process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },
  ]);

  const bpKey = (brandName, proc) => `${brandName}:${proc}`;
  const brandNameById = {
    [auraSkin._id.toString()]: 'AuraSkin',
    [voltGear._id.toString()]: 'VoltGear',
    [pureBite._id.toString()]: 'PureBite',
    [urbanNest._id.toString()]: 'UrbanNest',
  };
  const bpMap = Object.fromEntries(
    brandProcesses.map((bp) => [bpKey(brandNameById[bp.brand.toString()], bp.process), bp])
  );

  // 6. Create Primary & Backup Assignments
  const assignmentSpecs = [
    // AuraSkin:CS (min 2)
    ['Aarav Sharma', 'AuraSkin:CS', 'primary'],
    ['Priya Nair', 'AuraSkin:CS', 'primary'],
    ['Sneha Kulkarni', 'AuraSkin:CS', 'backup'],
    ['Vikram Joshi', 'AuraSkin:CS', 'backup'],

    // AuraSkin:NDR (min 1, Mon 2)
    ['Rohan Verma', 'AuraSkin:NDR', 'primary'],
    ['Sneha Kulkarni', 'AuraSkin:NDR', 'primary'],
    ['Aarav Sharma', 'AuraSkin:NDR', 'backup'],

    // AuraSkin:ACC (min 1)
    ['Sneha Kulkarni', 'AuraSkin:ACC', 'primary'],
    ['Priya Nair', 'AuraSkin:ACC', 'backup'],

    // VoltGear:CS (min 2)
    ['Ananya Menon', 'VoltGear:CS', 'primary'],
    ['Karthik Reddy', 'VoltGear:CS', 'primary'],
    ['Devansh Patel', 'VoltGear:CS', 'backup'],
    ['Meera Iyer', 'VoltGear:CS', 'backup'],

    // VoltGear:Retention (min 1)
    ['Meera Iyer', 'VoltGear:Retention', 'primary'],
    ['Ananya Menon', 'VoltGear:Retention', 'backup'],

    // VoltGear:NDR (min 1)
    ['Devansh Patel', 'VoltGear:NDR', 'primary'],
    ['Karthik Reddy', 'VoltGear:NDR', 'backup'],

    // PureBite:CS (min 1)
    ['Vikram Joshi', 'PureBite:CS', 'primary'],
    ['Rohan Verma', 'PureBite:CS', 'backup'],
    ['Aarav Sharma', 'PureBite:CS', 'backup'],

    // PureBite:ACC (min 1)
    ['Priya Nair', 'PureBite:ACC', 'primary'],
    ['Vikram Joshi', 'PureBite:ACC', 'backup'],

    // PureBite:Retention (min 1)
    ['Rohan Verma', 'PureBite:Retention', 'primary'],
    ['Sneha Kulkarni', 'PureBite:Retention', 'backup'],

    // UrbanNest:CS (min 1)
    ['Neha Gupta', 'UrbanNest:CS', 'primary'],
    ['Devansh Patel', 'UrbanNest:CS', 'backup'],
    ['Ananya Menon', 'UrbanNest:CS', 'backup'],

    // UrbanNest:NDR (min 1)
    ['Karthik Reddy', 'UrbanNest:NDR', 'primary'],
    ['Neha Gupta', 'UrbanNest:NDR', 'backup'],
  ];

  await Assignment.create(
    assignmentSpecs.map(([empName, key, role]) => ({
      employee: empMap[empName]._id,
      brandProcess: bpMap[key]._id,
      role,
    }))
  );

  // 7. Create Holidays (December 2026)
  await Holiday.create([
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2026-12-31', name: 'Year-End Observance' },
  ]);

  // 8. Create Approved Leaves & Comp-Offs (December 2026)
  await Leave.create([
    { employee: empMap['Aarav Sharma']._id, date: '2026-12-10', type: 'leave', approved: true },
    { employee: empMap['Aarav Sharma']._id, date: '2026-12-11', type: 'leave', approved: true },
    { employee: empMap['Priya Nair']._id, date: '2026-12-18', type: 'leave', approved: true },
    { employee: empMap['Karthik Reddy']._id, date: '2026-12-21', type: 'leave', approved: true },
    { employee: empMap['Karthik Reddy']._id, date: '2026-12-22', type: 'leave', approved: true },
    { employee: empMap['Rohan Verma']._id, date: '2026-12-14', type: 'comp-off', approved: true },
    { employee: empMap['Meera Iyer']._id, date: '2026-12-28', type: 'comp-off', approved: true },
  ]);

  return {
    pods: 2,
    employees: employees.length,
    brands: 4,
    brandProcesses: brandProcesses.length,
    assignments: assignmentSpecs.length,
    holidays: 2,
    leaves: 7,
  };
}