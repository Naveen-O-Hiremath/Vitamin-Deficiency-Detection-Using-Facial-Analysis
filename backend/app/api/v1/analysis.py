import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user, get_optional_user
from app.models import Report, User
from app.schemas import AnalysisResult, ReportOut
from app.services.analysis.pipeline import analyze_image, analyze_video_frames
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/analysis", tags=["analysis"])


async def _save_report(
    db: AsyncSession,
    user: User,
    results: dict,
    input_type: str,
    session_id: uuid.UUID | None = None,
    patient_id: uuid.UUID | None = None,
) -> Report:
    report = Report(
        user_id=user.id,
        session_id=session_id,
        patient_id=patient_id,
        input_type=input_type,
        overall_score=results.get("overall_score", 0),
        results=results,
        face_quality=results.get("face_quality"),
    )
    db.add(report)
    await db.flush()
    await db.refresh(report)
    return report


@router.post("/photo", response_model=AnalysisResult)
async def analyze_photo(
    file: UploadFile = File(...),
    session_id: str | None = Form(None),
    patient_id: str | None = Form(None),
    user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")
    try:
        results = analyze_image(content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e}")

    sid = uuid.UUID(session_id) if session_id else None
    pid = uuid.UUID(patient_id) if patient_id else None
    report = await _save_report(db, user, results, "photo", sid, pid)

    if sid:
        await ws_manager.broadcast(str(sid), {
            "type": "analysis_complete",
            "data": {"report_id": str(report.id), "results": results},
        })

    return AnalysisResult(**results)


@router.post("/video", response_model=AnalysisResult)
async def analyze_video(
    files: list[UploadFile] = File(...),
    session_id: str | None = Form(None),
    patient_id: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    frames = []
    for f in files[:30]:
        frames.append(await f.read())
    if not frames:
        raise HTTPException(status_code=400, detail="No frames provided")
    try:
        results = analyze_video_frames(frames)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    sid = uuid.UUID(session_id) if session_id else None
    pid = uuid.UUID(patient_id) if patient_id else None
    report = await _save_report(db, user, results, "video", sid, pid)

    if sid:
        await ws_manager.broadcast(str(sid), {
            "type": "analysis_complete",
            "data": {"report_id": str(report.id), "results": results},
        })

    return AnalysisResult(**results)


@router.post("/frame", response_model=AnalysisResult)
async def analyze_live_frame(
    file: UploadFile = File(...),
    session_id: str = Form(...),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    try:
        results = analyze_image(content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e}")

    await ws_manager.broadcast(session_id, {
        "type": "live_frame_result",
        "data": results,
    })
    return AnalysisResult(**results)
