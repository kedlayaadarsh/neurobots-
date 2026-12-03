import unittest
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.models.profile import Profile
from app.models.roadmap import Roadmap
from app.models.role import CareerRole
from app.models.role_skill import RoleSkill
from app.models.skill import Skill


@compiles(PG_UUID, "sqlite")
def _compile_uuid_sqlite(type_, compiler, **kw):
    return "CHAR(36)"


@compiles(JSONB, "sqlite")
def _compile_jsonb_sqlite(type_, compiler, **kw):
    return "TEXT"


class RoadmapProgressAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=cls.engine)
        cls.TestingSessionLocal = sessionmaker(
            autocommit=False, autoflush=False, bind=cls.engine
        )

    @classmethod
    def tearDownClass(cls):
        Base.metadata.drop_all(bind=cls.engine)
        cls.engine.dispose()

    def setUp(self):
        def override_get_db():
            db = self.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

        db = self.TestingSessionLocal()
        try:
            db.query(Roadmap).delete()
            db.query(RoleSkill).delete()
            db.query(Profile).delete()
            db.query(CareerRole).delete()
            db.query(Skill).delete()
            db.commit()

            self.profile_id = uuid4()
            self.role_id = uuid4()
            profile = Profile(
                id=self.profile_id,
                name="Ananya Sharma",
                email=f"ananya_{uuid4().hex[:6]}@example.com",
                degree="B.Tech",
                branch="CSE",
                graduation_year=2027,
                target_role="Backend Developer",
            )
            role = CareerRole(
                id=self.role_id,
                name="Backend Developer",
                description="Builds APIs and backend services",
            )
            skill_python = Skill(id=uuid4(), name="Python", category="Programming")
            skill_sql = Skill(id=uuid4(), name="SQL", category="Database")
            db.add_all([profile, role, skill_python, skill_sql])
            db.flush()

            db.add_all(
                [
                    RoleSkill(
                        role_id=self.role_id,
                        skill_id=skill_python.id,
                        required_level=80,
                        importance=5,
                    ),
                    RoleSkill(
                        role_id=self.role_id,
                        skill_id=skill_sql.id,
                        required_level=75,
                        importance=4,
                    ),
                ]
            )
            db.commit()
        finally:
            db.close()

    def tearDown(self):
        app.dependency_overrides.clear()

    def test_invalid_uuid_returns_422_across_roles_and_roadmaps(self):
        self.assertEqual(self.client.get("/api/roles/not-a-uuid").status_code, 422)
        self.assertEqual(
            self.client.get("/api/role-skills/not-a-uuid").status_code, 422
        )
        self.assertEqual(
            self.client.get("/api/roadmaps/not-a-uuid").status_code, 422
        )
        self.assertEqual(
            self.client.get("/api/roadmaps/not-a-uuid/progress").status_code, 422
        )

    def test_full_roadmap_progress_workflow(self):
        gen_resp = self.client.post(
            f"/api/roadmaps/generate/{self.profile_id}/{self.role_id}"
        )
        self.assertEqual(gen_resp.status_code, 200)
        gen_data = gen_resp.json()
        roadmap_id = gen_data["roadmap_id"]
        self.assertEqual(gen_data["total_steps"], 2)
        self.assertEqual(gen_data["total_tasks"], 8)

        # View roadmap with progress summary
        get_resp = self.client.get(f"/api/roadmaps/{roadmap_id}")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(
            get_resp.json()["progress_summary"]["completion_percentage"], 0.0
        )

        # List tasks with filtering & pagination
        tasks_resp = self.client.get(
            f"/api/roadmaps/{roadmap_id}/tasks",
            params={"skill": "Python", "limit": 2, "offset": 0},
        )
        self.assertEqual(tasks_resp.status_code, 200)
        tasks_data = tasks_resp.json()
        self.assertEqual(tasks_data["total"], 4)
        self.assertEqual(len(tasks_data["tasks"]), 2)
        first_task_id = tasks_data["tasks"][0]["task_id"]
        second_task_id = tasks_data["tasks"][1]["task_id"]

        # View single task
        detail_resp = self.client.get(
            f"/api/roadmaps/{roadmap_id}/tasks/{first_task_id}"
        )
        self.assertEqual(detail_resp.status_code, 200)
        self.assertEqual(detail_resp.json()["task"]["status"], "pending")

        # Update task status to in_progress with notes
        patch_resp = self.client.patch(
            f"/api/roadmaps/{roadmap_id}/tasks/{first_task_id}",
            json={"status": "in_progress", "notes": "Started official docs"},
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertEqual(patch_resp.json()["task"]["status"], "in_progress")
        self.assertEqual(patch_resp.json()["task"]["notes"], "Started official docs")
        self.assertIsNone(patch_resp.json()["task"]["completed_at"])

        # Mark task as completed
        complete_resp = self.client.post(
            f"/api/roadmaps/{roadmap_id}/tasks/{first_task_id}/complete"
        )
        self.assertEqual(complete_resp.status_code, 200)
        comp_data = complete_resp.json()
        self.assertEqual(comp_data["task"]["status"], "completed")
        self.assertIsNotNone(comp_data["task"]["completed_at"])
        self.assertEqual(comp_data["completion_percentage"], 12.5)
        self.assertEqual(comp_data["roadmap_status"], "active")

        # Mark second task in_progress, check progress summary
        self.client.patch(
            f"/api/roadmaps/{roadmap_id}/tasks/{second_task_id}",
            json={"status": "in_progress"},
        )
        prog_resp = self.client.get(f"/api/roadmaps/{roadmap_id}/progress")
        self.assertEqual(prog_resp.status_code, 200)
        prog = prog_resp.json()
        self.assertEqual(prog["total_tasks"], 8)
        self.assertEqual(prog["completed_tasks"], 1)
        self.assertEqual(prog["in_progress_tasks"], 1)
        self.assertEqual(prog["pending_tasks"], 6)
        self.assertEqual(prog["completion_percentage"], 12.5)
        self.assertEqual(len(prog["completed_task_items"]), 1)
        self.assertEqual(len(prog["pending_task_items"]), 6)

        # Complete all remaining tasks -> roadmap status becomes completed (100%)
        all_tasks = self.client.get(f"/api/roadmaps/{roadmap_id}/tasks").json()["tasks"]
        for t in all_tasks:
            if t["status"] != "completed":
                r = self.client.post(
                    f"/api/roadmaps/{roadmap_id}/tasks/{t['task_id']}/complete"
                )
                self.assertEqual(r.status_code, 200)

        final_prog = self.client.get(f"/api/roadmaps/{roadmap_id}/progress").json()
        self.assertEqual(final_prog["completion_percentage"], 100.0)
        self.assertEqual(final_prog["roadmap_status"], "completed")

        # Student roadmaps list & student progress overview
        list_resp = self.client.get(f"/api/roadmaps/profile/{self.profile_id}")
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(list_resp.json()["total"], 1)

        overview_resp = self.client.get(
            f"/api/roadmaps/profile/{self.profile_id}/progress"
        )
        self.assertEqual(overview_resp.status_code, 200)
        overview = overview_resp.json()
        self.assertEqual(overview["completed_roadmaps"], 1)
        self.assertEqual(overview["overall_completion_percentage"], 100.0)

    def test_legacy_string_tasks_roadmap_can_be_viewed_and_completed(self):
        legacy_id = uuid4()
        db = self.TestingSessionLocal()
        try:
            db.add(
                Roadmap(
                    id=legacy_id,
                    profile_id=self.profile_id,
                    role_id=self.role_id,
                    title="Legacy Roadmap",
                    plan=[
                        {
                            "step": 1,
                            "skill": "Python",
                            "current_level": 10,
                            "target_level": 80,
                            "gap": 70,
                            "importance": 5,
                            "tasks": ["Study Python basics", "Build CLI app"],
                            "status": "pending",
                        }
                    ],
                    status="active",
                )
            )
            db.commit()
        finally:
            db.close()

        tasks_resp = self.client.get(f"/api/roadmaps/{legacy_id}/tasks")
        self.assertEqual(tasks_resp.status_code, 200)
        tasks = tasks_resp.json()["tasks"]
        self.assertEqual(len(tasks), 2)

        complete_resp = self.client.post(
            f"/api/roadmaps/{legacy_id}/tasks/{tasks[0]['task_id']}/complete"
        )
        self.assertEqual(complete_resp.status_code, 200)
        self.assertEqual(complete_resp.json()["completion_percentage"], 50.0)

    def test_404_and_422_errors(self):
        missing_id = uuid4()
        self.assertEqual(
            self.client.get(f"/api/roadmaps/{missing_id}/progress").status_code, 404
        )
        self.assertEqual(
            self.client.get(f"/api/roadmaps/profile/{missing_id}/progress").status_code,
            404,
        )

        gen_resp = self.client.post(
            f"/api/roadmaps/generate/{self.profile_id}/{self.role_id}"
        )
        roadmap_id = gen_resp.json()["roadmap_id"]
        self.assertEqual(
            self.client.get(f"/api/roadmaps/{roadmap_id}/tasks/{missing_id}").status_code,
            404,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/roadmaps/{roadmap_id}/tasks/{missing_id}",
                json={"status": "completed"},
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/roadmaps/{roadmap_id}/tasks/{missing_id}",
                json={"status": "invalid_status"},
            ).status_code,
            422,
        )


if __name__ == "__main__":
    unittest.main()
