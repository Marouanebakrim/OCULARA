import React, { useState } from "react";
import { Plus, Trash2, FileText, Download, Printer, ArrowLeft } from "lucide-react";

const BASE_URL = "http://localhost:8000";
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export default function OrdonnancePage({ consultationId, patient, doctor, onBack }) {
  const [medicaments, setMedicaments] = useState([]);
  const [name, setName] = useState("");
  const [posologie, setPosologie] = useState("");
  const [duree, setDuree] = useState("");
  
  const [pdfUrl, setPdfUrl] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleAddMedicament = () => {
    if (!name.trim()) return;
    setMedicaments((prev) => [
      ...prev,
      {
        nom: name.trim(),
        posologie: posologie.trim(),
        duree: duree.trim(),
      },
    ]);
    setName("");
    setPosologie("");
    setDuree("");
  };

  const handleRemoveMedicament = (index) => {
    setMedicaments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGeneratePDF = async () => {
    if (medicaments.length === 0) {
      setError("Veuillez ajouter au moins un médicament.");
      return;
    }

    setGenerating(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/documents/ordonnance`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          consultation_id: consultationId,
          contenu: JSON.stringify(medicaments),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Erreur lors de la génération de l'ordonnance.");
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
          <h2 className="text-xl font-bold text-gray-800">Rédiger l'ordonnance</h2>
          <p className="text-xs text-gray-500">Ordonnance médicale pour {patient.prenom} {patient.nom}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Saisie Médicament */}
        <div className="space-y-6">
          <h3 className="font-bold text-gray-700 text-sm">Ajouter un médicament</h3>
          
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-500 pl-1">Nom du médicament *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maxidrol collyre"
                className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-500 pl-1">Posologie</label>
                <input
                  type="text"
                  value={posologie}
                  onChange={(e) => setPosologie(e.target.value)}
                  placeholder="e.g. 1 goutte 3x/jour"
                  className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              
              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-500 pl-1">Durée</label>
                <input
                  type="text"
                  value={duree}
                  onChange={(e) => setDuree(e.target.value)}
                  placeholder="e.g. 7 jours"
                  className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddMedicament}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition"
            >
              <Plus size={16} /> Ajouter à la liste
            </button>
          </div>
        </div>

        {/* Liste des prescrits & Action */}
        <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-700 text-sm mb-4">Médicaments prescrits</h3>
            
            {medicaments.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-8 text-center">Aucun médicament ajouté à l'ordonnance.</p>
            ) : (
              <div className="space-y-3 max-h-[200px] overflow-y-auto pr-1">
                {medicaments.map((med, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-white border border-gray-100 rounded-xl p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-gray-800">{med.nom}</p>
                      {(med.posologie || med.duree) && (
                        <p className="text-gray-500 mt-0.5">
                          {med.posologie && `Posologie : ${med.posologie}`}
                          {med.posologie && med.duree && " | "}
                          {med.duree && `Durée : ${med.duree}`}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleRemoveMedicament(idx)}
                      className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-gray-200/50 mt-6 space-y-4">
            {error && (
              <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{error}</p>
            )}

            {!pdfUrl ? (
              <button
                type="button"
                onClick={handleGeneratePDF}
                disabled={generating || medicaments.length === 0}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-[#403c37] hover:bg-[#2d2925] text-white font-semibold rounded-xl disabled:opacity-50 transition"
              >
                <FileText size={16} />
                {generating ? "Génération..." : "Générer l'Ordonnance PDF"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl border border-emerald-100 font-medium text-center">
                  L'ordonnance a été générée avec succès !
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
      </div>
    </div>
  );
}
