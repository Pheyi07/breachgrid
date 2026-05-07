# Implementation Plan: Track 04 (Quiz & Assessment)

## Goal
Implement an interactive quiz system that triggers after simulations to assess the Cyber Trainee's understanding of the anomaly they just witnessed.

## Tasks
- [ ] Create `src/data/quizzes.js` with structured questions for Brute Force and SQLi scenarios
- [ ] Create `src/components/QuizModal.jsx` using glassmorphism and neon styling
- [ ] Implement `src/services/assessmentService.js` to calculate scores and save to `quiz_results` in Supabase
- [ ] Integrate the quiz trigger into `Dashboard.jsx` (e.g., after a simulation completes or upon manual restoration)
- [ ] Display post-quiz feedback and XP gains in the UI

## Technical Notes
- **State Management:** Use local state to track current question, selected answers, and final score before submission.
- **Supabase Integration:** Ensure `quiz_results` links to the `profiles` and `scenarios` tables.
- **UI Design:** The modal should feel like a "System Override" or "Post-Action Report" with glowing elements.
