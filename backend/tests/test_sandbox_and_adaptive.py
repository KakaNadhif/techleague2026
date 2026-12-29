"""Regression tests for Sandbox Simulated Publish and Adaptive Strategy payload."""
import json
from datetime import datetime, timezone

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from src.agents import publisher
from src.api import _calendar_payload
from src.core import publication_service as ps
from src.core.db import AnalyticsInsight, Base, ContentStrategyItem, PostAnalytics, Publication


def _session_factory():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, expire_on_commit=False)


def test_simulated_publish_creates_sandbox_publication_and_analytics():
    factory = _session_factory()
    with factory() as s:
        pub = Publication(
            run_id="run-sim-1",
            platform="instagram",
            media_type="carousel",
            caption="Uji simulasi sandbox",
            hashtags_json="[]",
            image_urls_json=json.dumps(["s1.png", "s2.png"]),
            dedupe_key="dedupe-sim-1",
            status=ps.SCHEDULED,
            approved_at=datetime.now(timezone.utc),
            approved_by="demo",
        )
        s.add(pub)
        s.commit()
        pub_id = pub.id

    res = publisher.execute_publication(pub_id, simulate=True, session_factory=factory)
    assert res["ok"] is True
    assert res["simulated"] is True
    assert res["status"] == ps.PUBLISHED
    assert res["media_id"].startswith("sim_")

    # Idempotency: second call returns already_published without duplicating analytics
    res2 = publisher.execute_publication(pub_id, simulate=True, session_factory=factory)
    assert res2["ok"] is True
    assert res2.get("already_published") is True

    with factory() as s:
        rows = s.scalars(select(PostAnalytics).where(PostAnalytics.publication_id == pub_id)).all()
        assert len(rows) == 1
        assert rows[0].is_simulated is True
        assert rows[0].source == "sandbox_simulation"
        assert rows[0].reach > 0


def test_calendar_payload_exposes_adaptive_feedback_summary():
    factory = _session_factory()
    with factory() as s:
        ins = AnalyticsInsight(
            title="Carousel unggul pada metrik saves",
            observation="Carousel meraih saves 2x lebih tinggi dibanding single image.",
            recommended_action="Perbanyak topik edukasi berbasis Carousel.",
            confidence="high",
            data_points_json=json.dumps({"is_simulated": True, "sample_size": 6}),
        )
        s.add(ins)
        s.flush()
        item = ContentStrategyItem(
            plan_date="2026-12-30",
            topic="Panduan Praktis Riset Konten",
            format="carousel",
            content_pillar="Edukasi Bisnis",
            objective="Saves & Edukasi",
            target_segment="UMKM",
            scheduled_slot="09:00 WIB",
            rationale="Disesuaikan dari insight analitik.",
            status="draft",
            feedback_insight_id=ins.id,
        )
        s.add(item)
        s.commit()

        payload = _calendar_payload([item], session=s)
        assert payload["adaptive_summary"]["adapted_items"] == 1
        assert payload["adaptive_summary"]["active_insight_id"] == ins.id
        assert len(payload["feedback_insights"]) == 1
        assert payload["feedback_insights"][0]["title"] == ins.title
