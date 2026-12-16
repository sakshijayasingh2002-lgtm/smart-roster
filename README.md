# Smart Roster Management System

A full-stack monthly workforce scheduling and constraint-validation application built for multi-brand D2C operations teams organized into Pods. It automates monthly shift generation across brand processes while enforcing client-specific operating calendars, staffing minimums, weekly rest limits, leave/comp-off rules, and daily responsibility capacities.

## Live Deployment

- **Frontend Application (Vercel):** https://smart-roster-sigma.vercel.app
- **Backend API (Render):** https://smart-roster-api-l8mf.onrender.com
- **API Health Check:** https://smart-roster-api-l8mf.onrender.com/api/health

> *Note: The backend runs on Render's free tier and may take ~45–50 seconds to wake up on the initial request after inactivity.*

---

## Tech Stack

- **Frontend:** React 19, Vite, Custom Responsive CSS
- **Backend:** Node.js, Express.js (ES Modules)
- **Database:** MongoDB Atlas with Mongoose ODM
- **Hosting:** Vercel (Client) & Render (API)

---

## Key Features

- **Central Operations Management:** Full browser-based CRUD for Pods, Pod Leads, Employees, Brands, Brand Processes, Primary/Backup Assignments, Public Holidays, and Approved Leaves/Comp-Offs.
- **Client-Specific Calendars & Spike Rules:** Supports `every_day` (365-day), `off_holidays`, and `off_sundays_and_holidays` calendars, per-process minimum staffing, and day-of-week/date-specific volume spikes (e.g., Monday NDR spikes).
- **Automated Monthly Roster Generator:** Generates conflict-free monthly schedules honoring preferred weekly offs, a strict **6-day consecutive work limit** (including across month boundaries), primary-first / backup-second staffing, and automatic comp-off credit tracking for holiday shifts.
- **5 Stakeholder Views:** Filter the live schedule and coverage matrix across **Company-wide**, **Pod-wise**, **Brand-wise**, **Process-wise**, and **Employee-wise** views.
- **Plain-English Conflict Detection & Quick Backup Fill:** Validates every cell live, explaining root causes and SLA impacts in plain English and offering one-click backup assignment buttons when a coverage gap occurs.
- **Live Leave Auto-Sync & Cell Locking:** Adding or removing an approved leave automatically updates the active monthly roster and re-routes orphaned processes to available backups, while manual cell locks (`🔒`) protect manager overrides during regeneration.
- **Fairness Metrics, Approval Workflow & CSV Export:** Displays average work/off balance, preferred off-day satisfaction percentage, Pod Lead review sign-off, Operations Manager publish toggle, and one-click CSV export.

---

## Core Architecture & Data Models

The scheduling and validation logic is isolated in a pure JavaScript module (`server/engine/rosterEngine.js`), decoupled from Express routes and Mongoose schemas for predictable testing and maintainability.

### Database Collections (8 Models)
1. **`Pod`** — Operational team pods (`name`, `lead` referencing `Employee`).
2. **`Employee`** — Staff members (`name`, `pod`, `preferredOffDay` [0–6 or `null`], `dailyCapacity`, `active`, `compOffCredits`).
3. **`Brand`** — Client D2C brands (`15` brands in the default dataset: 12 single-resource dedicated brands and 3 multi-employee brands).
4. **`BrandProcess`** — Brand-specific workflows (`CS`, `NDR`, `ACC`, `Retention`), working calendar (`every_day`, `off_holidays`, `off_sundays_and_holidays`), `minimumStaff`, and `specialDayMinimums`.
5. **`Assignment`** — Maps employees to brand processes with `role` (`primary` or `backup`), enabling dynamic reassignment without code changes.
6. **`Holiday`** — Public holidays (`date` in `YYYY-MM-DD`, `name`).
7. **`Leave`** — Approved planned leaves and comp-off days (`employee`, `date`, `type`: `leave` | `comp-off`, `approved`).
8. **`Roster`** — Monthly schedule (`month` in `YYYY-MM`, `status`: `draft` | `published`, `podReviewed`, and daily `entries` with `status`, `brandProcessesCovered`, and `locked` flags).

