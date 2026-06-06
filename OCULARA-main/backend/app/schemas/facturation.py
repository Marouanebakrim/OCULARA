from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

class LigneFactureCreate(BaseModel):
    description: str
    montant: float

class LigneFactureResponse(BaseModel):
    id: str
    facture_id: str
    description: str
    montant: float

    class Config:
        from_attributes = True

class FactureCreate(BaseModel):
    patient_id: str
    consultation_id: Optional[str] = None
    cabinet_id: str
    lignes: List[LigneFactureCreate]

class FacturePaiement(BaseModel):
    mode_paiement: str  # "especes", "carte", "cheque"

class FactureResponse(BaseModel):
    id: str
    patient_id: str
    consultation_id: Optional[str] = None
    cabinet_id: str
    montant_total: float
    statut_paiement: str  # "en_attente", "paye"
    mode_paiement: Optional[str] = None
    date_emission: datetime
    date_paiement: Optional[datetime] = None
    pdf_path: Optional[str] = None
    pdf_url: Optional[str] = None
    lignes: List[LigneFactureResponse] = []

    class Config:
        from_attributes = True
