"""Regresión CU-01: el fragmento correcto puede quedar lejos en la lista vectorial."""

import json
import math

from pgvector.sqlalchemy.vector import VECTOR
from sqlalchemy import create_engine, event, func
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.models import Base, Chunk, Document, DocumentStatus, Page, PageStatus
from app.rag import vector
from app.rag.answer import retrieve

QUESTION = "¿Cuántas especies forestales arbóreas protege la Ley Forestal cubana?"
LITERAL = "La Ley Forestal cubana protege 60 especies forestales arbóreas"
ALIGNED = (
    "ruido828",
    "ruido77",
    "ruido677",
    "ruido612",
    "ruido404",
    "ruido2980",
    "ruido2950",
    "ruido2705",
    "ruido2694",
    "ruido2676",
)
FILLER = [f"relleno{i}" for i in range(200)]
NOISE = [
    f"Rúbrica {i}: {ALIGNED[i % len(ALIGNED)]}" + (f" {FILLER[i]}" if i % 5 == 0 else "")
    for i in range(60)
]
CORRECT = f"{LITERAL}. " + " ".join(FILLER)
VERSION = "v" * 64


def cosine(a: str, b: str) -> float:
    first, second = json.loads(a), json.loads(b)
    dot = sum(x * y for x, y in zip(first, second))
    norm = math.sqrt(sum(x * x for x in first) * sum(y * y for y in second))
    return 1 - dot / norm


def test_retrieve_keeps_relevant_chunk_beyond_limit(monkeypatch):
    monkeypatch.setenv("ATENEO_EMBED_DIM", "256")
    monkeypatch.setenv("ATENEO_MAX_DISTANCE", "0.5")
    monkeypatch.setenv("ATENEO_RETRIEVAL", "vector")  # en hybrid el texto ya lo encontraría

    def cosine_distance(self, other):
        return func.cosine_distance(self.expr, json.dumps(other))

    monkeypatch.setattr(VECTOR.Comparator, "cosine_distance", cosine_distance)
    engine = create_engine("sqlite://", poolclass=StaticPool)

    @event.listens_for(engine, "connect")
    def pgvector_functions(connection, _record):
        connection.create_function("vector_dims", 1, lambda value: len(json.loads(value)))
        connection.create_function("cosine_distance", 2, cosine)

    Base.metadata.create_all(engine)
    texts = NOISE + [CORRECT]
    with Session(engine) as session:
        session.add(
            Document(
                id="forestal",
                title="Ley Forestal",
                filename="forestal.pdf",
                version=VERSION,
                year=2,
                subject="Derecho ambiental",
                topic="Especies protegidas",
                status=DocumentStatus.INDEXED,
                chunk_settings={},
                pages=[Page(number=1, label=None, text=CORRECT, status=PageStatus.TEXT)],
            )
        )
        session.flush()
        for number, (text, embedding) in enumerate(
            zip(texts, vector.fake_embedder(texts), strict=True), 1
        ):
            session.add(
                Chunk(
                    id=f"c{number:03}",
                    document_id="forestal",
                    document_version=VERSION,
                    page_number=1,
                    start_offset=0,
                    end_offset=len(text),
                    text=text,
                    embedding=embedding,
                )
            )
        session.commit()

        passages = retrieve(
            session,
            QUESTION,
            vector.fake_embedder,
            year=None,
            subject=None,
            topic=None,
            limit=5,
        )
        assert len(passages) == 1
        assert passages[0]["chunk_id"] == "c061"
        assert LITERAL in passages[0]["text"]
    engine.dispose()
