from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import datetime
import random
from pathlib import Path

app = Flask(__name__)
CORS(app) # Enable CORS for frontend integration

DIST_DIR = Path(__file__).resolve().parents[1] / "dist"

def generate_timestamp():
    return datetime.datetime.now().isoformat()

@app.route('/api/simulate/bruteforce', methods=['GET'])
def simulate_bruteforce():
    """Returns a mock sequence for a Brute Force Grid Anomaly."""
    ips = ["192.168.1.45", "10.0.4.12", "172.16.0.5"]
    attacker_ip = random.choice(ips)
    
    logs = [
        {
            "event_type": "auth_failure",
            "log_message": f"Failed SSH login attempt for user 'root' from {attacker_ip}",
            "source_ip": attacker_ip,
            "severity": "low",
            "created_at": generate_timestamp()
        },
        {
            "event_type": "threshold_reached",
            "log_message": "Security threshold exceeded: 100+ failed attempts in < 1 min",
            "source_ip": attacker_ip,
            "severity": "high",
            "created_at": generate_timestamp()
        },
        {
            "event_type": "account_lockout",
            "log_message": "Target account 'root' locked due to repeated authentication failures.",
            "source_ip": "SYSTEM",
            "severity": "medium",
            "created_at": generate_timestamp()
        }
    ]
    
    alerts = [
        {
            "alert_title": "Credential Stuffing Detected",
            "alert_description": "High-volume automated login attempts detected targeting critical infrastructure.",
            "risk_level": "High",
            "recommendation": "Enable MFA and restrict SSH access to known VPN IPs.",
            "created_at": generate_timestamp()
        }
    ]
    
    return jsonify({
        "status": "anomaly_active",
        "attack_type": "brute_force",
        "logs": logs,
        "alerts": alerts
    })

@app.route('/api/simulate/sqli', methods=['GET'])
def simulate_sqli():
    """Returns a mock sequence for an SQL Injection Grid Anomaly."""
    attacker_ip = "45.76.12.188"
    
    logs = [
        {
            "event_type": "waf_warning",
            "log_message": f"Illegal character sequence detected in GET parameter: ' OR 1=1 --",
            "source_ip": attacker_ip,
            "severity": "medium",
            "created_at": generate_timestamp()
        },
        {
            "event_type": "db_exception",
            "log_message": "PostgreSQL error: unexpected token near '--'. Full schema dump initiated.",
            "source_ip": "INTERNAL_DB",
            "severity": "critical",
            "created_at": generate_timestamp()
        }
    ]
    
    alerts = [
        {
            "alert_title": "SQL Injection Breach",
            "alert_description": "Successful bypass of authentication layer via SQL syntax manipulation.",
            "risk_level": "Critical",
            "recommendation": "Implement prepared statements and rigorous input sanitization.",
            "created_at": generate_timestamp()
        }
    ]
    
    return jsonify({
        "status": "anomaly_active",
        "attack_type": "sqli",
        "logs": logs,
        "alerts": alerts
    })

@app.route('/api/simulate/portscan', methods=['GET'])
def simulate_portscan():
    """Returns a mock sequence for a Port Scan Grid Anomaly."""
    attacker_ip = "10.0.8.210"
    ports = [21, 22, 23, 25, 53, 80, 443, 3306, 5432, 8080]
    
    logs = []
    for port in ports:
        logs.append({
            "event_type": "port_probe",
            "log_message": f"TCP SYN packet detected on port {port}. Connection refused.",
            "source_ip": attacker_ip,
            "severity": "low",
            "created_at": generate_timestamp()
        })
    
    logs.append({
        "event_type": "scan_threshold",
        "log_message": f"Sequential port scanning detected from {attacker_ip}. Blocking source.",
        "source_ip": "SYSTEM_FIREWALL",
        "severity": "high",
        "created_at": generate_timestamp()
    })
    
    alerts = [
        {
            "alert_title": "Active Reconnaissance Detected",
            "alert_description": "A remote host is mapping the grid's open ports to identify vulnerable services.",
            "risk_level": "Medium",
            "recommendation": "Disable unused services and implement port knocking or dynamic blocking.",
            "created_at": generate_timestamp()
        }
    ]
    
    return jsonify({
        "status": "anomaly_active",
        "attack_type": "port_scan",
        "logs": logs,
        "alerts": alerts
    })

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    """
    Serves the built React app from /dist when available.
    This keeps the backend at :5000 usable as a single entrypoint.
    """
    if DIST_DIR.exists():
        target = DIST_DIR / path
        if path and target.exists() and target.is_file():
            return send_from_directory(DIST_DIR, path)
        return send_from_directory(DIST_DIR, "index.html")

    return jsonify({
        "message": "BreachGrid backend is running.",
        "next_step": "Build frontend with `npm run build` to serve UI on :5000, or run `npm run dev` for Vite dev server.",
        "api_endpoints": [
            "/api/simulate/bruteforce",
            "/api/simulate/sqli",
            "/api/simulate/portscan"
        ]
    })

if __name__ == '__main__':
    print("BreachGrid Backend Engine Starting...")
    print("API Endpoints active on http://localhost:5000")
    app.run(debug=True, port=5000)
