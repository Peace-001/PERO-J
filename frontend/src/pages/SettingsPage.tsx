import { useState } from "react";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY_RPC = "soroban-explorer:rpc-url";
const STORAGE_KEY_API = "soroban-explorer:api-url";

const DEFAULT_RPC_URL = "https://soroban-testnet.stellar.org";
const DEFAULT_API_URL = "";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Validate a URL string for use as an RPC or API endpoint.
 *
 * Rules:
 *  - Must be parseable by `new URL()`.
 *  - Protocol must be `https:`, OR `http:` when the hostname is `localhost`
 *    or a loopback address (127.x.x.x / ::1).
 *
 * Returns null on success, or an error message string on failure.
 */
function validateEndpointUrl(raw: string): string | null {
  if (!raw.trim()) return null; // empty = "use default", always valid

  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return "Enter a valid URL (e.g. https://soroban-testnet.stellar.org).";
  }

  const isHttps = parsed.protocol === "https:";
  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "::1" ||
      /^127\./.test(parsed.hostname));

  if (!isHttps && !isLocalHttp) {
    return "Only https:// URLs are allowed (or http://localhost for local development).";
  }

  return null;
}

function readSaved(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function persist(key: string, value: string): void {
  try {
    if (value.trim()) {
      localStorage.setItem(key, value.trim());
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // localStorage unavailable — ignore
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function SettingsPage() {
  const [rpcUrl, setRpcUrl] = useState<string>(() => readSaved(STORAGE_KEY_RPC));
  const [apiUrl, setApiUrl] = useState<string>(() => readSaved(STORAGE_KEY_API));

  const [rpcError, setRpcError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // ── Validation ─────────────────────────────────────────────────────────────

  function handleRpcChange(value: string) {
    setRpcUrl(value);
    setRpcError(validateEndpointUrl(value));
    setSaved(false);
  }

  function handleApiChange(value: string) {
    setApiUrl(value);
    setApiError(validateEndpointUrl(value));
    setSaved(false);
  }

  // ── Save ───────────────────────────────────────────────────────────────────

  function handleSave(e: React.FormEvent) {
    e.preventDefault();

    // Re-run validation on submit in case user typed then clicked without blur.
    const rpcErr = validateEndpointUrl(rpcUrl);
    const apiErr = validateEndpointUrl(apiUrl);
    setRpcError(rpcErr);
    setApiError(apiErr);
    if (rpcErr || apiErr) return;

    persist(STORAGE_KEY_RPC, rpcUrl);
    persist(STORAGE_KEY_API, apiUrl);
    setSaved(true);
  }

  // ── Reset ──────────────────────────────────────────────────────────────────

  function handleReset() {
    try {
      localStorage.clear();
    } catch {
      // ignore
    }
    setRpcUrl("");
    setApiUrl("");
    setRpcError(null);
    setApiError(null);
    setSaved(false);
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const hasErrors = Boolean(rpcError || apiError);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 640 }}>
      <div>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Settings</h1>
        <p style={{ color: "var(--muted)" }}>
          Configure local client preferences. Changes are stored in your browser and never sent to
          the server.
        </p>
      </div>

      <form onSubmit={handleSave} noValidate style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* RPC endpoint */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label
            htmlFor="rpc-url"
            style={{ fontWeight: 600, fontSize: 14 }}
          >
            Custom RPC endpoint
          </label>
          <p style={{ color: "var(--muted)", fontSize: 13, margin: 0 }}>
            Override the default Soroban RPC URL. Leave blank to use the built-in default (
            <code style={{ fontSize: 12 }}>{DEFAULT_RPC_URL}</code>).
          </p>
          <input
            id="rpc-url"
            type="url"
            value={rpcUrl}
            onChange={(e) => handleRpcChange(e.target.value)}
            placeholder={DEFAULT_RPC_URL}
            aria-describedby={rpcError ? "rpc-url-error" : undefined}
            aria-invalid={rpcError ? true : undefined}
            style={{
              borderColor: rpcError ? "var(--danger, #e5484d)" : undefined,
            }}
          />
          {rpcError && (
            <p
              id="rpc-url-error"
              role="alert"
              style={{ color: "var(--danger, #e5484d)", fontSize: 13, margin: 0 }}
            >
              {rpcError}
            </p>
          )}
        </div>

        {/* API endpoint */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label
            htmlFor="api-url"
            style={{ fontWeight: 600, fontSize: 14 }}
          >
            Custom API base URL
          </label>
          <p style={{ color: "var(--muted)", fontSize: 13, margin: 0 }}>
            Override the backend API base URL used for event and contract queries. Leave blank for
            the default (same origin).
          </p>
          <input
            id="api-url"
            type="url"
            value={apiUrl}
            onChange={(e) => handleApiChange(e.target.value)}
            placeholder="https://api.example.com"
            aria-describedby={apiError ? "api-url-error" : undefined}
            aria-invalid={apiError ? true : undefined}
            style={{
              borderColor: apiError ? "var(--danger, #e5484d)" : undefined,
            }}
          />
          {apiError && (
            <p
              id="api-url-error"
              role="alert"
              style={{ color: "var(--danger, #e5484d)", fontSize: 13, margin: 0 }}
            >
              {apiError}
            </p>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button type="submit" disabled={hasErrors}>
            Save settings
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Clears all saved settings and local state from this browser"
          >
            Reset local cache &amp; settings
          </button>
          {saved && !hasErrors && (
            <span
              role="status"
              style={{ color: "var(--success, #3fb950)", fontSize: 13 }}
            >
              Settings saved.
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
