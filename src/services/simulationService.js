const API_BASE_URL = 'http://localhost:5000/api';

/**
 * Inline fallback data — used when the Flask backend is unreachable.
 * This mirrors the exact response shape from `backend/app.py`.
 */
const FALLBACK_DATA = {
  brute_force: {
    status: 'anomaly_active',
    attack_type: 'brute_force',
    logs: [
      {
        event_type: 'auth_failure',
        log_message: "Failed SSH login attempt for user 'root' from 192.168.1.45",
        source_ip: '192.168.1.45',
        severity: 'low',
        created_at: null
      },
      {
        event_type: 'auth_failure',
        log_message: "Failed SSH login attempt for user 'admin' from 192.168.1.45",
        source_ip: '192.168.1.45',
        severity: 'low',
        created_at: null
      },
      {
        event_type: 'threshold_reached',
        log_message: 'Security threshold exceeded: 100+ failed attempts in < 1 min',
        source_ip: '192.168.1.45',
        severity: 'high',
        created_at: null
      },
      {
        event_type: 'account_lockout',
        log_message: "Target account 'root' locked due to repeated authentication failures.",
        source_ip: 'SYSTEM',
        severity: 'medium',
        created_at: null
      }
    ],
    alerts: [
      {
        alert_title: 'Credential Stuffing Detected',
        alert_description: 'High-volume automated login attempts detected targeting critical infrastructure.',
        risk_level: 'High',
        recommendation: 'Enable MFA and restrict SSH access to known VPN IPs.',
        created_at: null
      }
    ]
  },

  sqli: {
    status: 'anomaly_active',
    attack_type: 'sqli',
    logs: [
      {
        event_type: 'waf_warning',
        log_message: "Illegal character sequence detected in GET parameter: ' OR 1=1 --",
        source_ip: '45.76.12.188',
        severity: 'medium',
        created_at: null
      },
      {
        event_type: 'db_exception',
        log_message: "PostgreSQL error: unexpected token near '--'. Full schema dump initiated.",
        source_ip: 'INTERNAL_DB',
        severity: 'critical',
        created_at: null
      }
    ],
    alerts: [
      {
        alert_title: 'SQL Injection Breach',
        alert_description: 'Successful bypass of authentication layer via SQL syntax manipulation.',
        risk_level: 'Critical',
        recommendation: 'Implement prepared statements and rigorous input sanitization.',
        created_at: null
      }
    ]
  },

  port_scan: {
    status: 'anomaly_active',
    attack_type: 'port_scan',
    logs: [
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 21. Connection refused.', source_ip: '10.0.8.210', severity: 'low', created_at: null },
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 22. Connection refused.', source_ip: '10.0.8.210', severity: 'low', created_at: null },
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 80. Connection accepted.', source_ip: '10.0.8.210', severity: 'medium', created_at: null },
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 443. Connection accepted.', source_ip: '10.0.8.210', severity: 'medium', created_at: null },
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 3306. Connection refused.', source_ip: '10.0.8.210', severity: 'low', created_at: null },
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 5432. Connection refused.', source_ip: '10.0.8.210', severity: 'low', created_at: null },
      { event_type: 'port_probe', log_message: 'TCP SYN packet detected on port 8080. Connection accepted.', source_ip: '10.0.8.210', severity: 'medium', created_at: null },
      {
        event_type: 'scan_threshold',
        log_message: 'Sequential port scanning detected from 10.0.8.210. Blocking source.',
        source_ip: 'SYSTEM_FIREWALL',
        severity: 'high',
        created_at: null
      }
    ],
    alerts: [
      {
        alert_title: 'Active Reconnaissance Detected',
        alert_description: "A remote host is mapping the grid's open ports to identify vulnerable services.",
        risk_level: 'Medium',
        recommendation: 'Disable unused services and implement port knocking or dynamic blocking.',
        created_at: null
      }
    ]
  }
};

/**
 * Stamps all log entries with the current timestamp if missing.
 */
function stampTimestamps(data) {
  const now = new Date().toISOString();
  if (data.logs) {
    data.logs = data.logs.map(log => ({
      ...log,
      created_at: log.created_at || now
    }));
  }
  if (data.alerts) {
    data.alerts = data.alerts.map(alert => ({
      ...alert,
      created_at: alert.created_at || now
    }));
  }
  return data;
}

/**
 * Try fetching from the Flask backend, falling back to inline mock data.
 */
async function fetchWithFallback(endpoint, fallbackKey) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout
    const response = await fetch(`${API_BASE_URL}${endpoint}`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) throw new Error('Backend returned non-OK status');
    return await response.json();
  } catch {
    console.warn(`[BreachGrid] Backend unreachable for ${endpoint}. Using inline simulation data.`);
    return stampTimestamps(JSON.parse(JSON.stringify(FALLBACK_DATA[fallbackKey])));
  }
}

export const simulationService = {
  async triggerBruteForce() {
    return fetchWithFallback('/simulate/bruteforce', 'brute_force');
  },

  async triggerSQLi() {
    return fetchWithFallback('/simulate/sqli', 'sqli');
  },

  async triggerPortScan() {
    return fetchWithFallback('/simulate/portscan', 'port_scan');
  },

  async runScenario(type) {
    switch (type) {
      case 'brute_force':
        return await this.triggerBruteForce();
      case 'sqli':
        return await this.triggerSQLi();
      case 'port_scan':
        return await this.triggerPortScan();
      default:
        throw new Error(`Unknown scenario type: ${type}`);
    }
  }
};
