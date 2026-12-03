import unittest
from types import SimpleNamespace
from uuid import UUID, uuid4

from app.services.roadmap_generator import generate_roadmap
from app.services.roadmap_progress import (
    calculate_progress_from_plan,
    calculate_student_progress_overview,
    derive_roadmap_status,
    extract_tasks,
    get_task_by_id,
    normalize_plan,
)


class RoadmapProgressUnitTests(unittest.TestCase):
    def test_generate_roadmap_sequential_steps_and_structured_tasks(self):
        analysis = [
            {
                "skill": "Testing",
                "current_level": 80,
                "required_level": 75,
                "gap": 0,
                "importance": 5,
            },
            {
                "skill": "Python",
                "current_level": 40,
                "required_level": 80,
                "gap": 40,
                "importance": 5,
            },
            {
                "skill": "Docker",
                "current_level": 10,
                "required_level": 60,
                "gap": 50,
                "importance": 3,
            },
        ]

        plan = generate_roadmap(analysis)
        self.assertEqual(len(plan), 2)
        self.assertEqual(plan[0]["step"], 1)
        self.assertEqual(plan[0]["skill"], "Python")
        self.assertEqual(plan[1]["step"], 2)
        self.assertEqual(plan[1]["skill"], "Docker")
        self.assertEqual(len(plan[0]["tasks"]), 4)
        for task in plan[0]["tasks"]:
            UUID(task["task_id"])
            self.assertEqual(task["status"], "pending")
            self.assertIsNone(task["completed_at"])

    def test_normalize_legacy_string_tasks_is_deterministic(self):
        roadmap_id = uuid4()
        legacy_plan = [
            {
                "step": 1,
                "skill": "SQL",
                "current_level": 20,
                "target_level": 80,
                "gap": 60,
                "importance": 5,
                "tasks": [
                    "Study the fundamentals of SQL",
                    "Complete practical exercises in SQL",
                ],
                "status": "pending",
            }
        ]

        norm1, changed1 = normalize_plan(legacy_plan, roadmap_id=roadmap_id)
        norm2, changed2 = normalize_plan(legacy_plan, roadmap_id=roadmap_id)

        self.assertTrue(changed1)
        self.assertTrue(changed2)
        self.assertEqual(
            norm1[0]["tasks"][0]["task_id"],
            norm2[0]["tasks"][0]["task_id"],
        )
        self.assertEqual(norm1[0]["tasks"][0]["title"], "Study the fundamentals of SQL")
        self.assertEqual(norm1[0]["tasks"][0]["status"], "pending")

    def test_progress_calculation_and_status_derivation(self):
        roadmap_id = uuid4()
        profile_id = uuid4()
        role_id = uuid4()
        plan = generate_roadmap(
            [
                {
                    "skill": "Python",
                    "current_level": 20,
                    "required_level": 80,
                    "gap": 60,
                    "importance": 5,
                }
            ]
        )
        plan[0]["tasks"][0]["status"] = "completed"
        plan[0]["tasks"][1]["status"] = "in_progress"

        normalized, _ = normalize_plan(plan, roadmap_id=roadmap_id)
        self.assertEqual(normalized[0]["status"], "in_progress")
        self.assertEqual(derive_roadmap_status(normalized, "active"), "active")

        summary = calculate_progress_from_plan(
            roadmap_id=roadmap_id,
            profile_id=profile_id,
            role_id=role_id,
            title="Backend Developer Career Roadmap",
            roadmap_status="active",
            plan=normalized,
        )
        self.assertEqual(summary["total_tasks"], 4)
        self.assertEqual(summary["completed_tasks"], 1)
        self.assertEqual(summary["in_progress_tasks"], 1)
        self.assertEqual(summary["pending_tasks"], 2)
        self.assertEqual(summary["completion_percentage"], 25.0)
        self.assertEqual(len(summary["step_progress"]), 1)
        self.assertEqual(summary["step_progress"][0]["completion_percentage"], 25.0)

        for task in normalized[0]["tasks"]:
            task["status"] = "completed"
        normalized_done, _ = normalize_plan(normalized, roadmap_id=roadmap_id)
        self.assertEqual(normalized_done[0]["status"], "completed")
        self.assertEqual(derive_roadmap_status(normalized_done, "active"), "completed")

    def test_extract_and_get_task_by_id(self):
        plan = generate_roadmap(
            [
                {
                    "skill": "Git",
                    "current_level": 10,
                    "required_level": 70,
                    "gap": 60,
                    "importance": 4,
                }
            ]
        )
        tasks = extract_tasks(plan)
        self.assertEqual(len(tasks), 4)
        target_id = UUID(tasks[2]["task_id"])
        found = get_task_by_id(plan, target_id)
        self.assertIsNotNone(found)
        self.assertEqual(found["title"], tasks[2]["title"])
        self.assertIsNone(get_task_by_id(plan, uuid4()))

    def test_student_progress_overview(self):
        profile = SimpleNamespace(id=uuid4(), name="Aarav")
        plan1 = generate_roadmap(
            [
                {
                    "skill": "Python",
                    "current_level": 20,
                    "required_level": 80,
                    "gap": 60,
                    "importance": 5,
                }
            ]
        )
        for task in plan1[0]["tasks"]:
            task["status"] = "completed"

        plan2 = generate_roadmap(
            [
                {
                    "skill": "SQL",
                    "current_level": 20,
                    "required_level": 80,
                    "gap": 60,
                    "importance": 5,
                }
            ]
        )
        roadmap1 = SimpleNamespace(
            id=uuid4(),
            profile_id=profile.id,
            role_id=uuid4(),
            title="Roadmap 1",
            plan=plan1,
            status="completed",
            created_at=None,
        )
        roadmap2 = SimpleNamespace(
            id=uuid4(),
            profile_id=profile.id,
            role_id=uuid4(),
            title="Roadmap 2",
            plan=plan2,
            status="active",
            created_at=None,
        )

        overview = calculate_student_progress_overview(profile, [roadmap1, roadmap2])
        self.assertEqual(overview["total_roadmaps"], 2)
        self.assertEqual(overview["completed_roadmaps"], 1)
        self.assertEqual(overview["active_roadmaps"], 1)
        self.assertEqual(overview["total_tasks"], 8)
        self.assertEqual(overview["completed_tasks"], 4)
        self.assertEqual(overview["pending_tasks"], 4)
        self.assertEqual(overview["overall_completion_percentage"], 50.0)


if __name__ == "__main__":
    unittest.main()
