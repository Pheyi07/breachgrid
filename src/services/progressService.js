import { supabase, hasValidSupabaseConfig } from './supabaseClient';
import { SCENARIOS } from '../data/scenarios';

const LOCAL_PROGRESS_KEY = 'breachgrid_progress_results';

function loadLocalResults() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PROGRESS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveLocalResult(result) {
  const all = loadLocalResults();
  all.unshift({
    ...result,
    id: crypto.randomUUID(),
    completed_at: new Date().toISOString()
  });
  localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(all));
}

export async function getUserProgress(userId) {
  let results = loadLocalResults().filter((item) => item.user_id === userId);

  if (hasValidSupabaseConfig && userId) {
    const { data, error } = await supabase
      .from('quiz_results')
      .select('id, scenario_id, score, total_questions, feedback, completed_at, user_id')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      results = data;
    }
  }

  const perScenario = SCENARIOS.map((scenario) => {
    const attempts = results.filter((row) => row.scenario_id === scenario.id);
    const latest = attempts[0] || null;
    const percentage = latest
      ? Math.round((latest.score / Math.max(latest.total_questions, 1)) * 100)
      : 0;

    return {
      scenarioId: scenario.id,
      title: scenario.title,
      attackType: scenario.attack_type,
      attempts: attempts.length,
      completed: attempts.length > 0,
      latestScore: latest?.score ?? 0,
      latestTotal: latest?.total_questions ?? 0,
      percentage,
      completedAt: latest?.completed_at ?? null
    };
  });

  const completedCount = perScenario.filter((item) => item.completed).length;
  const overallCompletion = Math.round((completedCount / Math.max(perScenario.length, 1)) * 100);
  const avgScore = perScenario.filter((item) => item.completed).length
    ? Math.round(
        perScenario
          .filter((item) => item.completed)
          .reduce((acc, item) => acc + item.percentage, 0) / completedCount
      )
    : 0;

  return {
    overallCompletion,
    completedCount,
    totalScenarios: perScenario.length,
    avgScore,
    scenarios: perScenario
  };
}