---

## Local Setup Instructions

### 1. Clone & Install Dependencies
```bash
git clone [https://github.com/sakshijayasingh2002-lgtm/smart-roster.git](https://github.com/sakshijayasingh2002-lgtm/smart-roster.git)
cd smart-roster

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install
```

### 2. Configure Environment Variables
Copy the `.env.example` templates in both folders:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Update `server/.env` with your MongoDB Atlas connection string (`MONGO_URI`).

### 3. Seed Sample Data (December 2026)
```bash
cd server
npm run seed
```
Seeds **3 Pods**, **32 Employees**, **15 Brands** (12 single-resource brands + 3 multi-employee brands), **33 Brand Processes**, **91 Primary/Backup Assignments**, **2 Public Holidays**, and **8 Approved Leaves/Comp-Offs** for `2026-12`.

### 4. Run Locally
- **Backend (`server/`):** `npm run dev` (runs on `http://localhost:5000`)
- **Frontend (`client/`):** `npm run dev` (runs on `http://localhost:5173`)

---

## Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server and MongoDB connection health check |
| `GET` | `/api/setup/summary` | Fetch all Pods, Employees, Brands, Processes, Assignments, Holidays, Leaves |
| `POST` | `/api/setup/seed` | Reset and re-seed default December 2026 sample dataset |
| `POST` | `/api/setup/leaves` | Create/update an approved leave or comp-off and auto-sync active rosters |
| `POST` | `/api/rosters/generate` | Generate or regenerate a monthly roster (`{ month, preserveLocked }`) |
| `GET` | `/api/rosters/:month` | Retrieve a monthly roster with live validation warnings |
| `PATCH` | `/api/rosters/:month/entry` | Update a single schedule cell and re-run live validation |
| `POST` | `/api/rosters/:month/pod-review` | Toggle Pod Lead review sign-off status |
| `POST` | `/api/rosters/:month/publish` | Toggle roster status between `draft` and `published` |

---

## Tell Us How You Think (Architecture & Design Decisions)

### 1. How did you model employees, brands, processes, pods, and their relationships?
I normalized the domain into 8 MongoDB collections rather than embedding schedules inside employees or brands:
- `Pod` groups `Employee` documents and references a `lead`.
- `Brand` owns one or more `BrandProcess` documents (e.g., `AuraSkin` has separate `CS`, `NDR`, and `ACC` rules), separating a brand's operating calendar from individual employee shifts.
- `Assignment` acts as a many-to-many join table between `Employee` and `BrandProcess` with a `role` (`primary` or `backup`), enabling managers to reassign coverage dynamically without code changes.
- `Roster` stores a monthly matrix (`month: 'YYYY-MM'`) of daily entries per employee, tracking shift `status`, `brandProcessesCovered`, `locked` overrides, and review/publish state.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?
`server/engine/rosterEngine.js` runs a deterministic four-pass pipeline:
1. **Fixed & Locked Pass:** Applies `locked: true` overrides, approved `leave`/`comp-off` days, and default `holiday` markers.
2. **Weekly Off & 6-Day Streak Pass:** Assigns weekly offs on each employee's `preferredOffDay` if all assigned processes remain viable, shifting up to 2 days ahead when coverage is tight, while enforcing at most **6 consecutive working days** (including trailing days from the previous month's roster).
3. **Daily Process Staffing Pass:** Iterates day by day, staffing active processes (`every_day`, `off_holidays`, `off_sundays_and_holidays`) against base and `specialDayMinimums` headcounts—picking **Primary** staff first (load-balanced within `dailyCapacity`), then **Backup** staff, and only calling staff in on public holidays (crediting `compOffCredits`) when an `every_day` process still needs coverage.
4. **Streak Repair & Validation Pass (`validateRoster`):** Verifies every day and employee against hard constraints (`UNDERSTAFFED`, `MAX_CONSECUTIVE_DAYS`, `CAPACITY_OVERLOAD`, `LEAVE_CONFLICT`) and soft preferences (`PREFERRED_OFF_MISSED`).

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?
Both patterns use the exact same `BrandProcess` + `Assignment` model without special-case branching:
- **Single-resource brands (12 of 15 brands, 80%):** One primary employee is assigned to all processes for that brand (e.g., `Kabir Singh` owns both `UrbanNest:CS` and `UrbanNest:NDR`), while cross-trained pod teammates hold `backup` assignments.
- **Multi-employee brands (3 of 15 brands, 20%):** Multiple employees hold `primary` roles on either separate processes (e.g., `VoltGear` splits `CS`, `Retention`, and `NDR` across distinct owners) or shared high-volume processes (e.g., `AuraSkin:CS` requires 2 primary staff daily).

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?
Before granting a weekly off in Pass 2, `canSafelyTakeOff()` checks every active `BrandProcess` assigned to that employee (both primary and backup) to verify that remaining available primary/backup staff still meet `minimumStaff`. If the employee is unavailable due to an approved `leave` or `comp-off` (such as `Kabir Singh` on `2026-12-15` for `UrbanNest`), Pass 3—or the live leave auto-sync handler—automatically routes both `UrbanNest:CS` and `UrbanNest:NDR` to their designated `backup` employees (`Tara Deshmukh` and `Siddharth Rao`) within their daily capacity limits. If a manager manually forces an off day after generation, the validator immediately flags `UNDERSTAFFED`, explains the root cause, and offers a one-click **Quick Backup Fill** button.

