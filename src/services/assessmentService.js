import { supabase } from './supabaseClient';
import { saveLocalResult } from './progressService';

export const assessmentService = {
  /**
   * Save quiz result to Supabase
   */
  async submitResult(resultData) {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      user_id: user?.id || 'local-user',
      scenario_id: resultData.scenario_id,
      score: resultData.score,
      total_questions: resultData.total_questions,
      feedback: this.generateFeedback(resultData.score, resultData.total_questions)
    };

    try {
      const { data, error } = await supabase
        .from('quiz_results')
        .insert([payload]);

      if (error) throw error;
      return data;
    } catch (error) {
      // Demo/local fallback keeps progress tracker functional without Supabase.
      saveLocalResult(payload);
      return [{ ...payload, id: crypto.randomUUID() }];
    }
  },

  /**
   * Generate contextual feedback based on score
   */
  generateFeedback(score, total) {
    const percentage = (score / total) * 100;
    
    if (percentage === 100) return "EXCEPTIONAL_PERFORMANCE: You have demonstrated total mastery over the grid anomaly. All systems secured.";
    if (percentage >= 70) return "OPERATIONAL_SUCCESS: You successfully mitigated the primary threat, though some optimization is possible.";
    if (percentage >= 50) return "MINIMAL_REQUIREMENTS_MET: The threat was contained, but critical knowledge gaps remain. Review sensor logs.";
    return "SYSTEM_FAILURE: The anomaly overwhelmed your defenses. Immediate retraining in the simulated environment is mandatory.";
  }
};
