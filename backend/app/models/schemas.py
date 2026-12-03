"""Pydantic schemas for SkillSight Career-to-Employment Intelligence."""
from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


class ReversePlanRequest(BaseModel):
    student_name: str = "Alex Johnson"
    education: str = "B.Tech Computer Science"
    current_year: str = "Second Year"
    target_role: str = "Software Development Engineer"
    preferred_companies: list[str] = Field(
        default_factory=lambda: ["Google", "Microsoft", "Amazon", "High-growth startups"]
    )
    current_skills: list[str] = Field(
        default_factory=lambda: ["Python", "Java basics", "HTML", "CSS", "SQL"]
    )
    existing_projects_count: int = 2
    deadline_months: int = Field(default=12, ge=3, le=36)
    daily_study_hours: float = Field(default=2.0, ge=0.5, le=10.0)


class PlanBlock(BaseModel):
    period: str
    title: str
    focus_skills: list[str]
    deliverables: list[str]
    assessment_checkpoint: str
    interview_prep: str
    status: Literal["completed", "in_progress", "upcoming", "delayed"] = "upcoming"


class ReversePlanResponse(BaseModel):
    mode: Literal["mock", "live_llm"]
    target_role: str
    preferred_companies: list[str]
    deadline_months: int
    daily_study_hours: float
    total_estimated_hours: int
    required_skills: list[str]
    current_matched_skills: list[str]
    missing_skills: list[str]
    priority_areas: list[str]
    schedule: list[PlanBlock]
    assessment_schedule: list[str]
    interview_schedule: list[str]
    application_prep_timeline: list[str]


class SkillGapItem(BaseModel):
    skill: str
    required_level: str
    current_level: str
    current_score: int
    required_score: int
    evidence_type: Literal["project_verified", "assessment_verified", "self_reported", "missing"]
    evidence_note: str
    priority: Literal["High", "Medium", "Low"]
    related_projects: list[str]


class ResourceItem(BaseModel):
    id: str
    title: str
    skill: str
    difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    resource_type: Literal[
        "YouTube Video",
        "YouTube Playlist",
        "Online Course",
        "Book",
        "Official Documentation",
        "Coding Practice",
        "Article / Tutorial",
    ]
    url: str
    duration: str
    why_recommended: str
    outcome: str
    source_mode: Literal["curated_catalog", "live_search"] = "curated_catalog"


class ProjectBrief(BaseModel):
    id: str
    title: str
    problem_statement: str
    difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    skills_required: list[str]
    technologies: list[str]
    estimated_duration: str
    objectives: list[str]
    milestones: list[str]
    deliverables: list[str]
    evaluation_criteria: list[str]


class ProjectSubmissionRequest(BaseModel):
    student_id: str = "alex-johnson"
    project_id: str
    project_title: str
    github_url: str
    description: str
    documentation_summary: str = ""
    screenshot_urls: list[str] = Field(default_factory=list)


class ProjectEvaluationResponse(BaseModel):
    project_id: str
    project_title: str
    github_url: str
    evaluation_scope_note: str
    skill_relevance_score: int
    completeness_score: int
    documentation_score: int
    overall_score: int
    verified_skills_unlocked: list[str]
    feedback: list[str]


class JobOpportunity(BaseModel):
    id: str
    company: str
    title: str
    location: str
    employment_type: Literal["Internship", "Full-Time", "Graduate / Fresher"]
    experience_requirement: str
    education_requirement: str
    target_graduation_years: list[str]
    required_skills: list[str]
    deadline: str | None = None
    application_url: str
    source: str
    last_verified_date: str
    is_live_feed: bool = False


class JobMatchAssessment(BaseModel):
    opportunity: JobOpportunity
    overall_match_score: int
    skill_match_score: int
    matched_skills: list[str]
    missing_skills: list[str]
    education_eligible: bool
    graduation_fit: bool
    experience_fit: bool
    location_fit: str
    explainable_reasons: list[str]
    recommended_next_step: str


class AdaptiveInterviewRequest(BaseModel):
    career_role: str
    weak_topics: list[str]
    overall_score: int


class AdaptiveInterviewResponse(BaseModel):
    identified_weak_topics: list[str]
    recommended_resources: list[ResourceItem]
    recommended_exercises: list[str]
    roadmap_updates: list[str]
    next_assessment_window: str


InterviewType = Literal[
    "Technical",
    "HR",
    "Behavioral",
    "Coding",
    "Full-Stack",
    "Custom",
]


class InterviewSetupRequest(BaseModel):
    student_id: str = "alex-johnson"
    student_name: str = "Alex Johnson"
    interview_type: InterviewType = "Technical"
    target_role: str = "Software Development Engineer"
    experience_level: str = "Student / Intern"
    duration_minutes: int = Field(default=30, ge=15, le=45)
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Intermediate"
    programming_language: str = "Python"
    company_name: str = ""
    resume_summary: str = ""
    job_description_summary: str = ""
    custom_focus: str = ""
    student_skills: list[str] = Field(default_factory=list)
    skill_gaps: list[str] = Field(default_factory=list)


class InterviewQuestionPayload(BaseModel):
    id: str
    prompt: str
    category: str
    difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    expected_concepts: list[str]
    is_follow_up: bool = False


class InterviewStartResponse(BaseModel):
    session_id: str
    mode: Literal["mock_adaptive", "live_llm"]
    opening_greeting: str
    first_question: InterviewQuestionPayload


class InterviewTurnEvaluateRequest(BaseModel):
    session_id: str
    setup: InterviewSetupRequest
    current_question: InterviewQuestionPayload
    answer_text: str
    duration_seconds: int = 35
    asked_question_ids: list[str] = Field(default_factory=list)
    previous_scores: list[int] = Field(default_factory=list)


class InterviewTurnEvaluation(BaseModel):
    overall_turn_score: int
    relevance_score: int
    correctness_score: int
    clarity_score: int
    structure_score: int
    problem_solving_score: int
    complexity_score: int
    missing_concepts: list[str]
    feedback_bullets: list[str]
    suggested_improvement: str
    next_difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    next_question: InterviewQuestionPayload | None = None
    mode: Literal["mock_adaptive", "live_llm"]


class FocusEvent(BaseModel):
    timestamp: str
    event_type: Literal["hidden", "blur", "visible", "focus"]
    detail: str


class InterviewSessionSaveRequest(BaseModel):
    session_id: str
    student_id: str
    report: dict
    focus_events: list[FocusEvent] = Field(default_factory=list)


class MentorChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class MentorChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    student_name: str = "Alex Johnson"
    target_role: str = "Software Development Engineer"
    current_skills: list[str] = Field(default_factory=list)
    matched_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    resume_summary: str = ""
    recent_interview_summary: str = ""
    history: list[MentorChatMessage] = Field(default_factory=list)


class MentorChatResponse(BaseModel):
    reply: str
    mode: Literal["live_llm", "local_context"]
    action_label: str | None = None
    action_route: str | None = None
    note: str | None = None


