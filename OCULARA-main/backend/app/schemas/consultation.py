from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class ConsultationCreate(BaseModel):
    patient_id: str
    medecin_id: str
    cabinet_id: str
    observations: Optional[str] = None
    diagnostic: Optional[str] = None
    traitement: Optional[str] = None

class ConsultationUpdate(BaseModel):
    observations: Optional[str] = None
    diagnostic: Optional[str] = None
    traitement: Optional[str] = None

class ConsultationResponse(BaseModel):
    id: str
    patient_id: str
    medecin_id: str
    cabinet_id: str
    date_consultation: datetime
    observations: Optional[str] = None
    diagnostic: Optional[str] = None
    traitement: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
