import React, { useState, useEffect } from "react";
import { Download, CreditCard, RefreshCw } from "lucide-react";

const BASE_URL = "http://localhost:8000";
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export default function HistoriqueFacturesPage({ patientId, refreshTrigger, onPayInvoice }) {
  const [factures, setFactures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchFactures = async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/patients/${patientId}/factures`, {
        headers: getHeaders(),
      });
      if (!res.ok) {
        throw new Error("Impossible de récupérer l'historique des factures");
      }
      const data = await res.json();
      setFactures(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFactures();
  }, [patientId, refreshTrigger]);

  const modeLabels = {
    especes: "Espèces",
    carte: "Carte",
    cheque: "Chèque",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-500 uppercase">Factures du patient</span>
        <button
          onClick={fetchFactures}
          className="p-1 text-gray-400 hover:text-gray-600 rounded transition"
          title="Rafraîchir"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{error}</p>
      )}

      {loading ? (
        <p className="text-xs text-gray-400 text-center py-6">Chargement de l'historique...</p>
      ) : factures.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-6 italic">Aucune facture enregistrée pour ce patient.</p>
      ) : (
        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
          {factures.map((f) => (
            <div
              key={f.id}
              className="bg-white border border-gray-100 rounded-xl p-4 text-xs space-y-3 shadow-[0_2px_10px_rgba(0,0,0,0.01)]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-800">Facture N° {f.id.slice(0, 8)}</p>
                  <p className="text-[10px] text-gray-400">
                    {f.date_emission ? new Date(f.date_emission).toLocaleDateString("fr-FR") : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-gray-800">{f.montant_total.toFixed(2)} €</p>
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                      f.statut_paiement === "paye"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        : "bg-red-50 text-red-700 border border-red-100"
                    }`}
                  >
                    {f.statut_paiement === "paye" ? "PAYÉE" : "EN ATTENTE"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-50 pt-2.5">
                <span className="text-[10px] text-gray-500">
                  {f.statut_paiement === "paye"
                    ? `Réglé par : ${modeLabels[f.mode_paiement] || f.mode_paiement}`
                    : "—"}
                </span>

                <div className="flex gap-2">
                  {f.pdf_url && (
                    <a
                      href={`${BASE_URL}${f.pdf_url}`}
                      download
                      className="flex items-center gap-1 bg-gray-50 hover:bg-gray-100 text-gray-600 px-2 py-1 rounded border border-gray-200 transition font-bold"
                      title="Télécharger PDF"
                    >
                      <Download size={12} /> PDF
                    </a>
                  )}

                  {f.statut_paiement === "en_attente" && (
                    <button
                      onClick={() => onPayInvoice(f)}
                      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded transition font-bold"
                    >
                      <CreditCard size={12} /> Payer
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
