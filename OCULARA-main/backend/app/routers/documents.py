import os
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Consultation, Ordonnance, RapportMedical, User, Patient
from app.schemas.document import OrdonnanceCreate, OrdonnanceResponse, RapportCreate, RapportResponse
from app.services.pdf_service import generer_ordonnance, generer_rapport_medical

router = APIRouter(prefix="/documents", tags=["Documents"])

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

@router.post("/ordonnance", response_model=OrdonnanceResponse, status_code=status.HTTP_201_CREATED)
def create_prescription(
    data: OrdonnanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_ophtalmologue)
):
    consultation = db.query(Consultation).filter(Consultation.id == data.consultation_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation introuvable")

    patient = db.query(Patient).filter(Patient.id == consultation.patient_id).first()
    medecin = db.query(User).filter(User.id == consultation.medecin_id).first()
    
    if not patient or not medecin:
        raise HTTPException(status_code=404, detail="Patient ou Médecin associé introuvable")

    ordonnance = Ordonnance(
        consultation_id=data.consultation_id,
        patient_id=consultation.patient_id,
        medecin_id=consultation.medecin_id,
        contenu=data.contenu
    )
    db.add(ordonnance)
    db.commit()
    db.refresh(ordonnance)

    # Generate PDF
    pdf_path = generer_ordonnance(ordonnance, patient, medecin)
    ordonnance.pdf_path = pdf_path
    db.commit()
    db.refresh(ordonnance)

    # Construct response with pdf_url
    res = OrdonnanceResponse.from_orm(ordonnance)
    res.pdf_url = f"/static/pdf/ordonnances/{ordonnance.id}.pdf"
    return res

@router.post("/rapport", response_model=RapportResponse, status_code=status.HTTP_201_CREATED)
def create_report(
    data: RapportCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_ophtalmologue)
):
    consultation = db.query(Consultation).filter(Consultation.id == data.consultation_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation introuvable")

    patient = db.query(Patient).filter(Patient.id == consultation.patient_id).first()
    medecin = db.query(User).filter(User.id == consultation.medecin_id).first()
    
    if not patient or not medecin:
        raise HTTPException(status_code=404, detail="Patient ou Médecin associé introuvable")

    rapport = RapportMedical(
        consultation_id=data.consultation_id,
        patient_id=consultation.patient_id,
        type_rapport=data.type_rapport,
        contenu=data.contenu
    )
    db.add(rapport)
    db.commit()
    db.refresh(rapport)

    # Generate PDF
    pdf_path = generer_rapport_medical(rapport, patient, medecin)
    rapport.pdf_path = pdf_path
    db.commit()
    db.refresh(rapport)

    # Construct response with pdf_url
    res = RapportResponse.from_orm(rapport)
    res.pdf_url = f"/static/pdf/rapports/{rapport.id}.pdf"
    return res

@router.get("/ordonnance/{id}/download")
def download_prescription(
    id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    ordonnance = db.query(Ordonnance).filter(Ordonnance.id == id).first()
    if not ordonnance:
        raise HTTPException(status_code=404, detail="Ordonnance introuvable")
        
    if not ordonnance.pdf_path or not os.path.exists(ordonnance.pdf_path):
        raise HTTPException(status_code=404, detail="Fichier PDF introuvable sur le serveur")
        
    return FileResponse(
        ordonnance.pdf_path,
        media_type="application/pdf",
        filename=f"Ordonnance_{ordonnance.id[:8]}.pdf"
    )

@router.get("/rapport/{id}/download")
def download_report(
    id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    rapport = db.query(RapportMedical).filter(RapportMedical.id == id).first()
    if not rapport:
        raise HTTPException(status_code=404, detail="Rapport introuvable")
        
    if not rapport.pdf_path or not os.path.exists(rapport.pdf_path):
        raise HTTPException(status_code=404, detail="Fichier PDF introuvable sur le serveur")
        
    return FileResponse(
        rapport.pdf_path,
        media_type="application/pdf",
        filename=f"Rapport_{rapport.id[:8]}.pdf"
    )
