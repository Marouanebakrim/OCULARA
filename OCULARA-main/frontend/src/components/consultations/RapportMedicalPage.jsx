import React, { useState } from "react";
import { FileText, Download, Printer, ArrowLeft } from "lucide-react";

const BASE_URL = "http://localhost:8000";
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export default function RapportMedicalPage({ consultationId, patient, doctor, onBack }) {
  const [typeRapport, setTypeRapport] = useState("compte rendu");
  const [contenu, setContenu] = useState("");
  
  const [pdfUrl, setPdfUrl] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleGeneratePDF = async (e) => {
    e.preventDefault();
    if (!contenu.trim()) {
      setError("Le contenu du rapport ne peut pas être vide.");
      return;
    }

    setGenerating(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/documents/rapport`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          consultation_id: consultationId,
          type_rapport: typeRapport,
          contenu: contenu.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Erreur lors de la génération du rapport.");
      }

      setPdfUrl(`${BASE_URL}${data.pdf_url}`);
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    if (pdfUrl) {
      const w = window.open(pdfUrl, "_blank");
      if (w) w.focus();
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-md border border-white/80 rounded-3xl p-6 md:p-8 shadow-[0_15px_30px_rgba(0,0,0,0.03)]">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-xl transition text-gray-500 hover:text-gray-800"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-gray-800">Rédiger un Rapport Médical</h2>
          <p className="text-xs text-gray-500">Création de rapport ou certificat pour {patient.prenom} {patient.nom}</p>
        </div>
      </div>

      <form onSubmit={handleGeneratePDF} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Saisie Rapport */}
        <div className="lg:col-span-2 space-y-5">
          <div className="space-y-1">
            <label className="block text-sm font-bold text-gray-600 pl-1">Type de rapport</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm cursor-pointer hover:bg-white transition">
                <input
                  type="radio"
                  name="typeRapport"
                  value="compte rendu"
                  checked={typeRapport === "compte rendu"}
                  onChange={() => setTypeRapport("compte rendu")}
                  className="text-blue-600 focus:ring-blue-500"
                />
                Compte Rendu Clinique
              </label>
              <label className="flex items-center gap-2 bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm cursor-pointer hover:bg-white transition">
                <input
                  type="radio"
                  name="typeRapport"
                  value="certificat"
                  checked={typeRapport === "certificat"}
                  onChange={() => setTypeRapport("certificat")}
                  className="text-blue-600 focus:ring-blue-500"
                />
                Certificat Médical
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-bold text-gray-600 pl-1">Contenu / Observations détaillées</label>
            <textarea
              value={contenu}
              onChange={(e) => setContenu(e.target.value)}
              rows={8}
              placeholder="Rédigez le compte rendu médical ou le certificat..."
              className="w-full bg-white/50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Action / Rendu */}
        <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-6 flex flex-col justify-between h-fit lg:min-h-[300px]">
          <div>
            <h3 className="font-bold text-gray-700 text-sm mb-2">Résumé du document</h3>
            <p className="text-xs text-gray-500">
              <strong>Patient :</strong> {patient.prenom} {patient.nom}<br/>
              <strong>Docteur :</strong> Dr {doctor.prenom} {doctor.nom}<br/>
              <strong>Type :</strong> {typeRapport === "certificat" ? "Certificat Médical" : "Compte Rendu"}
            </p>
          </div>

          <div className="pt-6 border-t border-gray-200/50 mt-6 space-y-4">
            {error && (
              <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{error}</p>
            )}

            {!pdfUrl ? (
              <button
                type="submit"
                disabled={generating || !contenu.trim()}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-[#403c37] hover:bg-[#2d2925] text-white font-semibold rounded-xl disabled:opacity-50 transition"
              >
                <FileText size={16} />
                {generating ? "Génération..." : "Générer le Rapport PDF"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl border border-emerald-100 font-medium text-center">
                  Le rapport a été généré avec succès !
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <a
                    href={pdfUrl}
                    download
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition"
                  >
                    <Download size={15} /> Télécharger
                  </a>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-medium rounded-xl text-sm transition"
                  >
                    <Printer size={15} /> Imprimer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
