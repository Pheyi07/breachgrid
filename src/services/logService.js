import { supabase } from './supabaseClient';

export const logService = {
  /**
   * Save a single log entry to the database
   */
  async saveLog(attemptId, logData) {
    const { data, error } = await supabase
      .from('simulation_logs')
      .insert([{
        attempt_id: attemptId,
        event_type: logData.event_type,
        log_message: logData.log_message,
        source_ip: logData.source_ip,
        severity: logData.severity,
        created_at: logData.created_at || new Date().toISOString()
      }]);

    if (error) {
      console.error("Failed to persist log:", error);
    }
    return data;
  },

  /**
   * Batch save multiple logs
   */
  async saveLogs(attemptId, logs) {
    const formattedLogs = logs.map(log => ({
      attempt_id: attemptId,
      event_type: log.event_type,
      log_message: log.log_message,
      source_ip: log.source_ip,
      severity: log.severity,
      created_at: log.created_at || new Date().toISOString()
    }));

    const { data, error } = await supabase
      .from('simulation_logs')
      .insert(formattedLogs);

    if (error) console.error("Batch log persistence failed:", error);
    return data;
  },

  /**
   * Save an alert entry
   */
  async saveAlert(attemptId, alertData) {
    const { data, error } = await supabase
      .from('alerts')
      .insert([{
        attempt_id: attemptId,
        alert_title: alertData.alert_title,
        alert_description: alertData.alert_description,
        risk_level: alertData.risk_level,
        recommendation: alertData.recommendation
      }]);

    if (error) console.error("Failed to persist alert:", error);
    return data;
  }
};
