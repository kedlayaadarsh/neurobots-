import { RoadmapPhase } from '../types';

export const BASE_ROADMAP_BY_CAREER: Record<string, RoadmapPhase[]> = {
  'ai-ml-engineer': [
    {
      id: 'phase-1',
      phaseNumber: 1,
      title: 'Python & Programming Fundamentals',
      level: 'Beginner',
      estimatedDuration: '2 weeks',
      objectives: [
        'Write clean modular Python with type hints, virtual environments, and pytest.',
        'Manipulate tabular datasets cleanly using vectorized NumPy and Pandas operations.',
      ],
      requiredSkills: ['Python', 'SQL'],
      resources: [
        { title: 'Scientific Python & Vectorization Patterns', type: 'Documentation', provider: 'NumPy / Pandas Docs', duration: '4h' },
        { title: 'Clean Python Packaging & Testing', type: 'Lab', provider: 'SkillSight Sandbox', duration: '3h' },
      ],
      practicalAssignments: [
        'Refactor a notebook preprocessing script into a tested Python module.',
        'Write SQL window queries to engineer rolling student attendance features.',
      ],
      miniProject: {
        title: 'Reproducible Feature Pipeline CLI',
        description: 'Automated CSV-to-Parquet feature cleaner with unit tests and schema assertions.',
      },
      milestones: [
        { id: 'm-1-1', title: 'Vectorized Data Processing in NumPy & Pandas', completed: true, durationHours: 6, level: 'Beginner' },
        { id: 'm-1-2', title: 'Modular Python & Automated Pytest Suite', completed: true, durationHours: 5, level: 'Beginner' },
      ],
    },
    {
      id: 'phase-2',
      phaseNumber: 2,
      title: 'Mathematics and Statistics',
      level: 'Intermediate',
      estimatedDuration: '3 weeks',
      objectives: [
        'Connect matrix operations, gradients, and probability distributions to model training.',
        'Select evaluation metrics (ROC-AUC, PR-AUC, F1) matched to imbalanced datasets.',
      ],
      requiredSkills: ['Statistics & Linear Algebra'],
      resources: [
        { title: 'Essence of Linear Algebra & Gradients', type: 'Course', provider: '3Blue1Brown / MIT OCW', duration: '7h' },
        { title: 'Statistical Validation & Confidence Intervals', type: 'Paper', provider: 'SkillSight Reading Pack', duration: '3h' },
      ],
      practicalAssignments: [
        'Implement gradient descent from scratch on a synthetic linear dataset.',
        'Compare stratified k-fold vs. naive train/test split variance.',
      ],
      miniProject: {
        title: 'Calibration & Threshold Tradeoff Explorer',
        description: 'Interactive notebook analyzing precision-recall tradeoffs across cost matrices.',
      },
      milestones: [
        { id: 'm-2-1', title: 'Probability, Bayes Rule & Loss Functions', completed: true, durationHours: 7, level: 'Intermediate' },
        { id: 'm-2-2', title: 'Matrix Calculus & Regularization Diagnostics', completed: false, durationHours: 8, level: 'Intermediate' },
      ],
    },
    {
      id: 'phase-3',
      phaseNumber: 3,
      title: 'Machine Learning',
      level: 'Intermediate',
      estimatedDuration: '4 weeks',
      objectives: [
        'Master tree ensembles (XGBoost/LightGBM), pipelines, and leakage-free preprocessing.',
        'Explain predictions cleanly with permutation importance and SHAP values.',
      ],
      requiredSkills: ['Machine Learning', 'Python'],
      resources: [
        { title: 'scikit-learn Pipelines & ColumnTransformers', type: 'Documentation', provider: 'scikit-learn', duration: '4h' },
        { title: 'Gradient Boosted Trees & Feature Attribution', type: 'Course', provider: 'Applied ML Track', duration: '8h' },
      ],
      practicalAssignments: [
        'Upgrade Student Performance Prediction with SHAP local explanation plots.',
        'Run hyperparameter sweeps with cross-validated early stopping.',
      ],
      miniProject: {
        title: 'Explainable Student Risk Engine',
        description: 'Full scikit-learn pipeline with error slice diagnostics and SHAP dashboard.',
      },
      milestones: [
        { id: 'm-3-1', title: 'Leakage-Free Pipelines & Cross-Validation', completed: true, durationHours: 6, level: 'Intermediate' },
        { id: 'm-3-2', title: 'Ensemble Tuning & SHAP Explainability', completed: false, durationHours: 9, level: 'Intermediate' },
      ],
    },
    {
      id: 'phase-4',
      phaseNumber: 4,
      title: 'Deep Learning',
      level: 'Advanced',
      estimatedDuration: '4 weeks',
      objectives: [
        'Build custom PyTorch Dataset, DataLoader, and training loops with validation checkpoints.',
        'Fine-tune transformer embeddings for text and structured-plus-text tasks.',
      ],
      requiredSkills: ['Deep Learning', 'PyTorch / TensorFlow'],
      resources: [
        { title: 'PyTorch Zero-to-Production Training Loops', type: 'Course', provider: 'PyTorch Official', duration: '10h' },
        { title: 'Attention & Embedding Fine-Tuning Lab', type: 'Lab', provider: 'Hugging Face Learn', duration: '6h' },
      ],
      practicalAssignments: [
        'Implement a custom PyTorch MLP + embedding network for mixed tabular/text data.',
        'Profile GPU/CPU inference latency and apply dynamic quantization.',
      ],
      miniProject: {
        title: 'Semantic Resume-to-Skill Matcher (PyTorch)',
        description: 'Fine-tuned sentence encoder ranking skill alignment with cosine similarity.',
      },
      milestones: [
        { id: 'm-4-1', title: 'PyTorch Tensors, Autograd & Training Loops', completed: false, durationHours: 10, level: 'Advanced' },
        { id: 'm-4-2', title: 'Fine-Tuning Embeddings for Domain Text', completed: false, durationHours: 10, level: 'Advanced' },
      ],
    },
    {
      id: 'phase-5',
      phaseNumber: 5,
      title: 'Real-World AI Projects & MLOps',
      level: 'Advanced',
      estimatedDuration: '3 weeks',
      objectives: [
        'Package trained models behind typed FastAPI services inside reproducible Docker containers.',
        'Track experiments and monitor prediction distribution drift.',
      ],
      requiredSkills: ['MLOps & Model Deployment', 'Machine Learning'],
      resources: [
        { title: 'Serving ML Models with FastAPI & Docker', type: 'Lab', provider: 'SkillSight Engineering', duration: '6h' },
        { title: 'ML System Design Patterns', type: 'Paper', provider: 'Chip Huyen Notes', duration: '4h' },
      ],
      practicalAssignments: [
        'Containerize Student Performance Prediction with Pydantic request validation.',
        'Add structured logging for latency and feature drift alerts.',
      ],
      miniProject: {
        title: 'Productionized FastAPI + Docker Inference Service',
        description: 'CI-tested container serving batch and real-time predictions with health checks.',
      },
      milestones: [
        { id: 'm-5-1', title: 'FastAPI Inference & Pydantic Schema Contracts', completed: false, durationHours: 6, level: 'Advanced' },
        { id: 'm-5-2', title: 'Docker Packaging & Drift Telemetry', completed: false, durationHours: 7, level: 'Advanced' },
      ],
    },
    {
      id: 'phase-6',
      phaseNumber: 6,
      title: 'Interview Preparation',
      level: 'Intermediate',
      estimatedDuration: '2 weeks',
      objectives: [
        'Articulate bias-variance, data leakage, and deployment tradeoffs concisely.',
        'Deliver structured STAR stories anchored on quantified project impact.',
      ],
      requiredSkills: ['Communication', 'Problem Solving'],
      resources: [
        { title: 'ML System Design & Tradeoff Drills', type: 'Lab', provider: 'SkillSight Mock Studio', duration: '5h' },
      ],
      practicalAssignments: [
        'Complete 3 timed SkillSight AI Mock Interviews across Technical and Behavioral rounds.',
      ],
      miniProject: {
        title: 'Portfolio Case Study Walkthrough Deck',
        description: '3-minute architecture and impact narrative for top 2 AI projects.',
      },
      milestones: [
        { id: 'm-6-1', title: 'Complete Technical & Behavioral Mock Rounds', completed: false, durationHours: 5, level: 'Intermediate' },
      ],
    },
  ],
};
