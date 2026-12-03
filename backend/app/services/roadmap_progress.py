import copy
from datetime import datetime, timezone
from uuid import NAMESPACE_DNS, UUID, uuid5

from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.models.profile import Profile
from app.models.roadmap import Roadmap

VALID_TASK_STATUSES = {"pending", "in_progress", "completed", "skipped"}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _deterministic_task_id(
    roadmap_id: UUID | str | None,
    step_number: int,
    task_index: int,
    title: str,
) -> str:
    seed = f"skillpath:{roadmap_id or 'roadmap'}:{step_number}:{task_index}:{title}"
    return str(uuid5(NAMESPACE_DNS, seed))


def _derive_step_status(tasks: list[dict], fallback: str = "pending") -> str:
    if not tasks:
        return fallback

    statuses = [task["status"] for task in tasks]
    if all(status == "completed" for status in statuses):
        return "completed"
    if all(status == "skipped" for status in statuses):
        return "skipped"
    if all(status in {"completed", "skipped"} for status in statuses) and "completed" in statuses:
        return "completed"
    if any(status in {"in_progress", "completed", "skipped"} for status in statuses):
        return "in_progress"
    return "pending"


def normalize_plan(
    plan: list[dict] | None,
    roadmap_id: UUID | str | None = None,
) -> tuple[list[dict], bool]:
    """Normalize roadmap plan steps and tasks into structured task dictionaries.

    Supports both modern structured task dicts and legacy string task entries.
    Returns (normalized_plan, was_modified).
    """
    if not plan:
        return [], False

    normalized = copy.deepcopy(plan)
    changed = False

    for step_idx, step in enumerate(normalized, start=1):
        step_number = step.get("step") or step_idx
        if step.get("step") != step_number:
            step["step"] = step_number
            changed = True

        raw_tasks = step.get("tasks") or []
        normalized_tasks: list[dict] = []

        for task_idx, raw_task in enumerate(raw_tasks, start=1):
            if isinstance(raw_task, str):
                normalized_tasks.append(
                    {
                        "task_id": _deterministic_task_id(
                            roadmap_id, step_number, task_idx, raw_task
                        ),
                        "title": raw_task,
                        "status": "pending",
                        "completed_at": None,
                        "updated_at": None,
                        "notes": None,
                    }
                )
                changed = True
                continue

            if isinstance(raw_task, dict):
                title = raw_task.get("title") or raw_task.get("name") or f"Task {task_idx}"
                task_id = raw_task.get("task_id")
                if not task_id:
                    task_id = _deterministic_task_id(
                        roadmap_id, step_number, task_idx, title
                    )
                    changed = True

                status = raw_task.get("status", "pending")
                if status not in VALID_TASK_STATUSES:
                    status = "pending"
                    changed = True

                task_obj = {
                    "task_id": str(task_id),
                    "title": title,
                    "status": status,
                    "completed_at": raw_task.get("completed_at"),
                    "updated_at": raw_task.get("updated_at"),
                    "notes": raw_task.get("notes"),
                }
                if task_obj != raw_task:
                    changed = True
                normalized_tasks.append(task_obj)

        step["tasks"] = normalized_tasks
        derived_status = _derive_step_status(
            normalized_tasks, fallback=step.get("status", "pending")
        )
        if step.get("status") != derived_status:
            step["status"] = derived_status
            changed = True

    return normalized, changed


def derive_roadmap_status(plan: list[dict], current_status: str | None) -> str:
    """Determine overall roadmap status from normalized plan tasks."""
    if current_status == "archived":
        return "archived"

    tasks = [task for step in plan for task in step.get("tasks", [])]
    if not tasks:
        return current_status or "active"

    statuses = [task["status"] for task in tasks]
    if all(status in {"completed", "skipped"} for status in statuses) and "completed" in statuses:
        return "completed"
    return "active"


