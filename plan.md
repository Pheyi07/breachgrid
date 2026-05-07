# Implementation Plan: Brute Force Simulation Enhancements

## Overview
This plan details the dramatic improvements to the realism and interactivity of the Brute Force Simulation and the D3 Network Grid.

### Task 1: Fix D3 Packet Geometry
- **Status:** Integrated
- **Details:** The glowing data packets in `NetworkGrid.jsx` no longer float in space. The `animateBreach` function has been updated to use D3 path interpolation. The neon red (`#ff003c`) packets now travel strictly along the coordinate paths of the SVG lines connecting the nodes (e.g., `EXT_NET -> MAIN_GW -> FIREWALL -> AUTH_SRV`).

### Task 2: Implement High-Frequency Mock Logs
- **Status:** Integrated
- **Details:** The Log Console now simulates the noise of a real brute force attack.
- Rapidly streams logs during the active attack (every 100ms-300ms).
- Formatted string: `[HH:MM:SS:MS] [AUTH_FAIL] target: AUTH_SRV // src_ip: 185.12.x.x // attempt: user=root/admin`
- The `LogConsole.jsx` utilizes a `useRef` to automatically pin the scrollbar to the bottom to handle the high frequency of new lines.

### Task 3: Build the 'Incident Response' Panel
- **Status:** Integrated
- **Details:** A new glassmorphism panel titled "Incident Response" has been added to `SimulationView.jsx` (which powers the Brute Force view).
- Features a dropdown to select a mitigation tactic: "Block Source IP", "Isolate Node", and "Reset SSH Keys".
- When the trainee selects "Block Source IP" and clicks "Execute Tactic", it successfully triggers `stopBreach()`.
- The D3 animations halt, nodes return to their nominal cyan state, and `[SYS_SEC] THREAT_NEUTRALIZED` is printed to the log console.

## Phase 4: Educational and Administrative Requirements

### Task 1: The Post-Simulation Assessment Loop
- **Status:** Integrated
- **Details:** A new inline `Quiz.jsx` component replaces the `NetworkGrid` and `LogConsole` 3 seconds after `stopBreach()` is successfully triggered. It features 3 multiple choice questions, calculates the score, and displays a glassmorphism "Mission Complete" summary card.

### Task 2: Build the Admin/Instructor Overwatch Dashboard
- **Status:** Integrated
- **Details:** Created `AdminDashboard.jsx` at the `/admin` route. Features a Global Grid Status summary card (total simulations, active threats, neutralized today) and a dark-themed glassmorphism data table displaying mock student telemetry.

### Task 3: UI/UX Polish
- **Status:** Integrated
- **Details:** Maintained the strict neon blue/cyan aesthetic and glassmorphism CSS classes (`glass-panel`, `btn-cyber`) across all newly implemented components.

## Phase 5: Scenario Expansion and Reporting

### Task 1: Develop SQLInjectionSim logic
- **Status:** Integrated
- **Details:** Instead of duplicating the layout into a hardcoded `SQLInjectionSim.jsx`, the dynamic `SimulationView.jsx` was upgraded.
- Streaming logs now output specific SQLi syntax (`[DB_WARN] Malformed syntax detected...`).
- Incident Response logic updated to neutralize the SQLi threat when "Deploy Web Application Firewall (WAF)" or "Enforce Parameterized Queries" are executed.

### Task 2: Automated PDF Reporting
- **Status:** Integrated
- **Details:** Installed `jspdf` and `html2canvas` for client-side document generation.
- Created `ReportGenerator.js` utility that formats official-looking Incident Action Reports.
- Embedded a "Download AAR (PDF)" button in the post-simulation `Quiz.jsx` module.
