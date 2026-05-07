# Implementation Plan: Track 03 (Advanced Simulation Engine)

## Goal
Connect the frontend dashboard to the Flask simulation backend, enabling real-time "Grid Anomalies" with live log streaming and visual network reactions.

## Tasks
- [x] Create `src/services/simulationService.js` to communicate with the Flask API
- [x] Implement `src/services/logService.js` to persist simulation logs to Supabase
- [x] Update `Dashboard.jsx` to trigger simulations and manage real-time state
- [x] Enhance `NetworkGrid.jsx` with visual feedback (e.g., node flashing/color changes) during active breaches
- [x] Create `src/components/AlertPanel.jsx` to display high-severity alerts from the backend
- [x] Add "System Restoration" (Reset) functionality to clear the grid state

## Technical Notes
- **API Integration:** Use `fetch` or `axios` to hit the Flask `/api/simulate/*` endpoints.
- **D3 Dynamic Updates:** Pass active simulation state to `NetworkGrid` to update SVG attributes (fill, stroke-width) based on node status.
- **Supabase Syncing:** Logs returned from Flask should be asynchronously saved to the `simulation_logs` table in Supabase.