def extract_tasks(
    plan: list[dict] | None,
    roadmap_id: UUID | str | None = None,
) -> list[dict]:
    """Flatten roadmap steps into task items enriched with step and skill context."""
    normalized, _ = normalize_plan(plan, roadmap_id=roadmap_id)
    flattened: list[dict] = []

    for step in normalized:
        step_num = step["step"]
        skill_name = step.get("skill", "")
        for task in step.get("tasks", []):
            flattened.append(
                {
                    "task_id": task["task_id"],
                    "step": step_num,
                    "skill": skill_name,
                    "title": task["title"],
                    "status": task["status"],
                    "completed_at": task.get("completed_at"),
                    "updated_at": task.get("updated_at"),
                    "notes": task.get("notes"),
                }
            )

    return flattened


def get_task_by_id(
    plan: list[dict] | None,
    task_id: UUID,
    roadmap_id: UUID | str | None = None,
) -> dict | None:
    """Find a single task by UUID inside a roadmap plan."""
    target_id = str(task_id)
    for task in extract_tasks(plan, roadmap_id=roadmap_id):
        if task["task_id"] == target_id:
            return task
    return None


def calculate_progress_from_plan(
    roadmap_id: UUID,
    profile_id: UUID | None,
    role_id: UUID | None,
    title: str,
    roadmap_status: str,
    plan: list[dict] | None,
) -> dict:
    """Compute overall and per-step progress metrics for a roadmap plan."""
    normalized, _ = normalize_plan(plan, roadmap_id=roadmap_id)
    all_tasks = extract_tasks(normalized, roadmap_id=roadmap_id)

    completed_items = [t for t in all_tasks if t["status"] == "completed"]
    in_progress_items = [t for t in all_tasks if t["status"] == "in_progress"]
    pending_items = [t for t in all_tasks if t["status"] == "pending"]
    skipped_items = [t for t in all_tasks if t["status"] == "skipped"]

    total_tasks = len(all_tasks)
    completed_count = len(completed_items)
    completion_percentage = (
        round((completed_count / total_tasks) * 100, 2) if total_tasks > 0 else 0.0
    )

    step_progress = []
    for step in normalized:
        step_tasks = step.get("tasks", [])
        step_total = len(step_tasks)
        step_completed = sum(1 for t in step_tasks if t["status"] == "completed")
        step_in_progress = sum(1 for t in step_tasks if t["status"] == "in_progress")
        step_pending = sum(1 for t in step_tasks if t["status"] == "pending")
        step_skipped = sum(1 for t in step_tasks if t["status"] == "skipped")
        step_pct = (
            round((step_completed / step_total) * 100, 2) if step_total > 0 else 0.0
        )

        step_progress.append(
            {
                "step": step["step"],
                "skill": step.get("skill", ""),
                "status": step.get("status", "pending"),
                "total_tasks": step_total,
                "completed_tasks": step_completed,
                "in_progress_tasks": step_in_progress,
                "pending_tasks": step_pending,
                "skipped_tasks": step_skipped,
                "completion_percentage": step_pct,
            }
        )

    return {
        "roadmap_id": roadmap_id,
        "profile_id": profile_id,
        "role_id": role_id,
        "title": title,
        "roadmap_status": roadmap_status,
        "total_tasks": total_tasks,
        "completed_tasks": completed_count,
        "in_progress_tasks": len(in_progress_items),
        "pending_tasks": len(pending_items),
        "skipped_tasks": len(skipped_items),
        "completion_percentage": completion_percentage,
        "completed_task_items": completed_items,
        "pending_task_items": pending_items,
        "in_progress_task_items": in_progress_items,
        "skipped_task_items": skipped_items,
        "step_progress": step_progress,
    }


def calculate_roadmap_progress(roadmap: Roadmap) -> dict:
    """Calculate full progress summary for a Roadmap ORM object."""
    return calculate_progress_from_plan(
        roadmap_id=roadmap.id,
        profile_id=roadmap.profile_id,
        role_id=roadmap.role_id,
        title=roadmap.title,
        roadmap_status=roadmap.status or "active",
        plan=roadmap.plan,
    )


