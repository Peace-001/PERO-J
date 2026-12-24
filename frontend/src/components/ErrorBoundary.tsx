import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  resetKey?: unknown;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorDigest: string | null;
  prevResetKey?: unknown;
}

/**
 * Wipe all localStorage keys and reload the page.
 * Used as an escape hatch when corrupted local state causes repeated render failures.
 */
function clearLocalCacheAndReload(): void {
  try {
    localStorage.clear();
  } catch {
    // localStorage may be unavailable in certain sandbox environments.
  }
  window.location.reload();
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorDigest: null,
      prevResetKey: props.resetKey,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Produce a short digest from the error message for quick identification.
    const digest = [error.name, error.message].filter(Boolean).join(": ").slice(0, 120);
    return { hasError: true, error, errorDigest: digest };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.prevResetKey) {
      return {
        hasError: false,
        error: null,
        errorDigest: null,
        prevResetKey: props.resetKey,
      };
    }
    return null;
  }

  componentDidCatch(error: Error, info: { componentStack?: string }) {
    // Structured log so monitoring tools can parse it reliably.
    console.error(
      JSON.stringify({
        level: "error",
        event: "react_render_error",
        message: error.message,
        name: error.name,
        digest: this.state.errorDigest,
        componentStack: info?.componentStack ?? null,
        stack: error.stack ?? null,
        resetKey: this.props.resetKey,
        timestamp: new Date().toISOString(),
      })
    );
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleClearCacheAndReload = (): void => {
    clearLocalCacheAndReload();
  };

  handleCopyDigest = (): void => {
    const { error, errorDigest } = this.state;
    const text = [
      errorDigest,
      error?.stack ?? "",
    ]
      .filter(Boolean)
      .join("\n\n");
    navigator.clipboard?.writeText(text).catch(() => {
      /* clipboard unavailable — silent fail */
    });
  };

  render() {
    if (this.state.hasError) {
      const { error, errorDigest } = this.state;

      return (
        <main
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            padding: "24px 16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "calc(100vh - 61px)",
          }}
        >
          <div
            className="card"
            style={{
              textAlign: "center",
              maxWidth: 600,
              padding: "40px",
            }}
          >
            <h1 style={{ fontSize: 24, marginBottom: 16, color: "var(--text)" }}>
              Oops! Something went wrong
            </h1>
            <p style={{ color: "var(--muted)", marginBottom: 8 }}>
              We encountered an unexpected error while rendering this page.
            </p>

            {/* Error digest — always shown so users can share it in bug reports */}
            {errorDigest && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  marginBottom: 20,
                }}
              >
                <code
                  aria-label="Error digest"
                  style={{
                    fontSize: 11,
                    color: "var(--muted)",
                    background: "var(--bg)",
                    padding: "4px 8px",
                    borderRadius: 4,
                    wordBreak: "break-all",
                    maxWidth: 440,
                  }}
                >
                  {errorDigest}
                </code>
                <button
                  type="button"
                  aria-label="Copy error digest to clipboard"
                  title="Copy error digest"
                  onClick={this.handleCopyDigest}
                  style={{ padding: "4px 8px", fontSize: 12 }}
                >
                  Copy
                </button>
              </div>
            )}

            {/* Full stack trace in dev mode */}
            {import.meta.env.DEV && error && (
              <details
                style={{
                  textAlign: "left",
                  marginBottom: 24,
                  padding: "12px",
                  background: "var(--bg)",
                  borderRadius: "6px",
                  fontSize: "12px",
                  color: "var(--muted)",
                }}
              >
                <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                  Error details
                </summary>
                <pre style={{ marginTop: 8, overflow: "auto", whiteSpace: "pre-wrap" }}>
                  {error.toString()}
                  {"\n\n"}
                  {error.stack}
                </pre>
              </details>
            )}

            {/* Recovery actions */}
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" onClick={this.handleReload}>
                Try again
              </button>
              <button
                type="button"
                onClick={this.handleClearCacheAndReload}
                title="Clears all localStorage data and reloads the page"
              >
                Clear local cache &amp; reload
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
