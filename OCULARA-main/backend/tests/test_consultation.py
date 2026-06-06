import pytest
from tests.conftest import auth_as

def test_creer_consultation(client, test_data):
    # Authenticate as doctor
    auth_as(test_data["doctor"])
    
    payload = {
        "patient_id": test_data["patient"].id,
        "medecin_id": test_data["doctor"].id,
        "cabinet_id": test_data["cabinet"].id,
        "observations": "Fatigue oculaire et maux de tête.",
        "diagnostic": "Astigmatisme léger",
        "traitement": "Repos oculaire et lunettes de repos."
    }
    
    res = client.post("/consultations", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["observations"] == payload["observations"]
    assert data["diagnostic"] == payload["diagnostic"]
    assert data["traitement"] == payload["traitement"]
    assert "id" in data

def test_modifier_consultation(client, test_data):
    auth_as(test_data["doctor"])
    
    # Create first
    payload = {
        "patient_id": test_data["patient"].id,
        "medecin_id": test_data["doctor"].id,
        "cabinet_id": test_data["cabinet"].id,
        "observations": "Myopie suspectée.",
        "diagnostic": "À confirmer",
        "traitement": "Faire un OCT."
    }
    res = client.post("/consultations", json=payload)
    assert res.status_code == 201
    consultation_id = res.json()["id"]
    
    # Modify it
    update_payload = {
        "observations": "Myopie confirmée.",
        "diagnostic": "Myopie -1.50 ODG",
        "traitement": "Verres correcteurs"
    }
    res_put = client.put(f"/consultations/{consultation_id}", json=update_payload)
    assert res_put.status_code == 200
    data_put = res_put.json()
    assert data_put["observations"] == "Myopie confirmée."
    assert data_put["diagnostic"] == "Myopie -1.50 ODG"
    assert data_put["traitement"] == "Verres correcteurs"

def test_historique_patient(client, test_data):
    auth_as(test_data["doctor"])
    
    # Create 2 consultations
    for i in range(2):
        payload = {
            "patient_id": test_data["patient"].id,
            "medecin_id": test_data["doctor"].id,
            "cabinet_id": test_data["cabinet"].id,
            "observations": f"Visite numéro {i}",
            "diagnostic": f"Diag {i}",
            "traitement": f"Traitement {i}"
        }
        res = client.post("/consultations", json=payload)
        assert res.status_code == 201
        
    # Retrieve patient consultations history
    res_get = client.get(f"/patients/{test_data['patient'].id}/consultations")
    assert res_get.status_code == 200
    consults = res_get.json()
    assert len(consults) == 2
    # Ordered newest first
    assert consults[0]["observations"] == "Visite numéro 1"
    assert consults[1]["observations"] == "Visite numéro 0"
