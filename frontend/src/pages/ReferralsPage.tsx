import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { referralImageUrl, referralShareUrl } from "../api";
import { useWallet } from "../wallet";

interface ReferralProfile {
  name: string;
}

interface ReferralRegistration {
  referrer: string;
  registeredAt: number;
  firstBetAt: number | null;
  bonusClaimed: boolean;
  points: number;
  earnings: string;
}

const STORAGE_KEY = "ipredict.referral";
const COOLDOWN_SECONDS = 7 * 24 * 60 * 60;

function loadProfile(): ReferralProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { name: "" };
    const parsed = JSON.parse(raw) as Partial<ReferralProfile>;
    return { name: typeof parsed.name === "string" ? parsed.name : "" };
  } catch {
    return { name: "" };
  }
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  return `${minutes}m ${secs}s`;
}

export default function ReferralsPage() {
  const [searchParams] = useSearchParams();
  const { address, signTransaction } = useWallet();
  const [profile, setProfile] = useState<ReferralProfile>(loadProfile);
  const [copied, setCopied] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [registration, setRegistration] = useState<ReferralRegistration | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  const refParam = searchParams.get("ref")?.trim() || "";
  const referralAddress = address || refParam || "ipredict";

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      return;
    }
  }, [profile]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const fetchRegistration = useCallback(async () => {
    if (!address) {
      setRegistration(null);
      return;
    }
    setLoading(true);
    setActionError(null);
    try {
      const response = await fetch(`/api/referrals/${encodeURIComponent(address)}`);
      if (!response.ok) throw new Error(`Failed to load referral state (${response.status})`);
      const data = (await response.json()) as Partial<ReferralRegistration>;
      setRegistration({
        referrer: typeof data.referrer === "string" ? data.referrer : "",
        registeredAt: typeof data.registeredAt === "number" ? data.registeredAt : 0,
        firstBetAt: typeof data.firstBetAt === "number" ? data.firstBetAt : null,
        bonusClaimed: Boolean(data.bonusClaimed),
        points: typeof data.points === "number" ? data.points : 0,
        earnings: typeof data.earnings === "string" ? data.earnings : "0",
      });
    } catch (error) {
      setRegistration(null);
      setActionError(error instanceof Error ? error.message : "Failed to load referral state");
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    void fetchRegistration();
  }, [fetchRegistration]);

  const name = profile.name.trim() || "Friend";
  const earnings = registration?.earnings ?? "0";
  const ref = referralAddress;

  const shareUrl = useMemo(() => referralShareUrl({ name, earnings, ref }), [name, earnings, ref]);
  const imageUrl = useMemo(() => referralImageUrl({ name, earnings, ref }), [name, earnings, ref]);
  const appUrl = useMemo(() => {
    const url = new URL("/referrals", window.location.origin);
    url.searchParams.set("ref", ref);
    return url.toString();
  }, [ref]);

  const message =
    `Join ${name} on iPredict! I earn 0.5% whenever a friend bets with my referral. ` +
    `Use my link: ${appUrl}`;

  const shareLinks = [
    {
      label: "Share on X",
      color: "#ffffff",
      background: "#000000",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(shareUrl)}`,
    },
    {
      label: "Share on Telegram",
      color: "#ffffff",
      background: "#229ed9",
      href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(message)}`,
    },
    {
      label: "Share on WhatsApp",
      color: "#0d1117",
      background: "#25d366",
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${message}\n${shareUrl}`)}`,
    },
  ];

  const isSelfReferral = Boolean(address && refParam && address === refParam);
  const isRegistered = Boolean(registration && registration.registeredAt > 0);
  const cooldownEndsAt = registration?.firstBetAt ? registration.firstBetAt + COOLDOWN_SECONDS : null;
  const cooldownRemaining = cooldownEndsAt ? Math.max(0, cooldownEndsAt - now) : 0;
  const cooldownActive = cooldownRemaining > 0;
  const canClaimBonus = Boolean(
    address &&
      isRegistered &&
      registration?.firstBetAt &&
      !registration.bonusClaimed &&
      !cooldownActive,
  );

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      return;
    }
  }

  async function registerWithReferrer() {
    if (!address || !refParam || isSelfReferral) return;
    setActionError(null);
    try {
      await signTransaction({ contract: "ReferralRegistry", method: "register", args: [address, refParam] });
      await fetchRegistration();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Registration failed");
    }
  }

  async function claimWelcomeBonus() {
    if (!address || !canClaimBonus) return;
    setActionError(null);
    try {
      await signTransaction({ contract: "ReferralRegistry", method: "claim_welcome_bonus", args: [address] });
      await fetchRegistration();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Claim failed");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Referrals</h1>
        <p style={{ color: "var(--text-muted)" }}>
          Earn 0.5% on every bet your invitees place. Build a share card and invite your friends.
        </p>
      </div>

      <section className="card" style={{ display: "grid", gap: 12 }}>
        <h2 style={{ fontSize: 16 }}>Your referral details</h2>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontWeight: 600 }}>Display name</span>
            <input
              type="text"
              value={profile.name}
              maxLength={40}
              placeholder="Friend"
              onChange={event => {
                setProfile({ name: event.target.value });
                setImageFailed(false);
              }}
            />
          </label>
          <div style={{ display: "grid", gap: 6 }}>
            <span style={{ fontWeight: 600 }}>Wallet address</span>
            <code style={{ fontFamily: "monospace", fontSize: 12, wordBreak: "break-all" }}>
              {address || "Connect your wallet to sync on-chain referral state"}
            </code>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <span style={{ fontWeight: 600 }}>Verified points</span>
            <span>{loading ? "Loading…" : registration ? registration.points : "—"}</span>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <span style={{ fontWeight: 600 }}>Verified earnings (XLM)</span>
            <span>{loading ? "Loading…" : registration ? registration.earnings : "—"}</span>
          </div>
        </div>
        {actionError && (
          <p style={{ color: "var(--danger-color, #f87171)", fontSize: 13 }}>{actionError}</p>
        )}
      </section>

      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>On-chain referral actions</h2>
        {!address ? (
          <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
            Connect your Stellar wallet to register or claim your welcome bonus.
          </p>
        ) : (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              disabled={!refParam || isSelfReferral || isRegistered}
              onClick={registerWithReferrer}
            >
              {isRegistered ? "Registered" : "Register with Referrer"}
            </button>
            <button type="button" disabled={!canClaimBonus} onClick={claimWelcomeBonus}>
              {registration?.bonusClaimed ? "Welcome Bonus Claimed" : "Claim Welcome Bonus"}
            </button>
            {isSelfReferral && (
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                Self-referral is not allowed.
              </span>
            )}
            {cooldownActive && (
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                Cooldown active: {formatCountdown(cooldownRemaining)} remaining
              </span>
            )}
            {isRegistered && !registration?.firstBetAt && (
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                Place your first bet to unlock the welcome bonus.
              </span>
            )}
          </div>
        )}
      </section>

      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>Your referral link</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Referral link"
            onFocus={event => event.target.select()}
            style={{ flex: "1 1 320px", fontFamily: "monospace", fontSize: 12 }}
          />
          <button type="button" onClick={copyLink}>{copied ? "Copied!" : "Copy link"}</button>
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: 12 }}>
          Direct app link: <code style={{ fontFamily: "monospace" }}>{appUrl}</code>
        </p>
      </section>

      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>One-click sharing</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 13 }}>{message}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {shareLinks.map(link => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                background: link.background,
                color: link.color,
                padding: "8px 14px",
                borderRadius: 6,
                fontWeight: 600,
              }}
            >
              {link.label}
            </a>
          ))}
        </div>
      </section>

      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>Share preview</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
          Social platforms use this 1200×630 image and the title, description and link above.
        </p>
        {imageFailed ? (
          <div style={{ padding: 24, border: "1px dashed var(--border-color)", borderRadius: 8, color: "var(--text-muted)" }}>
            Preview image unavailable. Start the API server to generate it.
          </div>
        ) : (
          <img
            src={imageUrl}
            alt="Generated referral share card"
            onError={() => setImageFailed(true)}
            style={{ width: "100%", borderRadius: 8, border: "1px solid var(--border-color)", display: "block" }}
          />
        )}
      </section>
    </div>
  );
}
