import unittest
from datetime import date

from flask_jwt_extended import create_access_token

from app import app, db
from models import Animal, Owner


class FeedIntakeApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app.config.update(
            TESTING=True,
            SQLALCHEMY_DATABASE_URI="sqlite://",
            SQLALCHEMY_ENGINE_OPTIONS={},
        )

    def setUp(self):
        with app.app_context():
            db.session.remove()
            db.drop_all()
            db.create_all()

            self.owner = Owner(
                username="owner",
                email="owner@example.test",
                password_hash="unused",
            )
            other_owner = Owner(
                username="other",
                email="other@example.test",
                password_hash="unused",
            )
            db.session.add_all([self.owner, other_owner])
            db.session.flush()

            self.animal = self.make_animal(self.owner.id, "TAG-1")
            other_animal = self.make_animal(other_owner.id, "TAG-2")
            db.session.add_all([self.animal, other_animal])
            db.session.commit()

            self.animal_id = self.animal.id
            self.other_animal_id = other_animal.id
            self.token = create_access_token(identity=str(self.owner.id))

        self.client = app.test_client()
        self.headers = {"Authorization": f"Bearer {self.token}"}

    @staticmethod
    def make_animal(owner_id, tag):
        return Animal(
            owner_id=owner_id,
            tagnumber=tag,
            name=tag,
            type="cow",
            breed="Local",
            sex="Female",
            birthdate=date(2020, 1, 1),
            currentweight=350,
            status="Active",
        )

    def tearDown(self):
        with app.app_context():
            db.session.remove()

    def test_records_consumption_and_lists_only_the_current_owner_records(self):
        response = self.client.post(
            "/api/feed-intake",
            headers=self.headers,
            json={
                "animal_id": self.animal_id,
                "record_date": "2026-11-27",
                "feed_type": "Dairy meal",
                "quantity_kg": 2.375,
                "notes": "Morning feed",
            },
        )

        self.assertEqual(response.status_code, 201)
        record_id = response.json["record"]["id"]
        self.assertEqual(response.json["record"]["quantity_kg"], 2.375)

        listing = self.client.get("/api/feed-intake", headers=self.headers)
        self.assertEqual(listing.status_code, 200)
        self.assertEqual([row["id"] for row in listing.json], [record_id])
        self.assertEqual(listing.json[0]["animal_id"], self.animal_id)

    def test_rejects_animal_from_another_owner_and_nonpositive_quantity(self):
        foreign_animal = self.client.post(
            "/api/feed-intake",
            headers=self.headers,
            json={
                "animal_id": self.other_animal_id,
                "feed_type": "Hay",
                "quantity_kg": 1,
            },
        )
        zero_quantity = self.client.post(
            "/api/feed-intake",
            headers=self.headers,
            json={
                "animal_id": self.animal_id,
                "feed_type": "Hay",
                "quantity_kg": 0,
            },
        )

        self.assertEqual(foreign_animal.status_code, 400)
        self.assertEqual(zero_quantity.status_code, 400)

    def test_rejects_records_with_more_than_three_decimal_places(self):
        response = self.client.post(
            "/api/feed-intake",
            headers=self.headers,
            json={
                "animal_id": self.animal_id,
                "feed_type": "Hay",
                "quantity_kg": 0.0001,
            },
        )

        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