def update_roadmap_task_status(
    db: Session,
    roadmap: Roadmap,
    task_id: UUID,
    new_status: str,
    notes: str | None = None,
) -> tuple[dict, dict]:
    """Update a single roadmap task's status and persist updated plan and roadmap status."""
    if new_status not in VALID_TASK_STATUSES:
        raise ValueError(f"Invalid task status: {new_status}")

    normalized, _ = normalize_plan(roadmap.plan, roadmap_id=roadmap.id)
    target_id = str(task_id)
    updated_task_ctx: dict | None = None
    now_iso = _utc_now_iso()

    for step in normalized:
        for task in step.get("tasks", []):
            if task["task_id"] == target_id:
                task["status"] = new_status
                task["updated_at"] = now_iso
                task["completed_at"] = now_iso if new_status == "completed" else None
                if notes is not None:
                    task["notes"] = notes

                updated_task_ctx = {
                    "task_id": task["task_id"],
                    "step": step["step"],
                    "skill": step.get("skill", ""),
                    "title": task["title"],
                    "status": task["status"],
                    "completed_at": task["completed_at"],
                    "updated_at": task["updated_at"],
                    "notes": task.get("notes"),
                }
                break

        if updated_task_ctx is not None:
            step["status"] = _derive_step_status(step.get("tasks", []))
            break

    if updated_task_ctx is None:
        raise LookupError("Roadmap task not found")

    roadmap.plan = normalized
    roadmap.status = derive_roadmap_status(normalized, roadmap.status)
    flag_modified(roadmap, "plan")

    db.commit()
    db.refresh(roadmap)

    progress = calculate_roadmap_progress(roadmap)
    return updated_task_ctx, progress


def build_roadmap_summary_item(roadmap: Roadmap) -> dict:
    """Build concise roadmap summary entry with task progress metrics."""
    normalized, _ = normalize_plan(roadmap.plan, roadmap_id=roadmap.id)
    progress = calculate_progress_from_plan(
        roadmap_id=roadmap.id,
        profile_id=roadmap.profile_id,
        role_id=roadmap.role_id,
        title=roadmap.title,
        roadmap_status=roadmap.status or "active",
        plan=normalized,
    )
    return {
        "roadmap_id": roadmap.id,
        "profile_id": roadmap.profile_id,
        "role_id": roadmap.role_id,
        "title": roadmap.title,
        "status": roadmap.status or "active",
        "created_at": roadmap.created_at,
        "total_steps": len(normalized),
        "total_tasks": progress["total_tasks"],
        "completed_tasks": progress["completed_tasks"],
        "pending_tasks": progress["pending_tasks"],
        "completion_percentage": progress["completion_percentage"],
    }


def calculate_student_progress_overview(
    profile: Profile,
    roadmaps: list[Roadmap],
) -> dict:
    """Aggregate roadmap progress across all roadmaps belonging to a student."""
    items = []
    total_tasks = 0
    completed_tasks = 0
    in_progress_tasks = 0
    pending_tasks = 0
    skipped_tasks = 0
    active_roadmaps = 0
    completed_roadmaps = 0

    for roadmap in roadmaps:
        progress = calculate_roadmap_progress(roadmap)
        status = roadmap.status or "active"
        if status == "completed":
            completed_roadmaps += 1
        elif status == "active":
            active_roadmaps += 1

        total_tasks += progress["total_tasks"]
        completed_tasks += progress["completed_tasks"]
        in_progress_tasks += progress["in_progress_tasks"]
        pending_tasks += progress["pending_tasks"]
        skipped_tasks += progress["skipped_tasks"]

        items.append(build_roadmap_summary_item(roadmap))

    overall_pct = (
        round((completed_tasks / total_tasks) * 100, 2) if total_tasks > 0 else 0.0
    )

    return {
        "profile_id": profile.id,
        "student": profile.name,
        "total_roadmaps": len(roadmaps),
        "active_roadmaps": active_roadmaps,
        "completed_roadmaps": completed_roadmaps,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress_tasks": in_progress_tasks,
        "pending_tasks": pending_tasks,
        "skipped_tasks": skipped_tasks,
        "overall_completion_percentage": overall_pct,
        "roadmaps": items,
    }
