import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Mock the database engine to use in-memory SQLite before app.main imports it and runs create_all
import app.database
engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)
app.database.engine = engine
app.database.SessionLocal = TestingSessionLocal

from app.database import Base, get_db
from app.main import app
from app.dependencies import get_current_user
from app.models import User, CabinetMedical, Patient

# No longer need a separate global variable; store on app.state

def override_get_current_user(token: str = None):
    user = getattr(app.state, "current_test_user", None)
    if not user:
        raise Exception("No user authenticated in test override")
    return user

@pytest.fixture(scope="function")
def db():
    # Create all tables in SQLite
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        # Clean up database structure
        Base.metadata.drop_all(bind=engine)

@pytest.fixture(scope="function")
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass
        
    # Override db and current user dependencies
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    
    with TestClient(app) as test_client:
        yield test_client
        
    # Clear overrides
    app.dependency_overrides.clear()

@pytest.fixture(scope="function")
def test_data(db):
    # Create Cabinet
    cabinet = CabinetMedical(
        id="cab-123",
        nom="Cabinet de Test",
        adresse="456 Rue du Test",
        telephone="0102030405"
    )
    db.add(cabinet)
    
    # Create Doctor
    doctor = User(
        id="doc-123",
        nom="Martin",
        prenom="Pierre",
        email="doctor@test.com",
        password_hash="mock_hash",
        role="ophtalmologue",
        specialite="Ophtalmologue",
        cabinet_id="cab-123"
    )
    db.add(doctor)

    # Create Secretary
    secretary = User(
        id="sec-123",
        nom="Dupond",
        prenom="Marie",
        email="secretaire@test.com",
        password_hash="mock_hash",
        role="secretaire",
        cabinet_id="cab-123"
    )
    db.add(secretary)

    # Create Patient
    patient = Patient(
        id="pat-123",
        nom="Doe",
        prenom="John",
        telephone="0607080910",
        adresse="789 Avenue de Test",
        email="john.doe@test.com",
        sexe="M",
        cabinet_id="cab-123"
    )
    db.add(patient)
    db.commit()

    return {
        "cabinet": cabinet,
        "doctor": doctor,
        "secretary": secretary,
        "patient": patient
    }

# Helper to sign in as a user in tests
def auth_as(user):
    setattr(app.state, "current_test_user", user)
