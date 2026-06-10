import base64
from typing import Any

import cv2
import numpy as np

from app.schemas import MEDICAL_DISCLAIMER
from app.services.analysis.face_detection import bbox_to_landmarks, detect_face
from app.services.analysis.quality import (
    assess_quality,
    compute_texture_variance,
    extract_region_pixels,
    rgb_to_lab_mean,
)
from app.services.analysis.regions import REGION_RATIOS
from app.services.analysis.scoring import (
    RegionMetrics,
    compute_overall_score,
    compute_vitamin_scores,
    generate_recommendations,
)


def decode_image(image_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Invalid image data")
    return image


def decode_base64_image(data: str) -> np.ndarray:
    if "," in data:
        data = data.split(",", 1)[1]
    return decode_image(base64.b64decode(data))


def compute_region_metrics(
    image: np.ndarray,
    face: tuple[int, int, int, int],
    region_name: str,
) -> RegionMetrics | None:
    pixels = extract_region_pixels(image, face, region_name)
    if pixels.size == 0:
        return None
    region = pixels.reshape(-1, 1, 3)
    l_mean, a_mean, b_mean = rgb_to_lab_mean(region)
    texture = compute_texture_variance(region)
    darkness = max(0, min(100, (128 - l_mean) * 1.2))
    pallor = max(0, min(100, (140 - l_mean) * 1.0 + max(0, 10 - abs(a_mean - 128)) * 0.5))
    return RegionMetrics(
        name=region_name,
        l_mean=l_mean,
        a_mean=a_mean,
        b_mean=b_mean,
        texture=min(100, texture * 2),
        darkness=darkness,
        pallor=pallor,
    )


def landmarks_for_display(face: tuple[int, int, int, int]) -> list[dict]:
    coords = bbox_to_landmarks(face, count=50)
    return [{"index": i, "x": x, "y": y, "z": 0.0} for i, (x, y) in enumerate(coords)]


def analyze_image(image_bytes: bytes) -> dict[str, Any]:
    image = decode_image(image_bytes)
    face = detect_face(image)
    face_detected = face is not None
    quality = assess_quality(image, face_detected, face)

    if not face_detected or face is None:
        return {
            "overall_score": 0,
            "deficiencies": [],
            "face_quality": {
                "lighting": quality["lighting"],
                "blur": quality["blur"],
                "face_detected": False,
                "angle": quality["angle"],
            },
            "recommendations": ["No face detected. Please ensure your face is clearly visible and well-lit."],
            "disclaimer": MEDICAL_DISCLAIMER,
            "landmarks": [],
            "regions": {},
        }

    metrics: dict[str, RegionMetrics] = {}
    region_summary: dict[str, Any] = {}
    for region_name in REGION_RATIOS:
        m = compute_region_metrics(image, face, region_name)
        if m:
            metrics[region_name] = m
            region_summary[region_name] = {
                "l_mean": round(m.l_mean, 2),
                "pallor": round(m.pallor, 2),
                "darkness": round(m.darkness, 2),
                "texture": round(m.texture, 2),
            }

    deficiencies = compute_vitamin_scores(metrics)
    overall = compute_overall_score(deficiencies)
    recommendations = generate_recommendations(deficiencies)

    return {
        "overall_score": overall,
        "deficiencies": deficiencies,
        "face_quality": {
            "lighting": quality["lighting"],
            "blur": quality["blur"],
            "face_detected": True,
            "angle": quality["angle"],
        },
        "recommendations": recommendations,
        "disclaimer": MEDICAL_DISCLAIMER,
        "landmarks": landmarks_for_display(face),
        "regions": region_summary,
    }


def analyze_video_frames(frames: list[bytes]) -> dict[str, Any]:
    if not frames:
        raise ValueError("No frames provided")
    results = [analyze_image(frame) for frame in frames]
    valid = [r for r in results if r["face_quality"]["face_detected"]]
    if not valid:
        return results[0]

    vitamin_keys = ["Vitamin D", "Vitamin B12", "Iron", "Vitamin C", "Vitamin A"]
    merged_deficiencies = []
    for vk in vitamin_keys:
        scores = [next((d["score"] for d in r["deficiencies"] if d["vitamin"] == vk), 0) for r in valid]
        confidences = [next((d["confidence"] for d in r["deficiencies"] if d["vitamin"] == vk), 0) for r in valid]
        indicators = next((d["indicators"] for d in valid[-1]["deficiencies"] if d["vitamin"] == vk), [])
        score = int(np.median(scores))
        from app.services.analysis.scoring import risk_level

        merged_deficiencies.append({
            "vitamin": vk,
            "score": score,
            "risk_level": risk_level(score),
            "confidence": round(float(np.median(confidences)), 2),
            "indicators": indicators,
        })

    overall = compute_overall_score(merged_deficiencies)
    return {
        "overall_score": overall,
        "deficiencies": merged_deficiencies,
        "face_quality": valid[-1]["face_quality"],
        "recommendations": generate_recommendations(merged_deficiencies),
        "disclaimer": MEDICAL_DISCLAIMER,
        "landmarks": valid[-1]["landmarks"],
        "regions": valid[-1]["regions"],
        "frames_analyzed": len(valid),
    }
