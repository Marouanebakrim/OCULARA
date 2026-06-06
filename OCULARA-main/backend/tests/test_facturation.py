import pytest
from tests.conftest import auth_as

def test_creer_facture(client, test_data):
    auth_as(test_data["secretary"])
    
    payload = {
        "patient_id": test_data["patient"].id,
        "cabinet_id": test_data["cabinet"].id,
        "lignes": [
            {"description": "Consultation", "montant": 60.0},
            {"description": "Réfraction", "montant": 25.0}
        ]
    }
    
    res = client.post("/factures", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["montant_total"] == 85.0
    assert data["statut_paiement"] == "en_attente"
    assert len(data["lignes"]) == 2

def test_enregistrer_paiement(client, test_data):
    auth_as(test_data["secretary"])
    
    # Create first
    payload = {
        "patient_id": test_data["patient"].id,
        "cabinet_id": test_data["cabinet"].id,
        "lignes": [
            {"description": "Consultation", "montant": 60.0}
        ]
    }
    res_create = client.post("/factures", json=payload)
    facture_id = res_create.json()["id"]
    
    # Record payment
    res_pay = client.put(f"/factures/{facture_id}/paiement", json={"mode_paiement": "especes"})
    assert res_pay.status_code == 200
    data_pay = res_pay.json()
    assert data_pay["statut_paiement"] == "paye"
    assert data_pay["mode_paiement"] == "especes"
    assert data_pay["date_paiement"] is not None

def test_historique_factures(client, test_data):
    # Secretary creates multiple invoices
    auth_as(test_data["secretary"])
    
    for val in [40.0, 50.0]:
        client.post("/factures", json={
            "patient_id": test_data["patient"].id,
            "cabinet_id": test_data["cabinet"].id,
            "lignes": [{"description": "Soin", "montant": val}]
        })
        
    # Retrieve invoices list
    auth_as(test_data["doctor"])  # doctor can view too
    res_history = client.get(f"/patients/{test_data['patient'].id}/factures")
    assert res_history.status_code == 200
    factures = res_history.json()
    assert len(factures) == 2
    assert factures[0]["montant_total"] == 50.0
    assert factures[1]["montant_total"] == 40.0


# ━━ INTEGRATION TEST ━━
def test_integration_workflow(client, test_data):
    # 1. Doctor creates consultation
    auth_as(test_data["doctor"])
    res_c = client.post("/consultations", json={
        "patient_id": test_data["patient"].id,
        "medecin_id": test_data["doctor"].id,
        "cabinet_id": test_data["cabinet"].id,
        "observations": "Diagnostic intégration.",
        "diagnostic": "Myopie",
        "traitement": "Collyre"
    })
    assert res_c.status_code == 201
    c_id = res_c.json()["id"]

    # 2. Doctor generates prescription
    res_o = client.post("/documents/ordonnance", json={
        "consultation_id": c_id,
        "contenu": "Collyre 1gtte/jour"
    })
    assert res_o.status_code == 201
    
    # 3. Secretary creates invoice
    auth_as(test_data["secretary"])
    res_f = client.post("/factures", json={
        "patient_id": test_data["patient"].id,
        "cabinet_id": test_data["cabinet"].id,
        "lignes": [
            {"description": "Consultation", "montant": 60.0},
            {"description": "Collyre prescrit", "montant": 15.0}
        ]
    })
    assert res_f.status_code == 201
    f_data = res_f.json()
    assert f_data["montant_total"] == 75.0
    facture_id = f_data["id"]

    # 4. Secretary registers payment
    res_p = client.put(f"/factures/{facture_id}/paiement", json={
        "mode_paiement": "carte"
    })
    assert res_p.status_code == 200
    assert res_p.json()["statut_paiement"] == "paye"
    
    # 5. Secretary downloads payment receipt PDF
    res_d = client.get(f"/factures/{facture_id}/download")
    assert res_d.status_code == 200
    assert res_d.headers["content-type"] == "application/pdf"
