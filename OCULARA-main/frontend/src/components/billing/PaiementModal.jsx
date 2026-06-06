import React, { useState } from "react";
import { CreditCard, Banknote, FileCheck, CheckCircle2, Download, Printer } from "lucide-react";
import Modal from "../Modal";

const BASE_URL = "http://localhost:8000";
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export default function PaiementModal({ facture, onClose, onPaymentSuccess }) {
  const [modePaiement, setModePaiement] = useState("carte");
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [error, setError] = useState("");

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError("");

    try {
      const res = await fetch(`${BASE_URL}/factures/${facture.id}/paiement`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({ mode_paiement: modePaiement }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Erreur lors de l'encaissement.");
      }

      setPdfUrl(`${BASE_URL}${data.pdf_url}`);
      setSuccess(true);
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setProcessing(false);
    }
  };

  const handlePrint = () => {
    if (pdfUrl) {
      const w = window.open(pdfUrl, "_blank");
      if (w) w.focus();
    }
  };

  const modeLabels = {
    especes: "Espèces",
    carte: "Carte Bancaire",
    cheque: "Chèque",
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Enregistrer un Paiement">
      {!success ? (
        <form onSubmit={handleConfirmPayment} className="space-y-6">
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 space-y-1.5">
            <div className="flex justify-between text-sm text-gray-500 font-medium">
              <span>Réf Facture :</span>
              <span className="font-bold text-gray-700">{facture.id.slice(0, 8)}...</span>
            </div>
            <div className="flex justify-between text-base font-bold text-gray-800">
              <span>Montant à encaisser :</span>
              <span className="text-blue-600">{facture.montant_total.toFixed(2)} €</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-gray-600">Mode de règlement</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: "carte", label: "Carte", icon: CreditCard },
                { value: "especes", label: "Espèces", icon: Banknote },
                { value: "cheque", label: "Chèque", icon: FileCheck },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setModePaiement(value)}
                  className={`flex flex-col items-center justify-center gap-2 p-3 border rounded-xl font-bold transition ${
                    modePaiement === value
                      ? "border-blue-600 bg-blue-50/50 text-blue-700 ring-2 ring-blue-500/20"
                      : "border-gray-200 text-gray-500 hover:bg-gray-50"
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition"
            >
              {processing ? "Encaissement..." : "Confirmer le règlement"}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6 text-center py-4">
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-2">
              <CheckCircle2 size={30} />
            </div>
            <h3 className="text-lg font-bold text-gray-800">Règlement enregistré !</h3>
            <p className="text-xs text-gray-500 max-w-[280px]">
              La facture a été marquée comme payée par <strong>{modeLabels[modePaiement]}</strong>.
            </p>
          </div>

          <div className="flex justify-center gap-3">
            <a
              href={pdfUrl}
              download
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition"
            >
              <Download size={15} /> Télécharger reçu
            </a>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-medium rounded-xl text-sm transition"
            >
              <Printer size={15} /> Imprimer reçu
            </button>
          </div>

          <div className="pt-4 border-t border-gray-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onPaymentSuccess();
                onClose();
              }}
              className="px-5 py-2 bg-gray-800 text-white rounded-xl text-sm font-semibold hover:bg-gray-900 transition"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
