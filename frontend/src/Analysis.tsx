import { useState, type ReactNode } from "react";
import type { ExtractResponse, RiskFlag } from "./types";

export function Analysis({
  response,
  children,
  jsonView,
  renderAction,
}: {
  response: ExtractResponse | null;
  children?: ReactNode;
  jsonView?: { visible: boolean; onToggle: () => void };
  renderAction?: (flag: RiskFlag) => ReactNode;
}) {
  const json = jsonView?.visible && response ? JSON.stringify(response, null, 2) : null;
  return (
    <section className="panel results-panel" aria-labelledby="analysis-title">
      <div className="panel-header">
        <h2 id="analysis-title">Analysis</h2>
        {response && (
          <span className="model-badge">
            {response.model}
            {response.retried && " · retried"}
          </span>
        )}
      </div>
      {response && jsonView && (
        <div className="view-actions">
          <button className="button secondary" onClick={jsonView.onToggle}>
            {jsonView.visible ? "View analysis" : "View JSON"}
          </button>
          {json && <CopyJson json={json} />}
        </div>
      )}
      {!response ? children : json ? (
        <pre className="json-response"><code>{json}</code></pre>
      ) : (
        <Results response={response} renderAction={renderAction} />
      )}
    </section>
  );
}

function CopyJson({ json }: { json: string }) {
  const [message, setMessage] = useState("");

  async function copy() {
    setMessage("");
    try {
      await navigator.clipboard.writeText(json);
      setMessage("Copied JSON.");
    } catch {
      setMessage("Clipboard unavailable. Select the JSON below and copy it manually.");
    }
  }

  return (
    <>
      <button className="button secondary" onClick={copy}>Copy JSON</button>
      <span role="status">{message}</span>
    </>
  );
}

function Results({ response, renderAction }: {
  response: ExtractResponse;
  renderAction?: (flag: RiskFlag) => ReactNode;
}) {
  const { result } = response;
  // Optional in the schema (has a server-side default), so normalize once here.
  const riskFlags = result.risk_flags ?? [];
  const fields: Array<[string, string]> = [
    ["Document type", result.document_type],
    ["Effective date", result.effective_date ?? "—"],
    ["Governing law", result.governing_law ?? "—"],
    ["Liability cap", result.liability_cap ?? "None stated"],
    [
      "Auto-renewal",
      result.auto_renewal === null ? "—" : result.auto_renewal ? "Yes" : "No",
    ],
    ["Confidentiality survives", result.confidentiality_period ?? "—"],
    ["Term", result.term ?? "—"],
  ];

  return (
    <div className="results">
      <div className="parties">
        {result.parties.map((party) => (
          <div className="party-card" key={party.name}>
            <span className="party-name">{party.name}</span>
            <span className="party-role">{party.role}</span>
          </div>
        ))}
      </div>

      <dl className="meta-grid">
        {fields.map(([label, value]) => (
          <div className="meta-item" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="risks-title">
        Risk flags
        <span className="risks-count">{riskFlags.length}</span>
      </h3>
      {riskFlags.length === 0 ? (
        <p className="hint">No risks flagged.</p>
      ) : (
        <ul className="risk-list">
          {riskFlags.map((flag) => (
            <RiskCard key={`${flag.clause_type}-${flag.quote}`} flag={flag}>
              {renderAction?.(flag)}
            </RiskCard>
          ))}
        </ul>
      )}
    </div>
  );
}

function RiskCard({ flag, children }: { flag: RiskFlag; children?: ReactNode }) {
  return (
    <li className={`risk-card risk-${flag.risk_level}`}>
      <div className="risk-card-header">
        <span className="risk-type">{flag.clause_type}</span>
        <span className={`risk-chip chip-${flag.risk_level}`}>
          {flag.risk_level}
        </span>
      </div>
      <blockquote>“{flag.quote}”</blockquote>
      <p className="risk-rationale">{flag.rationale}</p>
      {children}
    </li>
  );
}
