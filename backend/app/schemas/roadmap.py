from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

TaskStatus = Literal["pending", "in_progress", "completed", "skipped"]


class RoadmapTaskResponse(BaseModel):
    task_id: UUID
    step: int
    skill: str
    title: str
    status: TaskStatus
    completed_at: datetime | None = None
    updated_at: datetime | None = None
    notes: str | None = None


class RoadmapTaskUpdate(BaseModel):
    status: TaskStatus
    notes: str | None = Field(default=None, max_length=1000)


class RoadmapTaskCompleteRequest(BaseModel):
    notes: str | None = Field(default=None, max_length=1000)


class StepProgressSummary(BaseModel):
    step: int
    skill: str
    status: str
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    pending_tasks: int
    skipped_tasks: int
    completion_percentage: float


class RoadmapProgressSummary(BaseModel):
    roadmap_id: UUID
    profile_id: UUID | None = None
    role_id: UUID | None = None
    title: str
    roadmap_status: str
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    pending_tasks: int
    skipped_tasks: int
    completion_percentage: float
    completed_task_items: list[RoadmapTaskResponse]
    pending_task_items: list[RoadmapTaskResponse]
    in_progress_task_items: list[RoadmapTaskResponse]
    skipped_task_items: list[RoadmapTaskResponse]
    step_progress: list[StepProgressSummary]


class RoadmapTaskListResponse(BaseModel):
    roadmap_id: UUID
    total: int
    limit: int
    offset: int
    tasks: list[RoadmapTaskResponse]


class RoadmapTaskDetailResponse(BaseModel):
    roadmap_id: UUID
    task: RoadmapTaskResponse


class RoadmapTaskMutationResponse(BaseModel):
    message: str
    roadmap_id: UUID
    roadmap_status: str
    completion_percentage: float
    task: RoadmapTaskResponse


class RoadmapSummaryItem(BaseModel):
    roadmap_id: UUID
    profile_id: UUID | None = None
    role_id: UUID | None = None
    title: str
    status: str
    created_at: datetime | None = None
    total_steps: int
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    completion_percentage: float


class StudentRoadmapsListResponse(BaseModel):
    profile_id: UUID
    student: str
    total: int
    limit: int
    offset: int
    roadmaps: list[RoadmapSummaryItem]


class StudentRoadmapProgressOverview(BaseModel):
    profile_id: UUID
    student: str
    total_roadmaps: int
    active_roadmaps: int
    completed_roadmaps: int
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    pending_tasks: int
    skipped_tasks: int
    overall_completion_percentage: float
    roadmaps: list[RoadmapSummaryItem]


class RoadmapDetailResponse(BaseModel):
    roadmap_id: UUID
    profile_id: UUID | None = None
    role_id: UUID | None = None
    title: str
    plan: list[dict[str, Any]]
    status: str
    created_at: datetime | None = None
    progress_summary: RoadmapProgressSummary
