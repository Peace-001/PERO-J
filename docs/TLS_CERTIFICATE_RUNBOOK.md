# TLS certificate expiry runbook

Use this procedure when `TLSCertificateExpiring` or `TLSCertificateExpired` fires.

1. Identify the affected hostname and certificate from the alert labels and inspect
   the certificate presented by the service or load balancer.
2. Renew the certificate through the configured certificate issuer (for Kubernetes,
   inspect the certificate resource and cert-manager events in the affected namespace).
3. Confirm the renewed certificate is installed, then reload or restart the service
   only if the issuer does not reload it automatically.
4. Verify the served certificate's expiry and confirm the alert clears after the
   next Prometheus evaluation.

If renewal fails, check issuer credentials, DNS validation records, and issuer
events, then escalate to the platform operator. Never place private keys in this
repository or in an incident report.
