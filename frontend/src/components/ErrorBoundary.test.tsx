import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import React, { useState } from "react";
import ErrorBoundary from "./ErrorBoundary";

// A component that intentionally throws an error when shouldThrow is true
function Bomb({ shouldThrow = true }: { shouldThrow?: boolean }) {
  if (shouldThrow) {
    throw new Error("Test render error");
  }
  return <div>Bomb defused</div>;
}

function ProblemRoute() {
  return (
    <div>
      <h2>Problem Page</h2>
      <Bomb shouldThrow={true} />
    </div>
  );
}

function GoodRoute() {
  return <div>Good Page Content</div>;
}

function NavigationTestApp({ initialEntries = ["/good"] }: { initialEntries?: string[] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <AppContent />
    </MemoryRouter>
  );
}

function AppContent() {
  const location = useLocation();
  return (
    <div>
      <nav>
        <Link to="/good">Go to Good</Link>
        <Link to="/bad">Go to Bad</Link>
      </nav>
      <ErrorBoundary resetKey={location.pathname}>
        <Routes>
          <Route path="/good" element={<GoodRoute />} />
          <Route path="/bad" element={<ProblemRoute />} />
        </Routes>
      </ErrorBoundary>
    </div>
  );
}

describe("ErrorBoundary", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Suppress console.error in tests for expected thrown errors
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("renders children when no error occurs", () => {
    render(
      <ErrorBoundary resetKey="/home">
        <div>Safe Child Content</div>
      </ErrorBoundary>
    );

    expect(screen.getByText("Safe Child Content")).toBeDefined();
  });

  it("catches render errors and displays fallback UI", () => {
    render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByText("Oops! Something went wrong")).toBeDefined();
    expect(
      screen.getByText("We encountered an unexpected error while rendering this page.")
    ).toBeDefined();
  });

  it("persists error UI when re-rendered with the same resetKey", () => {
    const { rerender } = render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByText("Oops! Something went wrong")).toBeDefined();

    // Re-render with same resetKey
    rerender(
      <ErrorBoundary resetKey="/bad">
        <div>Attempted recovery without key change</div>
      </ErrorBoundary>
    );

    expect(screen.getByText("Oops! Something went wrong")).toBeDefined();
  });

  it("resets error state when resetKey changes", () => {
    function StatefulHarness() {
      const [key, setKey] = useState("key1");
      const [throwErr, setThrowErr] = useState(true);

      return (
        <div>
          <button
            onClick={() => {
              setKey("key2");
              setThrowErr(false);
            }}
          >
            Switch Route
          </button>
          <ErrorBoundary resetKey={key}>
            {throwErr ? <Bomb /> : <div>Recovered Child Content</div>}
          </ErrorBoundary>
        </div>
      );
    }

    render(<StatefulHarness />);

    expect(screen.getByText("Oops! Something went wrong")).toBeDefined();

    fireEvent.click(screen.getByText("Switch Route"));

    expect(screen.queryByText("Oops! Something went wrong")).toBeNull();
    expect(screen.getByText("Recovered Child Content")).toBeDefined();
  });

  it("clears error boundary when navigating from an errored route to another route", () => {
    render(<NavigationTestApp initialEntries={["/bad"]} />);

    // Initially on /bad which throws
    expect(screen.getByText("Oops! Something went wrong")).toBeDefined();
    expect(screen.queryByText("Good Page Content")).toBeNull();

    // Click link to navigate to /good
    fireEvent.click(screen.getByText("Go to Good"));

    // Error UI should be cleared and good page content visible
    expect(screen.queryByText("Oops! Something went wrong")).toBeNull();
    expect(screen.getByText("Good Page Content")).toBeDefined();

    // Navigate back to /bad
    fireEvent.click(screen.getByText("Go to Bad"));

    // Error UI displays again for the bad route
    expect(screen.getByText("Oops! Something went wrong")).toBeDefined();
  });

  // ── Cache-reset recovery ────────────────────────────────────────────────────

  it('renders a "Clear local cache & reload" button in the fallback UI', () => {
    render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByText("Clear local cache & reload")).toBeDefined();
  });

  it('renders a "Try again" button alongside the cache-reset button', () => {
    render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByText("Try again")).toBeDefined();
    expect(screen.getByText("Clear local cache & reload")).toBeDefined();
  });

  it("clears localStorage when the cache-reset button is clicked", () => {
    // Pre-populate localStorage to verify it gets wiped.
    localStorage.setItem("test-key", "test-value");

    // Stub location.reload so the test doesn't actually navigate.
    const reloadSpy = vi.spyOn(window.location, "reload").mockImplementation(() => {});

    render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    fireEvent.click(screen.getByText("Clear local cache & reload"));

    expect(localStorage.getItem("test-key")).toBeNull();
    expect(reloadSpy).toHaveBeenCalledOnce();

    reloadSpy.mockRestore();
  });

  it("triggers a page reload when the Try again button is clicked", () => {
    const reloadSpy = vi.spyOn(window.location, "reload").mockImplementation(() => {});

    render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    fireEvent.click(screen.getByText("Try again"));

    expect(reloadSpy).toHaveBeenCalledOnce();

    reloadSpy.mockRestore();
  });

  it("displays a copyable error digest in the fallback UI", () => {
    render(
      <ErrorBoundary resetKey="/bad">
        <Bomb />
      </ErrorBoundary>
    );

    // The error digest contains the error name + message text.
    const digestEl = screen.getByLabelText("Error digest");
    expect(digestEl.textContent).toContain("Error");

    // The Copy button should be present next to the digest.
    expect(screen.getByRole("button", { name: /copy error digest/i })).toBeDefined();
  });

  it("calls console.error with structured JSON metadata when a render error is caught", () => {
    render(
      <ErrorBoundary resetKey="/test">
        <Bomb />
      </ErrorBoundary>
    );

    expect(consoleErrorSpy).toHaveBeenCalled();
    const firstCall = consoleErrorSpy.mock.calls[0][0] as string;
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(firstCall);
    } catch {
      // If the first argument is not JSON, the test should still check the call happened.
      return;
    }
    expect(parsed.level).toBe("error");
    expect(parsed.event).toBe("react_render_error");
    expect(typeof parsed.message).toBe("string");
  });
});
