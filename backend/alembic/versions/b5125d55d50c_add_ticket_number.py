"""add ticket number

Revision ID: b5125d55d50c
Revises: dc37231fffda
Create Date: 2026-05-02 01:24:46.749448

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b5125d55d50c'
down_revision: Union[str, Sequence[str], None] = 'dc37231fffda'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Crear la secuencia primero
    op.execute("CREATE SEQUENCE IF NOT EXISTS ticket_number_seq START 1")
    
    # Agregar la columna usando la secuencia
    op.add_column('tickets', sa.Column(
        'ticket_number',
        sa.Integer(),
        server_default=sa.text("nextval('ticket_number_seq')"),
        nullable=False
    ))
    op.create_index(op.f('ix_tickets_ticket_number'), 'tickets', ['ticket_number'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_tickets_ticket_number'), table_name='tickets')
    op.drop_column('tickets', 'ticket_number')
    op.execute("DROP SEQUENCE IF EXISTS ticket_number_seq")