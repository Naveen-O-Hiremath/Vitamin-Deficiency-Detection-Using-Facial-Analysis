"""Facial regions as proportions within a detected face bounding box (x, y, w, h)."""

# (x_offset, y_offset, width, height) as fractions of face bbox
REGION_RATIOS: dict[str, tuple[float, float, float, float]] = {
    "under_eye_left": (0.08, 0.38, 0.28, 0.10),
    "under_eye_right": (0.64, 0.38, 0.28, 0.10),
    "cheek_left": (0.05, 0.52, 0.30, 0.22),
    "cheek_right": (0.65, 0.52, 0.30, 0.22),
    "lips": (0.30, 0.72, 0.40, 0.14),
    "forehead": (0.15, 0.08, 0.70, 0.22),
    "sclera_left": (0.18, 0.30, 0.18, 0.10),
    "sclera_right": (0.64, 0.30, 0.18, 0.10),
}