### 5. How does your system handle conflicting requirements or insufficient staffing?
The validator separates **hard constraints** (`severity: 'error'`) from **soft preferences** (`severity: 'info'`):
- Mandatory client coverage takes priority over an employee's `preferredOffDay`; if an off day must be shifted, the roster stays valid and logs an informational notice.
- If a hard constraint cannot be satisfied (e.g., all primaries and backups are on leave, or a manual edit creates a coverage gap), the system never silently hides it—it highlights the affected cells in red, explains the exact cause and SLA impact in plain English, and ranks eligible replacement staff.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?
- **Automated:** Monthly shift grid generation, weekly-off placement, 6-day streak enforcement across month boundaries, automatic backup routing during leaves, comp-off credit calculation for holiday work, and live constraint validation.
- **Human Control:** Defining brand staffing rules, approving leaves, making ad-hoc cell overrides via the Cell Editor Modal, locking specific cells (`locked: true`) to protect manual adjustments during regeneration, Pod Lead review sign-off, and final publishing. Operational exceptions often involve human context that software shouldn't overwrite without explicit manager sign-off.

### 7. If the company doubled its team and brand count, what would you change about your solution?
- **Database & Pagination:** Normalize `roster.entries` into a dedicated `RosterEntry` collection indexed by `(month, employee, date)` instead of storing all entries inside a single `Roster` document, avoiding MongoDB's 16MB document limit and enabling server-side pagination by Pod.
- **Solver Optimization:** Upgrade the greedy + repair heuristic to a constraint-programming / MIP solver (such as Google OR-Tools or HiGHS) to globally optimize fairness and preference satisfaction across 60+ employees and 30+ brands.
- **Background Workers:** Run full-company generation asynchronously via a job queue (BullMQ/Redis) with progress updates.

### 8. If you had one additional week to work on this, what would you improve first?
1. **Multi-Scenario Plan Comparison:** Generate 2–3 candidate rosters (e.g., *Max Preference Satisfaction* vs. *Balanced Weekend Load*) so managers can compare fairness metrics side-by-side before publishing.
2. **Granular Role-Based Access & Audit Log:** Enforce authentication so Pod Leads can only approve their own pod's entries, backed by a timestamped revision history log.
3. **Employee Self-Service Leave & Swap Requests:** Allow employees to request shift swaps or comp-off dates that run an automated coverage impact check before routing to their Pod Lead.
