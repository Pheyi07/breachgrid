export const SCENARIOS = [
  {
    id: '85f38a5c-7d3c-4e8c-8f2e-4b7e1d5a6c9e',
    title: 'Omega Gate Brute Force',
    description:
      'Attackers are targeting the main SSH portal with credential stuffing. Detect the attack pattern and neutralize the threat.',
    attack_type: 'brute_force',
    difficulty: 'Beginner',
    targetNode: 'Subnet_A',
    nodeName: 'AUTH_SRV'
  },
  {
    id: 'b2d9a4c1-5e6f-4a3b-9c8d-7e0f1a2b3c4d',
    title: 'SQL Shadow Injection',
    description:
      'Detect and isolate a blind SQL injection targeting the master user database. Analyze the payload signatures.',
    attack_type: 'sqli',
    difficulty: 'Intermediate',
    targetNode: 'Subnet_B',
    nodeName: 'DB_SRV'
  },
  {
    id: 'c3e1a7b2-4d5e-6f7a-8b9c-0d1e2f3a4b5c',
    title: 'Ghost Packet Port Scan',
    description:
      'Trace and block an automated port discovery scan on the internal network. Map the reconnaissance pattern.',
    attack_type: 'port_scan',
    difficulty: 'Advanced',
    targetNode: 'Gateway',
    nodeName: 'MAIN_GW'
  }
];

export const SCENARIOS_BY_ATTACK = Object.fromEntries(
  SCENARIOS.map((scenario) => [scenario.attack_type, scenario])
);
