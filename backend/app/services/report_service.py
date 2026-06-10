from io import BytesIO
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.schemas import MEDICAL_DISCLAIMER


def generate_pdf_report(report_id: str, results: dict, created_at: datetime | None = None) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.75 * inch, bottomMargin=0.75 * inch)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("Title", parent=styles["Heading1"], fontSize=22, spaceAfter=12, textColor=colors.HexColor("#1e40af"))
    subtitle_style = ParagraphStyle("Subtitle", parent=styles["Normal"], fontSize=10, textColor=colors.grey)
    heading_style = ParagraphStyle("Heading", parent=styles["Heading2"], fontSize=14, spaceBefore=16, spaceAfter=8)
    body_style = styles["Normal"]
    disclaimer_style = ParagraphStyle("Disclaimer", parent=styles["Normal"], fontSize=9, textColor=colors.grey, spaceBefore=20)

    story = []
    story.append(Paragraph("VDD Analysis Report", title_style))
    ts = created_at.strftime("%Y-%m-%d %H:%M UTC") if created_at else "N/A"
    story.append(Paragraph(f"Report ID: {report_id} | Generated: {ts}", subtitle_style))
    story.append(Spacer(1, 0.25 * inch))

    overall = results.get("overall_score", 0)
    story.append(Paragraph(f"Overall Risk Index: {overall}/100", heading_style))

    fq = results.get("face_quality", {})
    story.append(Paragraph(
        f"Face Quality — Lighting: {fq.get('lighting', 'N/A')}, Blur: {fq.get('blur', 'N/A')}, "
        f"Detected: {'Yes' if fq.get('face_detected') else 'No'}",
        body_style,
    ))
    story.append(Spacer(1, 0.15 * inch))

    story.append(Paragraph("Vitamin Deficiency Screening Results", heading_style))
    deficiencies = results.get("deficiencies", [])
    if deficiencies:
        table_data = [["Vitamin", "Risk Level", "Score", "Confidence"]]
        for d in deficiencies:
            table_data.append([
                d.get("vitamin", ""),
                d.get("risk_level", "").capitalize(),
                str(d.get("score", 0)),
                f"{d.get('confidence', 0):.0%}",
            ])
        table = Table(table_data, colWidths=[1.5 * inch, 1.2 * inch, 0.8 * inch, 1 * inch])
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
            ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.lightgrey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f1f5f9")]),
        ]))
        story.append(table)
    else:
        story.append(Paragraph("No deficiency data available.", body_style))

    story.append(Spacer(1, 0.2 * inch))
    story.append(Paragraph("Indicators", heading_style))
    for d in deficiencies:
        indicators = d.get("indicators", [])
        if indicators:
            story.append(Paragraph(f"<b>{d.get('vitamin')}:</b> {', '.join(indicators)}", body_style))

    recs = results.get("recommendations", [])
    if recs:
        story.append(Paragraph("Recommendations", heading_style))
        for r in recs:
            story.append(Paragraph(f"• {r}", body_style))

    story.append(Paragraph(MEDICAL_DISCLAIMER, disclaimer_style))
    doc.build(story)
    buffer.seek(0)
    return buffer.read()
