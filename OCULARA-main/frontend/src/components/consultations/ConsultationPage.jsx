import React, { useEffect, useState } from "react";
import { Eye, FileText, CheckCircle2, User, Activity, FilePlus } from "lucide-react";
import OrdonnancePage from "./OrdonnancePage";
import RapportMedicalPage from "./RapportMedicalPage";

const BASE_URL = "http://localhost:8000";
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export default function ConsultationPage({ patient, doctor, onClose }) {
  const [observations, setObservations] = useState("");
  const [diagnostic, setDiagnostic] = useState("");
  const [traitement, setTraitement] = useState("");
  const [exams, setExams] = useState([]);
  const [examsLoading, setExamsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [consultationId, setConsultationId] = useState(null);
  const [activeSubView, setActiveSubView] = useState(null); // "ordonnance" | "rapport" | null
  const [error, setError] = useState("");

  useEffect(() => {
    if (patient?.id) {
      fetchPatientExams();
    }
  }, [patient]);

  const fetchPatientExams = async () => {
    setExamsLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/examens/patient/${patient.id}`, {
        headers: getHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setExams(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Erreur lors de la récupération des examens", err);
    } finally {
      setExamsLoading(false);
    }
  };

  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    if (!observations.trim() || !diagnostic.trim() || !traitement.trim()) {
      setError("Veuillez remplir les observations, le diagnostic et le traitement.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/consultations`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          patient_id: patient.id,
          medecin_id: doctor.id,
          cabinet_id: doctor.cabinet_id,
          observations: observations.trim(),
          diagnostic: diagnostic.trim(),
          traitement: traitement.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Erreur lors de l'enregistrement de la consultation.");
      }

      setConsultationId(data.id);
      setSaveSuccess(true);
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setSaving(false);
    }
  };

  if (activeSubView === "ordonnance" && consultationId) {
    return (
      <OrdonnancePage
        consultationId={consultationId}
        patient={patient}
        doctor={doctor}
        onBack={() => setActiveSubView(null)}
      />
    );
  }

  if (activeSubView === "rapport" && consultationId) {
    return (
      <RapportMedicalPage
        consultationId={consultationId}
        patient={patient}
        doctor={doctor}
        onBack={() => setActiveSubView(null)}
      />
    );
  }

  return (
    <div className="bg-white/70 backdrop-blur-md border border-white/80 rounded-3xl p-6 md:p-8 shadow-[0_15px_30px_rgba(0,0,0,0.03)] transition-all">
      <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <User size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Consultation : {patient.prenom} {patient.nom}
            </h2>
            <p className="text-xs text-gray-500 font-medium">Médecin consultant : Dr {doctor.prenom} {doctor.nom}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-sm font-semibold text-gray-500 hover:text-gray-800 px-4 py-2 hover:bg-gray-100/50 rounded-xl transition"
        >
          Fermer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Consultation Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveConsultation} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-700 rounded-xl text-sm border border-red-100">
                {error}
              </div>
            )}

            {saveSuccess && (
              <div className="p-4 bg-emerald-50 text-emerald-700 rounded-2xl text-sm border border-emerald-100 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Consultation enregistrée avec succès !</p>
                  <p className="text-xs text-emerald-600 mt-1">Vous pouvez maintenant générer les documents associés pour ce patient.</p>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-sm font-bold text-gray-600 pl-1">Observations cliniques</label>
              <textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                disabled={saveSuccess}
                rows={3}
                placeholder="Symptômes, antécédents, observations visuelles..."
                className="w-full bg-white/50 border border-gray-200 rounded-2xl px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition disabled:opacity-60"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-bold text-gray-600 pl-1">Diagnostic</label>
              <textarea
                value={diagnostic}
                onChange={(e) => setDiagnostic(e.target.value)}
                disabled={saveSuccess}
                rows={2}
                placeholder="e.g. Presbytie débutante, Astigmatisme..."
                className="w-full bg-white/50 border border-gray-200 rounded-2xl px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition disabled:opacity-60"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-bold text-gray-600 pl-1">Traitement proposé</label>
              <textarea
                value={traitement}
                onChange={(e) => setTraitement(e.target.value)}
                disabled={saveSuccess}
                rows={2}
                placeholder="Verres correcteurs, collyres, examens complémentaires..."
                className="w-full bg-white/50 border border-gray-200 rounded-2xl px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition disabled:opacity-60"
              />
            </div>

            {!saveSuccess ? (
              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl shadow-[0_8px_20px_-8px_rgba(37,99,235,0.4)] transition-all duration-200"
              >
                {saving ? "Enregistrement en cours..." : "Enregistrer la consultation"}
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSubView("ordonnance")}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#403c37] hover:bg-[#2d2925] text-white font-semibold rounded-2xl shadow-md transition-all duration-200"
                >
                  <FilePlus className="w-4 h-4" /> Rédiger Ordonnance
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubView("rapport")}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold rounded-2xl shadow-sm transition-all duration-200"
                >
                  <FileText className="w-4 h-4" /> Rédiger Rapport
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Right column: Sprint 4 Exam results */}
        <div className="space-y-6">
          <div className="bg-gray-50/70 border border-gray-100 rounded-2xl p-5">
            <h3 className="flex items-center gap-2 font-bold text-gray-700 text-sm mb-4">
              <Activity className="text-blue-500 w-4 h-4" />
              Résultats des examens (Sprint 4)
            </h3>

            {examsLoading ? (
              <p className="text-xs text-gray-400 italic py-4 text-center">Chargement des examens...</p>
            ) : exams.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-4 text-center">Aucun examen disponible pour ce patient.</p>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {exams.map((exam) => (
                  <div
                    key={exam.id}
                    className="bg-white border border-gray-100 rounded-xl p-3.5 text-xs hover:shadow-sm transition"
                  >
                    <div className="flex items-center justify-between font-bold text-gray-800 mb-1">
                      <span>{exam.type_examen}</span>
                      <span className="text-[10px] text-gray-400">
                        {exam.date_examen ? new Date(exam.date_examen).toLocaleDateString("fr-FR") : ""}
                      </span>
                    </div>
                    {exam.resultats && (
                      <p className="text-gray-600 line-clamp-2 mt-1">
                        <strong>Résultats :</strong> {exam.resultats}
                      </p>
                    )}
                    {exam.description && (
                      <p className="text-gray-500 line-clamp-1 mt-0.5">
                        <strong>Desc :</strong> {exam.description}
                      </p>
                    )}
                    {exam.appareil_nom && (
                      <div className="text-[10px] text-blue-600 bg-blue-50/50 rounded px-2 py-0.5 mt-2 inline-block">
                        Appareil : {exam.appareil_nom}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
