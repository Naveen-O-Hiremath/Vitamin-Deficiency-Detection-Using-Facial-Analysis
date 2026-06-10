from dataclasses import dataclass


@dataclass
class RegionMetrics:
    name: str
    l_mean: float
    a_mean: float
    b_mean: float
    texture: float
    darkness: float
    pallor: float


def risk_level(score: int) -> str:
    if score < 40:
        return "low"
    if score < 65:
        return "moderate"
    return "elevated"


def compute_vitamin_scores(metrics: dict[str, RegionMetrics]) -> list[dict]:
    under_eye_l = metrics.get("under_eye_left")
    under_eye_r = metrics.get("under_eye_right")
    cheek_l = metrics.get("cheek_left")
    cheek_r = metrics.get("cheek_right")
    lips = metrics.get("lips")
    forehead = metrics.get("forehead")

    avg_darkness = 0.0
    if under_eye_l and under_eye_r:
        avg_darkness = (under_eye_l.darkness + under_eye_r.darkness) / 2

    avg_pallor = 0.0
    pallor_count = 0
    for m in [cheek_l, cheek_r, lips]:
        if m:
            avg_pallor += m.pallor
            pallor_count += 1
    avg_pallor = avg_pallor / pallor_count if pallor_count else 0

    avg_texture = 0.0
    texture_count = 0
    for m in [cheek_l, cheek_r, forehead]:
        if m:
            avg_texture += m.texture
            texture_count += 1
    avg_texture = avg_texture / texture_count if texture_count else 0

    lip_pallor = lips.pallor if lips else avg_pallor
    cheek_pallor = ((cheek_l.pallor if cheek_l else 0) + (cheek_r.pallor if cheek_r else 0)) / 2

    vit_d_score = min(100, int(avg_darkness * 0.6 + avg_pallor * 0.4))
    vit_b12_score = min(100, int(lip_pallor * 0.5 + cheek_pallor * 0.5))
    iron_score = min(100, int(avg_pallor * 0.7 + lip_pallor * 0.3))
    vit_c_score = min(100, int(avg_texture * 0.6 + (lips.texture if lips else avg_texture) * 0.4))
    vit_a_score = min(100, int((forehead.texture if forehead else avg_texture) * 0.8 + avg_texture * 0.2))

    deficiencies = [
        {
            "vitamin": "Vitamin D",
            "score": vit_d_score,
            "risk_level": risk_level(vit_d_score),
            "confidence": round(0.75 + min(avg_darkness, 20) / 100, 2),
            "indicators": _vit_d_indicators(avg_darkness, avg_pallor),
        },
        {
            "vitamin": "Vitamin B12",
            "score": vit_b12_score,
            "risk_level": risk_level(vit_b12_score),
            "confidence": round(0.70 + min(lip_pallor, 25) / 100, 2),
            "indicators": _vit_b12_indicators(lip_pallor, cheek_pallor),
        },
        {
            "vitamin": "Iron",
            "score": iron_score,
            "risk_level": risk_level(iron_score),
            "confidence": round(0.72 + min(avg_pallor, 25) / 100, 2),
            "indicators": _iron_indicators(avg_pallor, lip_pallor),
        },
        {
            "vitamin": "Vitamin C",
            "score": vit_c_score,
            "risk_level": risk_level(vit_c_score),
            "confidence": round(0.68 + min(avg_texture, 25) / 100, 2),
            "indicators": _vit_c_indicators(avg_texture, lips),
        },
        {
            "vitamin": "Vitamin A",
            "score": vit_a_score,
            "risk_level": risk_level(vit_a_score),
            "confidence": round(0.65 + min(forehead.texture if forehead else avg_texture, 25) / 100, 2),
            "indicators": _vit_a_indicators(forehead),
        },
    ]
    return deficiencies


def _vit_d_indicators(darkness: float, pallor: float) -> list[str]:
    indicators = []
    if darkness > 45:
        indicators.append("Under-eye darkness detected")
    if pallor > 40:
        indicators.append("Facial pallor observed")
    if not indicators:
        indicators.append("No significant Vitamin D indicators")
    return indicators


def _vit_b12_indicators(lip_pallor: float, cheek_pallor: float) -> list[str]:
    indicators = []
    if lip_pallor > 40:
        indicators.append("Lip pallor detected")
    if cheek_pallor > 35:
        indicators.append("Cheek pallor observed")
    if not indicators:
        indicators.append("No significant B12 indicators")
    return indicators


def _vit_iron_indicators(pallor: float, lip_pallor: float) -> list[str]:
    indicators = []
    if pallor > 38:
        indicators.append("General facial pallor")
    if lip_pallor > 42:
        indicators.append("Pale lip coloration")
    if not indicators:
        indicators.append("No significant iron deficiency indicators")
    return indicators


def _iron_indicators(pallor: float, lip_pallor: float) -> list[str]:
    return _vit_iron_indicators(pallor, lip_pallor)


def _vit_c_indicators(texture: float, lips) -> list[str]:
    indicators = []
    if texture > 35:
        indicators.append("Skin texture irregularity detected")
    if lips and lips.texture > 40:
        indicators.append("Lip dryness proxy detected")
    if not indicators:
        indicators.append("No significant Vitamin C indicators")
    return indicators


def _vit_a_indicators(forehead) -> list[str]:
    indicators = []
    if forehead and forehead.texture > 38:
        indicators.append("Forehead skin dryness proxy")
    if not indicators:
        indicators.append("No significant Vitamin A indicators")
    return indicators


def generate_recommendations(deficiencies: list[dict]) -> list[str]:
    recs = []
    elevated = [d for d in deficiencies if d["risk_level"] == "elevated"]
    moderate = [d for d in deficiencies if d["risk_level"] == "moderate"]

    vitamin_foods = {
        "Vitamin D": "Consider foods rich in Vitamin D: fatty fish, fortified dairy, egg yolks, and safe sun exposure.",
        "Vitamin B12": "Consider B12 sources: meat, fish, dairy, eggs, or fortified cereals. Vegans may need supplementation.",
        "Iron": "Consider iron-rich foods: lean red meat, spinach, lentils, and fortified grains. Pair with Vitamin C for absorption.",
        "Vitamin C": "Increase Vitamin C intake: citrus fruits, bell peppers, strawberries, broccoli.",
        "Vitamin A": "Consider Vitamin A sources: carrots, sweet potatoes, leafy greens, liver.",
    }

    for d in elevated + moderate:
        rec = vitamin_foods.get(d["vitamin"])
        if rec and rec not in recs:
            recs.append(rec)

    if not recs:
        recs.append("Facial indicators appear within normal ranges. Maintain a balanced diet with varied fruits and vegetables.")

    recs.append("Schedule a blood test with your healthcare provider for definitive vitamin level assessment.")
    return recs


def compute_overall_score(deficiencies: list[dict]) -> int:
    if not deficiencies:
        return 0
    return int(sum(d["score"] for d in deficiencies) / len(deficiencies))
