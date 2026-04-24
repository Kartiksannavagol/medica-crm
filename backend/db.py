# ============================================================
# backend/db.py
# PostgreSQL via SQLAlchemy ORM
# Table: interactions  (matches assignment spec)
# ============================================================

import os
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

# ── Connection URL ────────────────────────────────────────────
# Set env var before running:
#   export DATABASE_URL="postgresql://user:pass@localhost:5432/medica_crm"
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:password@localhost:5432/medica_crm"
)

engine       = create_engine(DATABASE_URL, echo=False, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base         = declarative_base()


# ── ORM Model ─────────────────────────────────────────────────
class Interaction(Base):
    """
    Table: interactions
    Stores every HCP interaction logged by field reps.
    """
    __tablename__ = "interactions"

    id               = Column(Integer, primary_key=True, autoincrement=True, index=True)
    hcp_name         = Column(String(255), nullable=False, index=True)
    interaction_type = Column(String(50),  nullable=False)    # Meeting | Call | Email | Conference
    date             = Column(String(20),  nullable=True)     # ISO date string
    time             = Column(String(10),  nullable=True)     # HH:MM
    attendees        = Column(Text,        nullable=True)
    topics_discussed = Column(Text,        nullable=True)
    materials_shared = Column(Text,        nullable=True)     # JSON array as string
    samples_distributed = Column(Text,     nullable=True)     # JSON array as string
    sentiment        = Column(String(50),  nullable=True)     # Positive | Neutral | Negative
    outcomes         = Column(Text,        nullable=True)
    follow_up        = Column(Text,        nullable=True)
    created_at       = Column(DateTime,    default=datetime.utcnow)

    def to_dict(self):
        return {
            "id":               self.id,
            "hcp_name":         self.hcp_name,
            "interaction_type": self.interaction_type,
            "date":             self.date,
            "time":             self.time,
            "attendees":        self.attendees,
            "topics_discussed": self.topics_discussed,
            "materials_shared": self.materials_shared,
            "samples_distributed": self.samples_distributed,
            "sentiment":        self.sentiment,
            "outcomes":         self.outcomes,
            "follow_up":        self.follow_up,
            "created_at":       str(self.created_at),
        }