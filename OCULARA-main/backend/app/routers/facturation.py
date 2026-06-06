import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Facture, LigneFacture, Patient, CabinetMedical
from app.schemas.facturation import FactureCreate, FacturePaiement, FactureResponse
from app.services.pdf_service import generer_facture

router = APIRouter(prefix="/factures", tags=["Facturation"])

def require_secretaire(current_user=Depends(get_current_user)):
    if current_user.role not in {"secretaire", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé au secrétariat"
        )
    return current_user

def require_staff(current_user=Depends(get_current_user)):
    if current_user.role not in {"secretaire", "ophtalmologue", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé"
        )
    return current_user

@router.post("/", response_model=FactureResponse, status_code=status.HTTP_201_CREATED)
def create_invoice(
    data: FactureCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_secretaire)
):
    patient = db.query(Patient).filter(Patient.id == data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")

    cabinet = db.query(CabinetMedical).filter(CabinetMedical.id == data.cabinet_id).first()
    if not cabinet:
        raise HTTPException(status_code=404, detail="Cabinet médical introuvable")

    # Calculate total amount
    total_amount = sum(ligne.montant for ligne in data.lignes)

    facture = Facture(
        patient_id=data.patient_id,
        consultation_id=data.consultation_id,
        cabinet_id=data.cabinet_id,
        montant_total=total_amount,
        statut_paiement="en_attente"
    )
    db.add(facture)
    db.commit()
    db.refresh(facture)

    # Create invoice lines
    lignes_db = []
    for ligne in data.lignes:
        line_item = LigneFacture(
            facture_id=facture.id,
            description=ligne.description,
            montant=ligne.montant
        )
        db.add(line_item)
        lignes_db.append(line_item)
        
    db.commit()
    db.refresh(facture)

    # Generate PDF
    pdf_path = generer_facture(facture, patient, cabinet)
    facture.pdf_path = pdf_path
    db.commit()
    db.refresh(facture)

    # Prepare response
    res = FactureResponse.from_orm(facture)
    res.pdf_url = f"/static/pdf/factures/{facture.id}.pdf"
    return res

@router.get("/{id}", response_model=FactureResponse)
def get_invoice(
    id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    facture = db.query(Facture).filter(Facture.id == id).first()
    if not facture:
        raise HTTPException(status_code=404, detail="Facture introuvable")
    
    res = FactureResponse.from_orm(facture)
    res.pdf_url = f"/static/pdf/factures/{facture.id}.pdf" if facture.pdf_path else None
    return res

# Helper route for patient's invoices (nested: GET /patients/{patient_id}/factures)
@router.get("/patient/{patient_id}", response_model=List[FactureResponse])
def get_patient_invoices(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    factures = (
        db.query(Facture)
        .filter(Facture.patient_id == patient_id)
        .order_by(Facture.date_emission.desc())
        .all()
    )
    res_list = []
    for f in factures:
        res = FactureResponse.from_orm(f)
        res.pdf_url = f"/static/pdf/factures/{f.id}.pdf" if f.pdf_path else None
        res_list.append(res)
    return res_list

@router.put("/{id}/paiement", response_model=FactureResponse)
def record_payment(
    id: str,
    data: FacturePaiement,
    db: Session = Depends(get_db),
    current_user=Depends(require_secretaire)
):
    facture = db.query(Facture).filter(Facture.id == id).first()
    if not facture:
        raise HTTPException(status_code=404, detail="Facture introuvable")

    patient = db.query(Patient).filter(Patient.id == facture.patient_id).first()
    cabinet = db.query(CabinetMedical).filter(CabinetMedical.id == facture.cabinet_id).first()

    facture.statut_paiement = "paye"
    facture.mode_paiement = data.mode_paiement
    facture.date_paiement = datetime.utcnow()
    db.commit()
    db.refresh(facture)

    # Regenerate PDF with PAYE status and date
    pdf_path = generer_facture(facture, patient, cabinet)
    facture.pdf_path = pdf_path
    db.commit()
    db.refresh(facture)

    res = FactureResponse.from_orm(facture)
    res.pdf_url = f"/static/pdf/factures/{facture.id}.pdf"
    return res

@router.get("/{id}/download")
def download_invoice(
    id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    facture = db.query(Facture).filter(Facture.id == id).first()
    if not facture:
        raise HTTPException(status_code=404, detail="Facture introuvable")

    if not facture.pdf_path or not os.path.exists(facture.pdf_path):
        raise HTTPException(status_code=404, detail="Fichier PDF introuvable sur le serveur")

    return FileResponse(
        facture.pdf_path,
        media_type="application/pdf",
        filename=f"Facture_{facture.id[:8]}.pdf"
    )


# Secondary router to serve GET /patients/{patient_id}/factures
router_patient = APIRouter(prefix="/patients", tags=["Facturation"])

@router_patient.get("/{patient_id}/factures", response_model=List[FactureResponse])
def get_patient_invoices_nested(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff)
):
    factures = (
        db.query(Facture)
        .filter(Facture.patient_id == patient_id)
        .order_by(Facture.date_emission.desc())
        .all()
    )
    res_list = []
    for f in factures:
        res = FactureResponse.from_orm(f)
        res.pdf_url = f"/static/pdf/factures/{f.id}.pdf" if f.pdf_path else None
        res_list.append(res)
    return res_list

