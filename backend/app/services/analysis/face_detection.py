import cv2
import numpy as np

_cascade: cv2.CascadeClassifier | None = None


def get_face_cascade() -> cv2.CascadeClassifier:
    global _cascade
    if _cascade is None:
        path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        _cascade = cv2.CascadeClassifier(path)
        if _cascade.empty():
            raise RuntimeError("Failed to load OpenCV face cascade")
    return _cascade


def detect_face(image: np.ndarray) -> tuple[int, int, int, int] | None:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    faces = get_face_cascade().detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(80, 80),
    )
    if len(faces) == 0:
        return None
    # Largest face
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
    return int(x), int(y), int(w), int(h)


def bbox_to_landmarks(face: tuple[int, int, int, int], count: int = 468) -> list[tuple[int, int]]:
    """Generate approximate landmark grid inside face bbox for overlay display."""
    x, y, w, h = face
    landmarks: list[tuple[int, int]] = []
    cols = 22
    rows = max(1, count // cols)
    for i in range(count):
        row = i // cols
        col = i % cols
        px = x + int((col / max(cols - 1, 1)) * w)
        py = y + int((row / max(rows - 1, 1)) * h)
        landmarks.append((px, py))
    return landmarks
