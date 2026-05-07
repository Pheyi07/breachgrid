# Implementation Plan: Track 05 (Instructor Portal & Advanced Sims)

## Goal
Expand the platform with administrative oversight capabilities and complete the core simulation suite with Port Scanning.

## Tasks
### Simulation Expansion
- [x] Add `/api/simulate/portscan` route to `backend/app.py`
- [x] Add Port Scan scenario and quiz data to frontend
- [x] Implement visual "scanning" effect in `NetworkGrid.jsx` for port scans

### Instructor Portal
- [x] Create `src/pages/InstructorDashboard.jsx` to view all trainee scores and attempts
- [x] Implement `src/components/TraineeStatsCard.jsx` (integrated into Dashboard)
- [x] Add Role-Based Access Control (RBAC) to ensure only 'admin' roles can access the portal
- [x] Update `App.jsx` with the new Instructor route

## Technical Notes
- **Port Scan Logic:** Simulate a sequence of connection attempts across various internal ports (80, 443, 22, 3306).
- **Instructor Data:** Query `profiles` joined with `quiz_results` to show performance metrics per trainee.
