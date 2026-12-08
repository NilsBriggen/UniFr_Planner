"""Per-account AI assistant credentials and rate limits."""

from alembic import op
import sqlalchemy as sa

revision = "0008_account_ai"
down_revision = "0007_catalogue_archive"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "account_ai_settings",
        sa.Column(
            "user_id",
            sa.String(64),
            sa.ForeignKey("account_user.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("provider", sa.String(32), nullable=False),
        sa.Column("base_url", sa.String(500)),
        sa.Column("model", sa.String(100), nullable=False),
        sa.Column("key_ciphertext", sa.LargeBinary(), nullable=False),
        sa.Column("key_nonce", sa.LargeBinary(), nullable=False),
        sa.Column("key_last4", sa.String(4), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
    )
    op.create_table(
        "account_ai_rate_limit",
        sa.Column("key", sa.String(64), primary_key=True),
        sa.Column("window", sa.Integer(), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("account_ai_rate_limit")
    op.drop_table("account_ai_settings")
