export const quizzes = {
  brute_force: {
    title: "Post-Action Report: Brute Force Anomaly",
    questions: [
      {
        id: 1,
        text: "Which service was the primary target of the observed connection attempts?",
        options: ["HTTP/S", "SSH", "FTP", "SMTP"],
        correctAnswer: "SSH"
      },
      {
        id: 2,
        text: "What is the most effective immediate mitigation for high-volume login failures?",
        options: [
          "Change the server hostname",
          "Reboot the gateway",
          "Implement IP Rate Limiting",
          "Delete the target user"
        ],
        correctAnswer: "Implement IP Rate Limiting"
      },
      {
        id: 3,
        text: "What security layer would have prevented the credentials from being used if leaked?",
        options: ["Firewall", "MFA (Multi-Factor Auth)", "Antivirus", "IDS"],
        correctAnswer: "MFA (Multi-Factor Auth)"
      }
    ]
  },
  sqli: {
    title: "Post-Action Report: SQL Injection Anomaly",
    questions: [
      {
        id: 1,
        text: "The sequence '' OR 1=1 --' was detected. What does the '--' signify in SQL?",
        options: ["A logical AND operator", "A comment to ignore the rest of the query", "A database deletion command", "An encryption flag"],
        correctAnswer: "A comment to ignore the rest of the query"
      },
      {
        id: 2,
        text: "Which coding practice is the primary defense against SQL Injection?",
        options: [
          "Using complex variable names",
          "Parameterized queries (Prepared Statements)",
          "Increasing database memory",
          "Disabling database logs"
        ],
        correctAnswer: "Parameterized queries (Prepared Statements)"
      }
    ]
  },
  port_scan: {
    title: "Post-Action Report: Port Scan Anomaly",
    questions: [
      {
        id: 1,
        text: "What was the primary goal of the detected sequential TCP SYN packets?",
        options: ["Exfiltrating user data", "Mapping open services/ports", "Overwhelming CPU resources", "Encrypting local files"],
        correctAnswer: "Mapping open services/ports"
      },
      {
        id: 2,
        text: "Which defense mechanism can hide open ports from automated scanners?",
        options: ["Port Knocking", "Increasing bandwidth", "Updating the OS", "Deleting the firewall"],
        correctAnswer: "Port Knocking"
      }
    ]
  }
};
