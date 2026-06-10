import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import Patient, Report, User
from app.schemas import PatientCreate, PatientOut, ReportOut
from app.services.report_service import generate_pdf_report

router = APIRouter(tags=["reports"])


@router.get("/reports", response_model=list[ReportOut])
async def list_reports(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Report).where(Report.user_id == user.id).order_by(Report.created_at.desc()).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/reports/{report_id}", response_model=ReportOut)
async def get_report(
    report_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Report).where(Report.id == report_id, Report.user_id == user.id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.get("/reports/{report_id}/pdf")
async def download_report_pdf(
    report_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Report).where(Report.id == report_id, Report.user_id == user.id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    pdf_bytes = generate_pdf_report(str(report.id), report.results, report.created_at)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="vdd-report-{report_id}.pdf"'},
    )


@router.post("/patients", response_model=PatientOut, status_code=201)
async def create_patient(
    payload: PatientCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    patient = Patient(user_id=user.id, name=payload.name, age=payload.age, notes=payload.notes)
    db.add(patient)
    await db.flush()
    await db.refresh(patient)
    return patient


@router.get("/patients", response_model=list[PatientOut])
async def list_patients(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Patient).where(Patient.user_id == user.id).order_by(Patient.created_at.desc()))
    return result.scalars().all()
