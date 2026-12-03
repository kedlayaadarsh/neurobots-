import { CareerId, CareerRole } from '../types';

export const CAREERS: CareerRole[] = [
  {
    id: 'ai-ml-engineer',
    title: 'AI/ML Engineer',
    domain: 'Artificial Intelligence',
    summary:
      'Designs, trains, evaluates, and deploys machine learning and deep learning models into scalable production systems.',
    difficulty: 'High',
    estimatedMonths: 6,
    medianDemandGrowth: '+34% projected role growth',
    salaryBandIllustrative: '$115k – $165k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'Python', weight: 1.0, targetLevel: 85 },
      { name: 'Machine Learning', weight: 1.0, targetLevel: 85 },
      { name: 'Deep Learning', weight: 0.9, targetLevel: 75 },
      { name: 'SQL', weight: 0.7, targetLevel: 70 },
      { name: 'Statistics & Linear Algebra', weight: 0.85, targetLevel: 75 },
      { name: 'MLOps & Model Deployment', weight: 0.8, targetLevel: 70 },
      { name: 'PyTorch / TensorFlow', weight: 0.9, targetLevel: 75 },
    ],
    requiredSoftSkills: [
      { name: 'Communication', weight: 0.8, targetLevel: 75 },
      { name: 'Problem Solving', weight: 0.9, targetLevel: 85 },
      { name: 'Technical Documentation', weight: 0.7, targetLevel: 70 },
    ],
    recommendedProjects: [
      {
        title: 'End-to-End Student Dropout Risk Predictor with FastAPI',
        difficulty: 'Intermediate',
        outcome: 'Demonstrates feature engineering, model explainability (SHAP), and containerized inference.',
      },
      {
        title: 'Domain RAG Assistant with Evaluation Harness',
        difficulty: 'Advanced',
        outcome: 'Proves retrieval pipelines, embedding tuning, and hallucination benchmarking.',
      },
    ],
    milestoneOutline: [
      'Python & Vectorized Computing (NumPy/Pandas)',
      'Applied Probability, Linear Algebra & Optimization',
      'Supervised & Unsupervised ML Algorithms',
      'Neural Networks & PyTorch Deep Learning',
      'Model Deployment, APIs & Drift Monitoring',
      'ML System Design & Technical Interview Prep',
    ],
    dayToDayFocus: [
      'Building reproducible training and evaluation pipelines',
      'Feature engineering and error analysis across validation slices',
      'Serving quantized or batched inference endpoints reliably',
    ],
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    domain: 'Data & Decision Science',
    summary:
      'Turns ambiguous business and product questions into rigorous statistical models, experiments, and predictive insights.',
    difficulty: 'Challenging',
    estimatedMonths: 5,
    medianDemandGrowth: '+28% projected role growth',
    salaryBandIllustrative: '$105k – $150k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'Python', weight: 0.95, targetLevel: 80 },
      { name: 'SQL', weight: 0.95, targetLevel: 85 },
      { name: 'Machine Learning', weight: 0.85, targetLevel: 75 },
      { name: 'Statistics & Linear Algebra', weight: 1.0, targetLevel: 85 },
      { name: 'Experimentation & A/B Testing', weight: 0.9, targetLevel: 80 },
      { name: 'Data Visualization', weight: 0.8, targetLevel: 75 },
    ],
    requiredSoftSkills: [
      { name: 'Communication', weight: 0.95, targetLevel: 85 },
      { name: 'Stakeholder Storytelling', weight: 0.9, targetLevel: 80 },
      { name: 'Problem Solving', weight: 0.85, targetLevel: 80 },
    ],
    recommendedProjects: [
      {
        title: 'A/B Test Power & Bayesian Conversion Analyzer',
        difficulty: 'Intermediate',
        outcome: 'Demonstrates hypothesis testing, variance reduction, and executive storytelling.',
      },
      {
        title: 'Customer Churn & Cohort Uplift Model',
        difficulty: 'Advanced',
        outcome: 'Links predictive modeling directly to retention ROI.',
      },
    ],
    milestoneOutline: [
      'SQL Analytics & Window Functions',
      'Statistical Inference & Hypothesis Testing',
      'Predictive Modeling & Feature Diagnostics',
      'Causal Inference & A/B Experimentation',
      'Executive Data Storytelling & Dashboards',
    ],
    dayToDayFocus: [
      'Designing controlled experiments and interpreting p-values/intervals',
      'Writing complex analytical SQL and exploratory notebooks',
      'Translating model findings into product recommendations',
    ],
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    domain: 'Business Intelligence & Analytics',
    summary:
      'Transforms structured operational datasets into clear KPIs, diagnostic dashboards, and actionable business insights.',
    difficulty: 'Moderate',
    estimatedMonths: 3,
    medianDemandGrowth: '+23% projected role growth',
    salaryBandIllustrative: '$75k – $110k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'SQL', weight: 1.0, targetLevel: 85 },
      { name: 'Python', weight: 0.75, targetLevel: 65 },
      { name: 'Data Visualization', weight: 0.95, targetLevel: 85 },
      { name: 'Statistics & Linear Algebra', weight: 0.75, targetLevel: 65 },
      { name: 'Spreadsheet Modeling', weight: 0.85, targetLevel: 80 },
    ],
    requiredSoftSkills: [
      { name: 'Communication', weight: 0.95, targetLevel: 85 },
      { name: 'Stakeholder Storytelling', weight: 0.9, targetLevel: 80 },
      { name: 'Attention to Detail', weight: 0.85, targetLevel: 80 },
    ],
    recommendedProjects: [
      {
        title: 'SaaS Funnel & Cohort Retention Dashboard',
        difficulty: 'Beginner',
        outcome: 'Showcases SQL cohort queries, funnel conversion breakdowns, and executive clarity.',
      },
      {
        title: 'EdTech Learning Engagement Diagnostic Report',
        difficulty: 'Intermediate',
        outcome: 'Demonstrates anomaly detection and metric decomposition.',
      },
    ],
    milestoneOutline: [
      'Relational Databases & Advanced SQL',
      'Data Cleaning & Exploratory Python/Pandas',
      'BI Visualization & KPI Tree Design',
      'Descriptive Statistics & Funnel Analysis',
      'Case Study Presentation & Portfolio Polish',
    ],
    dayToDayFocus: [
      'Querying data warehouses to explain metric shifts',
      'Building self-serve dashboards for product and ops teams',
      'Presenting concise insight memos to decision-makers',
    ],
  },
  {
    id: 'software-developer',
    title: 'Software Developer',
    domain: 'Full-Stack & Product Engineering',
    summary:
      'Architects, builds, tests, and maintains reliable user-facing applications, APIs, and distributed backend services.',
    difficulty: 'Challenging',
    estimatedMonths: 4,
    medianDemandGrowth: '+25% projected role growth',
    salaryBandIllustrative: '$95k – $145k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'JavaScript', weight: 1.0, targetLevel: 85 },
      { name: 'TypeScript', weight: 0.9, targetLevel: 80 },
      { name: 'React & Frontend Architecture', weight: 0.9, targetLevel: 80 },
      { name: 'SQL', weight: 0.75, targetLevel: 70 },
      { name: 'System Design & APIs', weight: 0.85, targetLevel: 75 },
      { name: 'Testing & Git Workflows', weight: 0.8, targetLevel: 75 },
      { name: 'Python', weight: 0.65, targetLevel: 65 },
    ],
    requiredSoftSkills: [
      { name: 'Communication', weight: 0.85, targetLevel: 80 },
      { name: 'Problem Solving', weight: 0.9, targetLevel: 80 },
      { name: 'Code Review Collaboration', weight: 0.8, targetLevel: 75 },
    ],
    recommendedProjects: [
      {
        title: 'Real-Time Collaborative Study Workspace (TS + WebSockets)',
        difficulty: 'Intermediate',
        outcome: 'Proves state synchronization, clean component APIs, and resilient error handling.',
      },
      {
        title: 'Accessible Design System & Micro-SaaS Dashboard',
        difficulty: 'Intermediate',
        outcome: 'Highlights UI polish, automated unit/integration tests, and performance tuning.',
      },
    ],
    milestoneOutline: [
      'TypeScript & Modern JavaScript Mastery',
      'Component Architecture & State Management',
      'REST/GraphQL APIs & Relational Persistence',
      'Automated Testing, CI/CD & Performance',
      'System Design & Coding Interview Drills',
    ],
    dayToDayFocus: [
      'Shipping well-tested features across frontend and service boundaries',
      'Reviewing pull requests and maintaining clean abstractions',
      'Debugging latency, state bugs, and edge cases',
    ],
  },
  {
    id: 'cloud-engineer',
    title: 'Cloud Engineer',
    domain: 'Cloud Infrastructure & DevOps',
    summary:
      'Designs resilient cloud infrastructure, automates deployments with IaC, and ensures reliability, observability, and cost efficiency.',
    difficulty: 'Challenging',
    estimatedMonths: 5,
    medianDemandGrowth: '+29% projected role growth',
    salaryBandIllustrative: '$105k – $155k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'Linux & Networking', weight: 0.95, targetLevel: 80 },
      { name: 'Docker & Kubernetes', weight: 0.95, targetLevel: 80 },
      { name: 'AWS / GCP / Azure', weight: 1.0, targetLevel: 85 },
      { name: 'Terraform / IaC', weight: 0.9, targetLevel: 75 },
      { name: 'Python', weight: 0.7, targetLevel: 65 },
      { name: 'CI/CD & Observability', weight: 0.85, targetLevel: 75 },
    ],
    requiredSoftSkills: [
      { name: 'Incident Calm & Ownership', weight: 0.9, targetLevel: 80 },
      { name: 'Communication', weight: 0.8, targetLevel: 75 },
      { name: 'Technical Documentation', weight: 0.85, targetLevel: 75 },
    ],
    recommendedProjects: [
      {
        title: 'Multi-Environment Terraform + Kubernetes Blueprint',
        difficulty: 'Intermediate',
        outcome: 'Proves declarative infrastructure, autoscaling, and zero-downtime rollouts.',
      },
    ],
    milestoneOutline: [
      'Linux Internals, DNS & Cloud Networking',
      'Containers with Docker & Kubernetes',
      'Infrastructure as Code (Terraform)',
      'CI/CD Pipelines, Prometheus & Grafana',
      'Cloud Security & Disaster Recovery Drills',
    ],
    dayToDayFocus: [
      'Automating provisioning and eliminating manual ops toil',
      'Tuning autoscaling, IAM policies, and alert thresholds',
      'Supporting engineering teams with fast preview & prod pipelines',
    ],
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    domain: 'Security Operations & Defense',
    summary:
      'Monitors threat telemetry, investigates security incidents, hardens systems, and identifies vulnerabilities before exploitation.',
    difficulty: 'Challenging',
    estimatedMonths: 5,
    medianDemandGrowth: '+32% projected role growth',
    salaryBandIllustrative: '$95k – $140k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'Linux & Networking', weight: 1.0, targetLevel: 85 },
      { name: 'SIEM & Threat Detection', weight: 0.95, targetLevel: 80 },
      { name: 'Vulnerability Assessment', weight: 0.9, targetLevel: 75 },
      { name: 'Python', weight: 0.75, targetLevel: 65 },
      { name: 'Cloud Security & IAM', weight: 0.85, targetLevel: 75 },
    ],
    requiredSoftSkills: [
      { name: 'Analytical Rigor', weight: 0.95, targetLevel: 85 },
      { name: 'Communication', weight: 0.85, targetLevel: 80 },
      { name: 'Incident Calm & Ownership', weight: 0.9, targetLevel: 80 },
    ],
    recommendedProjects: [
      {
        title: 'Home-Lab SIEM Alert Triage & Log Correlation Pipeline',
        difficulty: 'Intermediate',
        outcome: 'Demonstrates detection rules, MITRE ATT&CK mapping, and incident reporting.',
      },
    ],
    milestoneOutline: [
      'TCP/IP, Packet Inspection & OS Security',
      'Threat Modeling & OWASP Top 10',
      'SIEM Log Correlation & Incident Triage',
      'Cloud IAM Hardening & Vulnerability Scanning',
      'SOC Simulation & Incident Response Playbooks',
    ],
    dayToDayFocus: [
      'Triaging anomalous authentication and network alerts',
      'Writing detection rules and documenting incident timelines',
      'Partnering with developers to remediate vulnerabilities',
    ],
  },
  {
    id: 'robotics-developer',
    title: 'Robotics Developer',
    domain: 'Autonomous Systems & Embodied AI',
    summary:
      'Integrates perception, kinematics, motion planning, and embedded control loops to build autonomous physical systems.',
    difficulty: 'High',
    estimatedMonths: 7,
    medianDemandGrowth: '+26% projected role growth',
    salaryBandIllustrative: '$110k – $160k (Illustrative US Entry/Mid)',
    requiredTechnicalSkills: [
      { name: 'Python', weight: 0.9, targetLevel: 80 },
      { name: 'C++ & Embedded Systems', weight: 1.0, targetLevel: 85 },
      { name: 'ROS2 & Simulation', weight: 0.95, targetLevel: 80 },
      { name: 'Machine Learning', weight: 0.8, targetLevel: 70 },
      { name: 'Control Theory & Kinematics', weight: 0.9, targetLevel: 75 },
    ],
    requiredSoftSkills: [
      { name: 'Problem Solving', weight: 0.95, targetLevel: 85 },
      { name: 'Cross-Disciplinary Collaboration', weight: 0.85, targetLevel: 80 },
      { name: 'Communication', weight: 0.75, targetLevel: 70 },
    ],
    recommendedProjects: [
      {
        title: 'Autonomous Navigation Stack in ROS2 + Gazebo',
        difficulty: 'Advanced',
        outcome: 'Demonstrates SLAM, path planning, and sensor fusion.',
      },
    ],
    milestoneOutline: [
      'Modern C++ & Real-Time Python Foundations',
      'Kinematics, Transforms & Control Loops',
      'ROS2 Nodes, Topics & Gazebo Simulation',
      'Computer Vision & Sensor Fusion (LiDAR/IMU)',
      'Hardware-in-the-Loop Testing & Deployment',
    ],
    dayToDayFocus: [
      'Tuning localization and trajectory planners in simulation',
      'Bridging perception models with real-time control nodes',
      'Diagnosing sensor noise and latency budgets',
    ],
  },
];

export const CAREER_BY_ID: Record<CareerId, CareerRole> = CAREERS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CareerId, CareerRole>
);
