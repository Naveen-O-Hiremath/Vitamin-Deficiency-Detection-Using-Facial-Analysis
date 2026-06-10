import cv2
import numpy as np

from app.services.analysis.regions import REGION_RATIOS


def compute_blur_score(image: np.ndarray) -> float:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    return float(laplacian_var)


def blur_level(score: float) -> str:
    if score > 500:
        return "low"
    if score > 100:
        return "medium"
    return "high"


def compute_lighting(image: np.ndarray) -> str:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
    mean_brightness = float(np.mean(gray))
    if mean_brightness < 60:
        return "poor"
    if mean_brightness < 100:
        return "fair"
    if mean_brightness > 220:
        return "overexposed"
    return "good"


def compute_texture_variance(region: np.ndarray) -> float:
    if region.size == 0:
        return 0.0
    gray = cv2.cvtColor(region, cv2.COLOR_BGR2GRAY) if len(region.shape) == 3 else region
    return float(np.std(gray))


def rgb_to_lab_mean(region: np.ndarray) -> tuple[float, float, float]:
    if region.size == 0:
        return 50.0, 0.0, 0.0
    lab = cv2.cvtColor(region, cv2.COLOR_BGR2LAB)
    return float(np.mean(lab[:, :, 0])), float(np.mean(lab[:, :, 1])), float(np.mean(lab[:, :, 2]))


def extract_region_pixels(image: np.ndarray, face: tuple[int, int, int, int], region_name: str) -> np.ndarray:
    if region_name not in REGION_RATIOS:
        return np.array([])
    fx, fy, fw, fh = face
    rx, ry, rw, rh = REGION_RATIOS[region_name]
    x1 = max(0, int(fx + rx * fw))
    y1 = max(0, int(fy + ry * fh))
    x2 = min(image.shape[1], int(x1 + rw * fw))
    y2 = min(image.shape[0], int(y1 + rh * fh))
    if x2 <= x1 or y2 <= y1:
        return np.array([])
    region = image[y1:y2, x1:x2]
    return region.reshape(-1, 3)


def estimate_face_angle(face: tuple[int, int, int, int], image_shape: tuple[int, ...]) -> str:
    x, y, w, h = face
    img_w = image_shape[1]
    face_center_x = x + w / 2
    img_center_x = img_w / 2
    offset_ratio = abs(face_center_x - img_center_x) / max(w, 1)
    if offset_ratio > 0.35:
        return "tilted"
    aspect = w / max(h, 1)
    if aspect < 0.65 or aspect > 1.1:
        return "tilted"
    return "frontal"


def assess_quality(
    image: np.ndarray,
    face_detected: bool,
    face: tuple[int, int, int, int] | None,
) -> dict:
    blur_score = compute_blur_score(image)
    lighting = compute_lighting(image)
    angle = estimate_face_angle(face, image.shape) if face else "unknown"
    return {
        "lighting": lighting,
        "blur": blur_level(blur_score),
        "blur_score": blur_score,
        "face_detected": face_detected,
        "angle": angle,
        "acceptable": face_detected and blur_score > 80 and lighting in ("good", "fair") and angle == "frontal",
    }
