from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Consultation, User, Patient
from app.schemas.consultation import ConsultationCreate, ConsultationUpdate, ConsultationResponse

router = APIRouter(prefix="/consultations", tags=["Consultations"])

def require_ophtalmologue(current_user=Depends(get_current_user)):
    if current_user.role not in {"ophtalmologue", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé aux ophtalmologues"
        )
    return current_user

def require_staff(current_user=Depends(get_current_user)):
    if current_user.role not in {"secretaire", "ophtalmologue", "orthoptiste", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé"
        )
    return current_user

@router.post("/", response_model=ConsultationResponse, status_code=status.HTTP_201_CREATED)
def create_consultation(
    data: ConsultationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_ophtalmologue)
):
    # Ensure patient exists
    patient = db.query(Patient).filter(Patient.id == data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")
        
    # Ensure doctor exists and is doctor
    medecin = db.query(User).filter(User.id == data.medecin_id, User.role == "ophtalmologue").first()
    if not medecin:
        raise HTTPException(status_code=404, detail="Médecin ophtalmologue introuvable")

    consultation = Consultation(
        patient_id=data.patient_id,
        medecin_id=data.medecin_id,
        cabinet_id=data.cabinet_id,
        observations=data.observations,
        diagnostic=data.diagnostic,
        traitement=data.traitement
    )
    db.add(consultation)
    db.commit()
    db.refresh(consultation)
    return consultation

@router.get("/{id}", response_model=ConsultationResponse)
def get_consultation(
    id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    consultation = db.query(Consultation).filter(Consultation.id == id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation introuvable")
    return consultation

@router.get("/patient/{patient_id}", response_model=List[ConsultationResponse])
def get_patient_consultations(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    consultations = (
        db.query(Consultation)
        .filter(Consultation.patient_id == patient_id)
        .order_by(Consultation.date_consultation.desc())
        .all()
    )
    return consultations

# Re-route standard format GET /patients/{patient_id}/consultations (as requested in prompt)
# We can register it in this router, but since it has a different prefix, we'll prefix it correctly
@router.put("/{id}", response_model=ConsultationResponse)
def update_consultation(
    id: str,
    data: ConsultationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_ophtalmologue)
):
    consultation = db.query(Consultation).filter(Consultation.id == id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation introuvable")
        
    if data.observations is not None:
        consultation.observations = data.observations
    if data.diagnostic is not None:
        consultation.diagnostic = data.diagnostic
    if data.traitement is not None:
        consultation.traitement = data.traitement
        
    db.commit()
    db.refresh(consultation)
    return consultation


# Secondary router to serve GET /patients/{patient_id}/consultations
router_patient = APIRouter(prefix="/patients", tags=["Consultations"])

@router_patient.get("/{patient_id}/consultations", response_model=List[ConsultationResponse])
def get_patient_consultations_nested(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    consultations = (
        db.query(Consultation)
        .filter(Consultation.patient_id == patient_id)
        .order_by(Consultation.date_consultation.desc())
        .all()
    )
    return consultations

