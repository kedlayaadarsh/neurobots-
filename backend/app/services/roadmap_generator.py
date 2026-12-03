import uuid


def _build_task(title: str) -> dict:
    return {
        "task_id": str(uuid.uuid4()),
        "title": title,
        "status": "pending",
        "completed_at": None,
        "updated_at": None,
        "notes": None,
    }


def generate_roadmap(skill_analysis: list[dict]) -> list[dict]:
    """Generate a prioritized learning roadmap from skill gap analysis items."""
    roadmap = []

    priority = sorted(
        skill_analysis,
        key=lambda item: (
            item["importance"],
            item["gap"],
        ),
        reverse=True,
    )

    step_number = 1
    for item in priority:
        if item["gap"] == 0:
            continue

        skill_name = item["skill"]
        task_titles = [
            f"Study the fundamentals of {skill_name}",
            f"Complete practical exercises in {skill_name}",
            f"Build a small project using {skill_name}",
            f"Complete an assessment for {skill_name}",
        ]

        roadmap.append(
            {
                "step": step_number,
                "skill": skill_name,
                "current_level": item["current_level"],
                "target_level": item["required_level"],
                "gap": item["gap"],
                "importance": item["importance"],
                "tasks": [_build_task(title) for title in task_titles],
                "status": "pending",
            }
        )
        step_number += 1

    return roadmap
