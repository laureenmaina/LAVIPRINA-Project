"""add feed intake records

Revision ID: 38021cbfe0e9
Revises: 7905445b19d6
Create Date: 2026-11-27 11:02:37.632335

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '38021cbfe0e9'
down_revision = '7905445b19d6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "feed_intake_records",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("owner_id", sa.Integer(), nullable=False),
        sa.Column("animal_id", sa.Integer(), nullable=False),
        sa.Column("record_date", sa.Date(), nullable=False),
        sa.Column("feed_type", sa.String(length=100), nullable=False),
        sa.Column("quantity_kg", sa.Numeric(precision=12, scale=3), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.CheckConstraint(
            "quantity_kg > 0", name="ck_feed_intake_positive_quantity"
        ),
        sa.ForeignKeyConstraint(["animal_id"], ["animals.id"]),
        sa.ForeignKeyConstraint(["owner_id"], ["owners.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_feed_intake_records_animal_id",
        "feed_intake_records",
        ["animal_id"],
        unique=False,
    )
    op.create_index(
        "ix_feed_intake_records_owner_id",
        "feed_intake_records",
        ["owner_id"],
        unique=False,
    )
    op.create_index(
        "ix_feed_intake_records_record_date",
        "feed_intake_records",
        ["record_date"],
        unique=False,
    )


def downgrade():
    op.drop_index(
        "ix_feed_intake_records_record_date", table_name="feed_intake_records"
    )
    op.drop_index(
        "ix_feed_intake_records_owner_id", table_name="feed_intake_records"
    )
    op.drop_index(
        "ix_feed_intake_records_animal_id", table_name="feed_intake_records"
    )
    op.drop_table("feed_intake_records")
