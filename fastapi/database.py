import os
from sqlalchemy import create_engine, Column, Integer, String, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker
from pgvector.sqlalchemy import Vector
from sqlalchemy import text
from dotenv import load_dotenv
from datetime import datetime

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", ".env"))

DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://kornprasert@localhost:5432/eventpass_v2?schema=public"
)

if "?" in DATABASE_URL:
    DATABASE_URL = DATABASE_URL.split("?")[0]

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"
    id = Column(Integer, primary_key=True, index=True)
    photo_id = Column(String, index=True, nullable=True)
    user_id = Column(String, index=True, nullable=True)
    embedding = Column(Vector(512))

class DetectedFace(Base):
    __tablename__ = "DetectedFace"
    id = Column(String, primary_key=True)
    photoId = Column(String, index=True, nullable=False)
    boundingBox = Column(String, nullable=False) 
    matchedUserId = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.utcnow)

with engine.connect() as conn:
    conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector;"))
    conn.commit()

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()