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

  // 2. Create 3 Operational Pods
  const [podAlpha, podBeta, podGamma] = await Pod.create([
    { name: 'Pod Alpha' },
    { name: 'Pod Beta' },
    { name: 'Pod Gamma' },
  ]);

  // 3. Create 32 Employees across 3 Pods (0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat)
  const employees = await Employee.create([
    // Pod Alpha (11 members — Multi-brand & dedicated brands)
    { name: 'Aarav Sharma', pod: podAlpha._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 1 }, // Pod Alpha Lead
    { name: 'Priya Nair', pod: podAlpha._id, preferredOffDay: 3, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Rohan Verma', pod: podAlpha._id, preferredOffDay: 6, dailyCapacity: 4, compOffCredits: 2 },
    { name: 'Sneha Kulkarni', pod: podAlpha._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Vikram Joshi', pod: podAlpha._id, preferredOffDay: null, dailyCapacity: 4, compOffCredits: 1 },
    { name: 'Aditya Kulkarni', pod: podAlpha._id, preferredOffDay: 2, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Kavya Menon', pod: podAlpha._id, preferredOffDay: 4, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Harsh Vardhan', pod: podAlpha._id, preferredOffDay: 5, dailyCapacity: 4, compOffCredits: 1 },
    { name: 'Riya Sen', pod: podAlpha._id, preferredOffDay: 1, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Sameer Khan', pod: podAlpha._id, preferredOffDay: 3, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Tanya Verma', pod: podAlpha._id, preferredOffDay: 6, dailyCapacity: 4, compOffCredits: 0 },

    // Pod Beta (11 members — Multi-brand & dedicated brands)
    { name: 'Ananya Menon', pod: podBeta._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 1 }, // Pod Beta Lead
    { name: 'Karthik Reddy', pod: podBeta._id, preferredOffDay: 2, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Meera Iyer', pod: podBeta._id, preferredOffDay: 5, dailyCapacity: 4, compOffCredits: 1 },
    { name: 'Devansh Patel', pod: podBeta._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Neha Gupta', pod: podBeta._id, preferredOffDay: 4, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Yashraj Nair', pod: podBeta._id, preferredOffDay: 1, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Shruti Bose', pod: podBeta._id, preferredOffDay: 3, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Varun Bhatia', pod: podBeta._id, preferredOffDay: 6, dailyCapacity: 4, compOffCredits: 1 },
    { name: 'Nandini Rao', pod: podBeta._id, preferredOffDay: 2, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Pranav Desai', pod: podBeta._id, preferredOffDay: 4, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Simran Kaur', pod: podBeta._id, preferredOffDay: 5, dailyCapacity: 4, compOffCredits: 0 },

    // Pod Gamma (10 members — Single-resource dedicated brand specialists)
    { name: 'Kabir Singh', pod: podGamma._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 1 }, // Pod Gamma Lead
    { name: 'Tara Deshmukh', pod: podGamma._id, preferredOffDay: 3, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Siddharth Rao', pod: podGamma._id, preferredOffDay: 5, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Isha Malhotra', pod: podGamma._id, preferredOffDay: 6, dailyCapacity: 4, compOffCredits: 1 },
    { name: 'Arjun Kapoor', pod: podGamma._id, preferredOffDay: 2, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Diya Chatterjee', pod: podGamma._id, preferredOffDay: 4, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Manish Tiwari', pod: podGamma._id, preferredOffDay: 1, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Pooja Hegde', pod: podGamma._id, preferredOffDay: 0, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Nikhil Joshi', pod: podGamma._id, preferredOffDay: 3, dailyCapacity: 4, compOffCredits: 0 },
    { name: 'Swati Mishra', pod: podGamma._id, preferredOffDay: 5, dailyCapacity: 4, compOffCredits: 0 },
  ]);

  const empMap = Object.fromEntries(employees.map((e) => [e.name, e]));

  // Assign Pod Leads
  podAlpha.lead = empMap['Aarav Sharma']._id;
  podBeta.lead = empMap['Ananya Menon']._id;
  podGamma.lead = empMap['Kabir Singh']._id;
  await Promise.all([podAlpha.save(), podBeta.save(), podGamma.save()]);

  // 4. Create 15 Brands:
  // - 3 Multi-Employee Brands (20%): AuraSkin, VoltGear, PureBite
  // - 12 Single-Resource Dedicated Brands (80%): UrbanNest, GlowCraft, FitPulse, BrewBox,
  //   EcoHome, VelvetVibe, ZenBites, LoomLane, FreshCart, AeroGear, CraftNest, NutriCore
  const brandNames = [
    'AuraSkin',
    'VoltGear',
    'PureBite',
    'UrbanNest',
    'GlowCraft',
    'FitPulse',
    'BrewBox',
    'EcoHome',
    'VelvetVibe',
    'ZenBites',
    'LoomLane',
    'FreshCart',
    'AeroGear',
    'CraftNest',
    'NutriCore',
  ];
  const createdBrands = await Brand.create(brandNames.map((name) => ({ name })));
  const brandMap = Object.fromEntries(createdBrands.map((b) => [b.name, b]));
  const brandNameById = Object.fromEntries(createdBrands.map((b) => [b._id.toString(), b.name]));

  // 5. Create Brand Processes (32 processes across 15 brands)
  const processSpecs = [
    // Multi-employee brand 1: AuraSkin (3 employees across CS, NDR, ACC; Monday NDR spike)
    { brand: 'AuraSkin', process: 'CS', calendar: 'every_day', minimumStaff: 2 },
    {
      brand: 'AuraSkin',
      process: 'NDR',
      calendar: 'off_sundays_and_holidays',
      minimumStaff: 1,
      specialDayMinimums: [{ dayOfWeek: 1, minimumStaff: 2 }],
    },
    { brand: 'AuraSkin', process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    // Multi-employee brand 2: VoltGear (3 employees across CS, Retention, NDR)
    { brand: 'VoltGear', process: 'CS', calendar: 'every_day', minimumStaff: 2 },
    { brand: 'VoltGear', process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },
    { brand: 'VoltGear', process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    // Multi-employee brand 3: PureBite (2 employees across CS, ACC, Retention)
    { brand: 'PureBite', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'PureBite', process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },
    { brand: 'PureBite', process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },

    // 12 Single-Resource Dedicated Brands (1 primary owner handles all processes for the brand)
    { brand: 'UrbanNest', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'UrbanNest', process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'GlowCraft', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'GlowCraft', process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'FitPulse', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'FitPulse', process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'BrewBox', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'BrewBox', process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },

    { brand: 'EcoHome', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'EcoHome', process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'VelvetVibe', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'VelvetVibe', process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'ZenBites', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'ZenBites', process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },

    { brand: 'LoomLane', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'LoomLane', process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'FreshCart', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'FreshCart', process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'AeroGear', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'AeroGear', process: 'ACC', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'CraftNest', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'CraftNest', process: 'NDR', calendar: 'off_sundays_and_holidays', minimumStaff: 1 },

    { brand: 'NutriCore', process: 'CS', calendar: 'every_day', minimumStaff: 1 },
    { brand: 'NutriCore', process: 'Retention', calendar: 'off_holidays', minimumStaff: 1 },
  ];

  const brandProcesses = await BrandProcess.create(
    processSpecs.map((p) => ({
      brand: brandMap[p.brand]._id,
      process: p.process,
      calendar: p.calendar,
      minimumStaff: p.minimumStaff,
      specialDayMinimums: p.specialDayMinimums || [],
    }))
  );

  const bpMap = Object.fromEntries(
    brandProcesses.map((bp) => [`${brandNameById[bp.brand.toString()]}:${bp.process}`, bp])
  );

  // 6. Primary & Backup Assignments
  const assignmentSpecs = [
    // --- Multi-Employee Brand 1: AuraSkin (Pod Alpha) ---
    ['Aarav Sharma', 'AuraSkin:CS', 'primary'],
    ['Priya Nair', 'AuraSkin:CS', 'primary'],
    ['Sneha Kulkarni', 'AuraSkin:CS', 'backup'],
    ['Sameer Khan', 'AuraSkin:CS', 'backup'],

    ['Rohan Verma', 'AuraSkin:NDR', 'primary'],
    ['Sneha Kulkarni', 'AuraSkin:NDR', 'primary'],
    ['Tanya Verma', 'AuraSkin:NDR', 'backup'],

    ['Sneha Kulkarni', 'AuraSkin:ACC', 'primary'],
    ['Priya Nair', 'AuraSkin:ACC', 'backup'],
    ['Sameer Khan', 'AuraSkin:ACC', 'backup'],

    // --- Multi-Employee Brand 2: VoltGear (Pod Beta) ---
    ['Ananya Menon', 'VoltGear:CS', 'primary'],
    ['Karthik Reddy', 'VoltGear:CS', 'primary'],
    ['Yashraj Nair', 'VoltGear:CS', 'backup'],
    ['Shruti Bose', 'VoltGear:CS', 'backup'],

    ['Meera Iyer', 'VoltGear:Retention', 'primary'],
    ['Varun Bhatia', 'VoltGear:Retention', 'backup'],
    ['Nandini Rao', 'VoltGear:Retention', 'backup'],

    ['Devansh Patel', 'VoltGear:NDR', 'primary'],
    ['Pranav Desai', 'VoltGear:NDR', 'backup'],
    ['Simran Kaur', 'VoltGear:NDR', 'backup'],

    // --- Multi-Employee Brand 3: PureBite (Pod Alpha & Beta) ---
    ['Vikram Joshi', 'PureBite:CS', 'primary'],
    ['Yashraj Nair', 'PureBite:CS', 'backup'],
    ['Tanya Verma', 'PureBite:CS', 'backup'],

    ['Neha Gupta', 'PureBite:ACC', 'primary'],
    ['Shruti Bose', 'PureBite:ACC', 'backup'],
    ['Pranav Desai', 'PureBite:ACC', 'backup'],

    ['Neha Gupta', 'PureBite:Retention', 'primary'],
    ['Varun Bhatia', 'PureBite:Retention', 'backup'],
    ['Simran Kaur', 'PureBite:Retention', 'backup'],

    // --- Single-Resource Brand 1: UrbanNest -> Dedicated: Kabir Singh ---
    ['Kabir Singh', 'UrbanNest:CS', 'primary'],
    ['Tara Deshmukh', 'UrbanNest:CS', 'backup'],
    ['Siddharth Rao', 'UrbanNest:CS', 'backup'],
    ['Kabir Singh', 'UrbanNest:NDR', 'primary'],
    ['Tara Deshmukh', 'UrbanNest:NDR', 'backup'],

    // --- Single-Resource Brand 2: GlowCraft -> Dedicated: Tara Deshmukh ---
    ['Tara Deshmukh', 'GlowCraft:CS', 'primary'],
    ['Kabir Singh', 'GlowCraft:CS', 'backup'],
    ['Isha Malhotra', 'GlowCraft:CS', 'backup'],
    ['Tara Deshmukh', 'GlowCraft:ACC', 'primary'],
    ['Isha Malhotra', 'GlowCraft:ACC', 'backup'],

    // --- Single-Resource Brand 3: FitPulse -> Dedicated: Siddharth Rao ---
    ['Siddharth Rao', 'FitPulse:CS', 'primary'],
    ['Isha Malhotra', 'FitPulse:CS', 'backup'],
    ['Arjun Kapoor', 'FitPulse:CS', 'backup'],
    ['Siddharth Rao', 'FitPulse:NDR', 'primary'],
    ['Arjun Kapoor', 'FitPulse:NDR', 'backup'],

    // --- Single-Resource Brand 4: BrewBox -> Dedicated: Isha Malhotra ---
    ['Isha Malhotra', 'BrewBox:CS', 'primary'],
    ['Arjun Kapoor', 'BrewBox:CS', 'backup'],
    ['Diya Chatterjee', 'BrewBox:CS', 'backup'],
    ['Isha Malhotra', 'BrewBox:Retention', 'primary'],
    ['Diya Chatterjee', 'BrewBox:Retention', 'backup'],

    // --- Single-Resource Brand 5: EcoHome -> Dedicated: Arjun Kapoor ---
    ['Arjun Kapoor', 'EcoHome:CS', 'primary'],
    ['Diya Chatterjee', 'EcoHome:CS', 'backup'],
    ['Manish Tiwari', 'EcoHome:CS', 'backup'],
    ['Arjun Kapoor', 'EcoHome:ACC', 'primary'],
    ['Manish Tiwari', 'EcoHome:ACC', 'backup'],

    // --- Single-Resource Brand 6: VelvetVibe -> Dedicated: Diya Chatterjee ---
    ['Diya Chatterjee', 'VelvetVibe:CS', 'primary'],
    ['Manish Tiwari', 'VelvetVibe:CS', 'backup'],
    ['Pooja Hegde', 'VelvetVibe:CS', 'backup'],
    ['Diya Chatterjee', 'VelvetVibe:NDR', 'primary'],
    ['Pooja Hegde', 'VelvetVibe:NDR', 'backup'],

    // --- Single-Resource Brand 7: ZenBites -> Dedicated: Manish Tiwari ---
    ['Manish Tiwari', 'ZenBites:CS', 'primary'],
    ['Pooja Hegde', 'ZenBites:CS', 'backup'],
    ['Nikhil Joshi', 'ZenBites:CS', 'backup'],
    ['Manish Tiwari', 'ZenBites:Retention', 'primary'],
    ['Nikhil Joshi', 'ZenBites:Retention', 'backup'],

    // --- Single-Resource Brand 8: LoomLane -> Dedicated: Pooja Hegde ---
    ['Pooja Hegde', 'LoomLane:CS', 'primary'],
    ['Nikhil Joshi', 'LoomLane:CS', 'backup'],
    ['Swati Mishra', 'LoomLane:CS', 'backup'],
    ['Pooja Hegde', 'LoomLane:ACC', 'primary'],
    ['Swati Mishra', 'LoomLane:ACC', 'backup'],

    // --- Single-Resource Brand 9: FreshCart -> Dedicated: Nikhil Joshi ---
    ['Nikhil Joshi', 'FreshCart:CS', 'primary'],
    ['Swati Mishra', 'FreshCart:CS', 'backup'],
    ['Kabir Singh', 'FreshCart:CS', 'backup'],
    ['Nikhil Joshi', 'FreshCart:NDR', 'primary'],
    ['Swati Mishra', 'FreshCart:NDR', 'backup'],

    // --- Single-Resource Brand 10: AeroGear -> Dedicated: Swati Mishra ---
    ['Swati Mishra', 'AeroGear:CS', 'primary'],
    ['Siddharth Rao', 'AeroGear:CS', 'backup'],
    ['Arjun Kapoor', 'AeroGear:CS', 'backup'],
    ['Swati Mishra', 'AeroGear:ACC', 'primary'],
    ['Siddharth Rao', 'AeroGear:ACC', 'backup'],

    // --- Single-Resource Brand 11: CraftNest -> Dedicated: Aditya Kulkarni ---
    ['Aditya Kulkarni', 'CraftNest:CS', 'primary'],
    ['Harsh Vardhan', 'CraftNest:CS', 'backup'],
    ['Riya Sen', 'CraftNest:CS', 'backup'],
    ['Aditya Kulkarni', 'CraftNest:NDR', 'primary'],
    ['Harsh Vardhan', 'CraftNest:NDR', 'backup'],

    // --- Single-Resource Brand 12: NutriCore -> Dedicated: Kavya Menon ---
    ['Kavya Menon', 'NutriCore:CS', 'primary'],
    ['Riya Sen', 'NutriCore:CS', 'backup'],
    ['Sameer Khan', 'NutriCore:CS', 'backup'],
    ['Kavya Menon', 'NutriCore:Retention', 'primary'],
    ['Riya Sen', 'NutriCore:Retention', 'backup'],
  ];

  await Assignment.create(
    assignmentSpecs.map(([empName, key, role]) => ({
      employee: empMap[empName]._id,
      brandProcess: bpMap[key]._id,
      role,
    }))
  );

  // 7. Create Public Holidays (December 2026)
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
    { employee: empMap['Kabir Singh']._id, date: '2026-12-15', type: 'leave', approved: true }, // Single-resource brand leave test
    { employee: empMap['Rohan Verma']._id, date: '2026-12-14', type: 'comp-off', approved: true },
    { employee: empMap['Meera Iyer']._id, date: '2026-12-28', type: 'comp-off', approved: true },
  ]);

  return {
    pods: 3,
    employees: employees.length,
    brands: createdBrands.length,
    brandProcesses: brandProcesses.length,
    assignments: assignmentSpecs.length,
    holidays: 2,
    leaves: 8,
  };
}
