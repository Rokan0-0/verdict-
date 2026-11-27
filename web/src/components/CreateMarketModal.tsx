import { useState } from "react";
import { MIN_INITIAL_LIQUIDITY, UGNOT_PER_GNOT } from "../types/verdict";

interface CreateMarketModalProps {
  busy: boolean;
  onClose: () => void;
  onCreate: (input: {
    question: string;
    description: string;
    category: string;
    closeTimeUnix: number;
    feeBps: number;
    disputeWindowSec: number;
    depositUgnot: number;
  }) => Promise<void>;
}

const CATEGORIES = ["Ecosystem", "Crypto", "Governance", "Policy", "Sports", "Misc"];

export function CreateMarketModal({
  busy,
  onClose,
  onCreate,
}: CreateMarketModalProps) {
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Ecosystem");
  const [daysUntilClose, setDaysUntilClose] = useState("7");
  const [feeBps, setFeeBps] = useState("100");
  const [disputeWindowSec, setDisputeWindowSec] = useState("3600");
  const [seedGnot, setSeedGnot] = useState("1");

  const depositUgnot = Math.floor((Number(seedGnot) || 0) * UGNOT_PER_GNOT);
  const feeVal = Math.floor(Number(feeBps) || 0);
  const dwVal = Math.floor(Number(disputeWindowSec) || 0);
  const daysVal = Number(daysUntilClose) || 0;

  const valid =
    question.trim().length > 0 &&
    question.trim().length <= 200 &&
    description.trim().length <= 1000 &&
    daysVal >= 0.01 &&
    daysVal <= 365 &&
    feeVal >= 0 &&
    feeVal <= 1000 &&
    (dwVal === 0 || (dwVal >= 60 && dwVal <= 7 * 86400)) &&
    depositUgnot >= MIN_INITIAL_LIQUIDITY;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <h2>Create Binary Market</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || busy) return;
            const closeTimeUnix = Math.floor(Date.now() / 1000 + daysVal * 86400);
            void onCreate({
              question,
              description,
              category,
              closeTimeUnix,
              feeBps: feeVal,
              disputeWindowSec: dwVal,
              depositUgnot,
            });
          }}
        >
          <label className="field-label">
            <span>Question (1–200 chars)</span>
          </label>
          <input
            type="text"
            maxLength={200}
            className="text-input"
            placeholder="Will Gno.land ship v1.9 before 2027?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />

          <label className="field-label">
            <span>Resolution criteria</span>
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            className="text-input"
            placeholder="Describe exact resolution source and edge cases."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid-2">
            <div>
              <label className="field-label">
                <span>Category</span>
              </label>
              <select
                className="text-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">
                <span>Initial liquidity (min 0.1 GNOT)</span>
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                className="text-input mono"
                value={seedGnot}
                onChange={(e) => setSeedGnot(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-3">
            <div>
              <label className="field-label">
                <span>Duration (days)</span>
              </label>
              <input
                type="number"
                min="0.01"
                max="365"
                step="0.5"
                className="text-input mono"
                value={daysUntilClose}
                onChange={(e) => setDaysUntilClose(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">
                <span>LP fee (bps, 0–1000)</span>
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                className="text-input mono"
                value={feeBps}
                onChange={(e) => setFeeBps(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">
                <span>Dispute window (sec)</span>
              </label>
              <input
                type="number"
                min="60"
                max="604800"
                className="text-input mono"
                value={disputeWindowSec}
                onChange={(e) => setDisputeWindowSec(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-btn yes-bg"
              disabled={!valid || busy}
            >
              {busy ? "Deploying..." : `Create Market (${seedGnot || "0"} GNOT)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
