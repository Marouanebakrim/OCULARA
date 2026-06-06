import React, { useState, useEffect } from "react";
import { Plus, Trash2, FileText, CheckCircle2, DollarSign } from "lucide-react";
import PaiementModal from "./PaiementModal";
import HistoriqueFacturesPage from "./HistoriqueFacturesPage";

const BASE_URL = "http://localhost:8000";
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export default function FacturationPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [lignes, setLignes] = useState([]);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");

  const [generating, setGenerating] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");

  // Payment states
  const [payTargetFacture, setPayTargetFacture] = useState(null);
  const [refreshHistoryTrigger, setRefreshHistoryTrigger] = useState(0);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const res = await fetch(`${BASE_URL}/patients/my-patients`, {
        headers: getHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setPatients(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Erreur lors du chargement des patients", err);
    }
  };

  const handlePatientSelect = (patientId) => {
    setSelectedPatientId(patientId);
    const p = patients.find((pat) => pat.id === patientId);
    setSelectedPatient(p || null);
    setLignes([]);
    setSuccessMsg("");
    setError("");
  };

  const handleAddLine = () => {
    if (!desc.trim() || !amount || parseFloat(amount) <= 0) {
      setError("Veuillez saisir une description et un montant valide supérieur à 0.");
      return;
    }
    setLignes((prev) => [
      ...prev,
      {
        description: desc.trim(),
        montant: parseFloat(amount),
      },
    ]);
    setDesc("");
    setAmount("");
    setError("");
  };

  const handleRemoveLine = (index) => {
    setLignes((prev) => prev.filter((_, i) => i !== index));
  };

  const totalAmount = lignes.reduce((sum, item) => sum + item.montant, 0);

  const handleCreateFacture = async () => {
    if (!selectedPatientId) {
      setError("Veuillez sélectionner un patient.");
      return;
    }
    if (lignes.length === 0) {
      setError("Veuillez ajouter au moins une ligne de facturation.");
      return;
    }

    setGenerating(true);
    setError("");
    setSuccessMsg("");

    try {
      const storedUser = localStorage.getItem("user");
      const cabinetId = storedUser ? JSON.parse(storedUser)?.cabinet_id : null;
      if (!cabinetId) {
        throw new Error("Impossible d'identifier votre cabinet médical.");
      }

      const res = await fetch(`${BASE_URL}/factures`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          patient_id: selectedPatientId,
          cabinet_id: cabinetId,
          lignes: lignes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Erreur lors de la génération de la facture.");
      }

      setSuccessMsg(`Facture générée avec succès !`);
      setLignes([]);
      setRefreshHistoryTrigger((prev) => prev + 1);
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setGenerating(false);
    }
  };

  const filteredPatients = patients.filter((p) => {
    const term = searchQuery.toLowerCase().trim();
    if (!term) return true;
    return (
      p.nom.toLowerCase().includes(term) ||
      p.prenom.toLowerCase().includes(term) ||
      (p.telephone && p.telephone.includes(term))
    );
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Selection Patient & Billing Lines form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4 shadow-sm">
            <h3 className="text-lg font-bold text-gray-800">1. Sélectionner le patient</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 pl-1 mb-1.5">Rechercher patient</label>
                <input
                  type="text"
                  placeholder="Nom, prénom, téléphone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 pl-1 mb-1.5">Choisir dans la liste *</label>
                <select
                  value={selectedPatientId}
                  onChange={(e) => handlePatientSelect(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">Sélectionnez un patient</option>
                  {filteredPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.prenom} {p.nom} {p.telephone ? `(${p.telephone})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {selectedPatient && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-lg font-bold text-gray-800">2. Créer une nouvelle facture</h3>
                <span className="text-xs bg-blue-50 text-blue-700 font-bold px-3 py-1 rounded-full">
                  Patient : {selectedPatient.prenom} {selectedPatient.nom}
                </span>
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 p-3 rounded-xl">{error}</p>
              )}

              {successMsg && (
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl border border-emerald-100 font-bold flex items-center gap-2">
                  <CheckCircle2 size={16} /> {successMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-bold text-gray-500 pl-1">Description de la prestation</label>
                  <input
                    type="text"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="e.g. Consultation + Réfraction"
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-500 pl-1">Montant (€)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 50.00"
                      step="5"
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                      type="button"
                      onClick={handleAddLine}
                      className="bg-[#2f4f4f] hover:bg-[#243f3f] text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>
              </div>

              {lignes.length > 0 && (
                <div className="space-y-4">
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-4 py-2 text-xs font-bold text-gray-500 uppercase">Description</th>
                          <th className="text-right px-4 py-2 text-xs font-bold text-gray-500 uppercase">Montant</th>
                          <th className="text-right px-4 py-2 text-xs font-bold text-gray-500 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {lignes.map((ligne, idx) => (
                          <tr key={idx} className="hover:bg-gray-50/50">
                            <td className="px-4 py-2.5 text-gray-700 font-medium">{ligne.description}</td>
                            <td className="px-4 py-2.5 text-right text-gray-800 font-semibold">{ligne.montant.toFixed(2)} €</td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                onClick={() => handleRemoveLine(idx)}
                                className="p-1 hover:bg-red-50 text-red-500 rounded transition"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-gray-50/80 font-bold">
                          <td className="px-4 py-3 text-gray-800 text-sm">TOTAL À PAYER (TTC)</td>
                          <td className="px-4 py-3 text-right text-base text-blue-700">{totalAmount.toFixed(2)} €</td>
                          <td></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateFacture}
                    disabled={generating}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl shadow-[0_8px_20px_-8px_rgba(37,99,235,0.4)] transition"
                  >
                    <FileText size={16} /> {generating ? "Génération de la facture..." : "Générer la facture & le PDF"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: Patient Invoices History */}
        <div className="space-y-6">
          {selectedPatientId ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Historique factures</h3>
              <HistoriqueFacturesPage
                patientId={selectedPatientId}
                refreshTrigger={refreshHistoryTrigger}
                onPayInvoice={(facture) => setPayTargetFacture(facture)}
              />
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm text-center py-12 text-gray-400 text-sm italic">
              Sélectionnez un patient pour voir son historique de facturation.
            </div>
          )}
        </div>
      </div>

      {payTargetFacture && (
        <PaiementModal
          facture={payTargetFacture}
          onClose={() => setPayTargetFacture(null)}
          onPaymentSuccess={() => {
            setPayTargetFacture(null);
            setRefreshHistoryTrigger((prev) => prev + 1);
          }}
        />
      )}
    </div>
  );
}
