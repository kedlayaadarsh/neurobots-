
def generate_roadmap(skill_analysis):
    roadmap = []

    priority = sorted(
        skill_analysis,
        key=lambda item: (
            item["importance"],
            item["gap"]
        ),
        reverse=True
    )

    for index, item in enumerate(priority, start=1):

        if item["gap"] == 0:
            continue

        roadmap.append({
            "step": index,
            "skill": item["skill"],
            "current_level": item["current_level"],
            "target_level": item["required_level"],
            "gap": item["gap"],
            "importance": item["importance"],
            "tasks": [
                f"Study the fundamentals of {item['skill']}",
                f"Complete practical exercises in {item['skill']}",
                f"Build a small project using {item['skill']}",
                f"Complete an assessment for {item['skill']}"
            ],
            "status": "pending"
        })

    return roadmap
