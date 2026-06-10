import asyncio
import uuid

import pytest
from app.services.analysis.scoring import compute_overall_score, compute_vitamin_scores, risk_level
from app.services.analysis.scoring import RegionMetrics


def test_risk_level():
    assert risk_level(30) == "low"
    assert risk_level(50) == "moderate"
    assert risk_level(80) == "elevated"


def test_compute_vitamin_scores():
    metrics = {
        "under_eye_left": RegionMetrics("under_eye_left", 100, 128, 128, 20, 30, 25),
        "under_eye_right": RegionMetrics("under_eye_right", 100, 128, 128, 20, 30, 25),
        "cheek_left": RegionMetrics("cheek_left", 110, 128, 128, 25, 20, 30),
        "cheek_right": RegionMetrics("cheek_right", 110, 128, 128, 25, 20, 30),
        "lips": RegionMetrics("lips", 105, 128, 128, 22, 22, 28),
        "forehead": RegionMetrics("forehead", 115, 128, 128, 28, 15, 20),
    }
    results = compute_vitamin_scores(metrics)
    assert len(results) == 5
    assert all(0 <= r["score"] <= 100 for r in results)
    overall = compute_overall_score(results)
    assert 0 <= overall <= 100
