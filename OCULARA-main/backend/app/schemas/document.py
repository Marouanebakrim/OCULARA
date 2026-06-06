from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class OrdonnanceCreate(BaseModel):
    consultation_id: str
    contenu: str  # text representation of drugs, e.g. JSON string or plain text

class OrdonnanceResponse(BaseModel):
    id: str
    consultation_id: str
    patient_id: str
    medecin_id: str
    contenu: str
    date_emission: datetime
    pdf_path: Optional[str] = None
    pdf_url: Optional[str] = None

    class Config:
        from_attributes = True

class RapportCreate(BaseModel):
    consultation_id: str
    type_rapport: str  # "compte rendu" or "certificat"
    contenu: str

class RapportResponse(BaseModel):
    id: str
    consultation_id: str
    patient_id: str
    type_rapport: str
    contenu: str
    date_emission: datetime
    pdf_path: Optional[str] = None
    pdf_url: Optional[str] = None

    class Config:
        from_attributes = True
