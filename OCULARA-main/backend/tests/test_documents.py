import os
import json
from tests.conftest import auth_as

def test_generer_ordonnance_pdf(client, test_data):
    auth_as(test_data["doctor"])
    
    # Create a consultation first
    c_res = client.post("/consultations", json={
        "patient_id": test_data["patient"].id,
        "medecin_id": test_data["doctor"].id,
        "cabinet_id": test_data["cabinet"].id,
        "observations": "Test",
        "diagnostic": "Test",
        "traitement": "Test"
    })
    c_id = c_res.json()["id"]
    
    # Generate ordonnance
    meds = [
        {"nom": "Larmes artificielles", "posologie": "1 gtte x4/jour", "duree": "1 mois"},
        {"nom": "Mydriaticum 0.5%", "posologie": "1 gtte 30min avant examen", "duree": "Unique"}
    ]
    o_res = client.post("/documents/ordonnance", json={
        "consultation_id": c_id,
        "contenu": json.dumps(meds)
    })
    
    assert o_res.status_code == 201
    data = o_res.json()
    assert data["pdf_path"] is not None
    assert os.path.exists(data["pdf_path"])
    
    # Test download endpoint
    download_res = client.get(f"/documents/ordonnance/{data['id']}/download")
    assert download_res.status_code == 200
    assert download_res.headers["content-type"] == "application/pdf"

def test_generer_rapport_pdf(client, test_data):
    auth_as(test_data["doctor"])
    
    # Create a consultation first
    c_res = client.post("/consultations", json={
        "patient_id": test_data["patient"].id,
        "medecin_id": test_data["doctor"].id,
        "cabinet_id": test_data["cabinet"].id,
        "observations": "Test",
        "diagnostic": "Test",
        "traitement": "Test"
    })
    c_id = c_res.json()["id"]
    
    # Generate rapport
    r_res = client.post("/documents/rapport", json={
        "consultation_id": c_id,
        "type_rapport": "compte rendu",
        "contenu": "Examen du fond de l'oeil normal. Pas d'anomalie de la rétine périphérique."
    })
    
    assert r_res.status_code == 201
    data = r_res.json()
    assert data["pdf_path"] is not None
    assert os.path.exists(data["pdf_path"])
    
    # Test download endpoint
    download_res = client.get(f"/documents/rapport/{data['id']}/download")
    assert download_res.status_code == 200
    assert download_res.headers["content-type"] == "application/pdf"

def test_generer_facture_pdf(client, test_data):
    # Secretary auth required for invoicing
    auth_as(test_data["secretary"])
    
    # Create facture
    f_res = client.post("/factures", json={
        "patient_id": test_data["patient"].id,
        "cabinet_id": test_data["cabinet"].id,
        "lignes": [
            {"description": "Consultation simple", "montant": 50.0},
            {"description": "Examen OCT", "montant": 80.0}
        ]
    })
    
    assert f_res.status_code == 201
    data = f_res.json()
    assert data["pdf_path"] is not None
    assert os.path.exists(data["pdf_path"])
    
    # Verify staff can access/download it
    auth_as(test_data["secretary"])
    download_res = client.get(f"/factures/{data['id']}/download")
    assert download_res.status_code == 200
    assert download_res.headers["content-type"] == "application/pdf"
