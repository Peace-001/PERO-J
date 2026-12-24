# TLS Certificate Renewal Runbook

This runbook covers investigation and recovery for TLS certificate expiry and renewal failures, as alerted by `TLSCertificateExpiringSoon` and `TLSCertificateRenewalFailed` in `infra/monitoring/alerts/indexer_and_rpc_alerts.yml`.

---

## 1. How certificates are monitored

### 1.1 Scheduled TLS monitor workflow

`.github/workflows/tls-monitor.yml` runs on a schedule (and on demand via `workflow_dispatch`). It invokes `scripts/check-tls-expiry.sh` against the production endpoints and fails the job when any certificate is within the configured expiry threshold or when the TLS handshake fails outright.

- Workflow: `.github/workflows/tls-monitor.yml`
- Script: `scripts/check-tls-expiry.sh`
- Thresholds are configured via environment variables in the workflow (e.g. warning/critical day counts). Check the workflow file for the current values before assuming a threshold.

To run the check manually:

```bash
# From the repository root
./scripts/check-tls-expiry.sh
```

You can also inspect a single endpoint directly:

```bash
echo | openssl s_client -servername <host> -connect <host>:443 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

### 1.2 Prometheus alerts

`infra/monitoring/alerts/indexer_and_rpc_alerts.yml` defines:

| Alert | Meaning |
| --- | --- |
| `TLSCertificateExpiringSoon` | Certificate expiry is within the warning window. Renewal is overdue or not progressing. |
| `TLSCertificateRenewalFailed` | cert-manager (or the renewal job) reported a failed renewal attempt. |

Both alerts link to this runbook via `runbook_url`.

---

## 2. Initial triage

1. Confirm the affected hostname(s) from the alert labels (`instance`, `host`, `namespace`, `certificate`).
2. Check the live certificate:

   ```bash
   echo | openssl s_client -servername <host> -connect <host>:443 2>/dev/null \
     | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
   ```

3. Determine the issuance path:
   - **Kubernetes / cert-manager** — certificate is a `Certificate` CRD in the cluster.
   - **Standalone certbot** — certificate is managed by a host-level `certbot` timer/cron job.

---

## 3. Diagnosing cert-manager (Kubernetes)

### 3.1 Inspect the Certificate resource

```bash
kubectl get certificate -A
kubectl describe certificate <cert-name> -n <namespace>
```

Look at `Status.Conditions`:

- `Ready=False` with reason `Issuing` — renewal in progress; wait and re-check.
- `Ready=False` with reason `Failed` — see the `Message` field for the ACME error.
- `Status.RenewalTime` — when the next renewal is scheduled.

### 3.2 Inspect the CertificateRequest and Order

```bash
kubectl get certificaterequest -n <namespace>
kubectl describe certificaterequest <request-name> -n <namespace>

kubectl get order -n <namespace>
kubectl describe order <order-name> -n <namespace>
```

The `Order` status shows the ACME state (`pending`, `valid`, `invalid`) and the authorization URLs.

### 3.3 Inspect the Challenge

```bash
kubectl get challenge -n <namespace>
kubectl describe challenge <challenge-name> -n <namespace>
```

The `Status.Reason` and `Status.State` fields contain the ACME error returned by the CA (e.g. `urn:ietf:params:acme:error:unauthorized`, `dns`, `connection`).

### 3.4 Common ACME challenge failures

#### HTTP-01

The ACME server must reach `http://<domain>/.well-known/acme-challenge/<token>`.

Check:

- **Ingress / Service routing** — the solver creates a temporary `Ingress` or `Service`/`Pod`. Verify it exists:

  ```bash
  kubectl get ingress,pod -n <namespace> -l acme.cert-manager.io/http01-solver=true
  ```

- **Ingress class / controller** — the solver Ingress must use an ingress class that is actually served. Check `spec.ingressClassName` on the solver Ingress and the `ingress` solver config on the `Issuer`/`ClusterIssuer`.
- **DNS** — the domain must resolve to the ingress controller's external address. Verify with `dig +short <domain>`.
- **Port 80 reachability** — firewalls, load balancer listeners, or HTTP→HTTPS redirects that break the challenge path. Test from outside:

  ```bash
  curl -v http://<domain>/.well-known/acme-challenge/test
  ```

- **Redirect loops** — a redirect to HTTPS before the challenge is served will fail HTTP-01. Ensure `/.well-known/acme-challenge/` is excluded from redirects.

#### DNS-01

The ACME server validates a `_acme-challenge.<domain>` TXT record.

Check:

- **DNS provider credentials** — the `Secret` referenced by the `Issuer`/`ClusterIssuer` solver must exist and be valid:

  ```bash
  kubectl get secret -n <namespace> <dns-credential-secret>
  ```

- **TXT record propagation** — verify the record is visible:

  ```bash
  dig +short TXT _acme-challenge.<domain>
  dig +short TXT _acme-challenge.<domain> @8.8.8.8
  ```

- **DNS provider API errors** — check the cert-manager controller logs:

  ```bash
  kubectl logs -n cert-manager deploy/cert-manager --tail=200 | grep -i -E 'acme|challenge|dns'
  ```

- **Delegated / wildcard domains** — wildcard certificates require DNS-01; ensure the solver is configured for the correct zone.

### 3.5 cert-manager controller logs

```bash
kubectl logs -n cert-manager deploy/cert-manager --tail=500
```

Filter for the affected certificate name or domain.

---

## 4. Manual renewal — cert-manager

### 4.1 Trigger a renewal

Delete the existing `CertificateRequest` (or the `Order`/`Challenge`) to force cert-manager to re-attempt:

```bash
kubectl delete certificaterequest -n <namespace> <request-name>
```

cert-manager will create a new request automatically. Watch progress:

```bash
kubectl get certificate,certificaterequest,order,challenge -n <namespace> -w
```

### 4.2 Force re-issuance of the Certificate

If the `Certificate` is stuck, annotate it to trigger reconciliation, or delete and re-apply the manifest:

```bash
kubectl annotate certificate <cert-name> -n <namespace> \
  cert-manager.io/issue-temporary-certificate="true" --overwrite
```

If the `Certificate` resource itself is corrupt, delete it and re-apply from Git (the manifest is the source of truth):

```bash
kubectl delete certificate <cert-name> -n <namespace>
kubectl apply -f <path-to-certificate-manifest.yaml>
```

### 4.3 Verify the new certificate

```bash
kubectl get certificate <cert-name> -n <namespace> -o jsonpath='{.status.conditions[?(@.type=="Ready")].status}'
kubectl get secret <cert-secret-name> -n <namespace> -o jsonpath='{.data.tls\.crt}' \
  | base64 -d | openssl x509 -noout -dates -subject
```

Then confirm the ingress/load balancer is serving the new certificate:

```bash
echo | openssl s_client -servername <host> -connect <host>:443 2>/dev/null \
  | openssl x509 -noout -dates -subject
```

---

## 5. Standalone certbot renewal

### 5.1 Check certbot status

```bash
sudo certbot certificates
```

This lists all managed certificates, their expiry dates, and the domains covered.

### 5.2 Dry-run renewal

Always test before forcing:

```bash
sudo certbot renew --dry-run
```

### 5.3 Force renewal

```bash
sudo certbot renew --force-renewal
```

Or renew a specific certificate:

```bash
sudo certbot certonly --force-renewal -d <domain> --cert-name <cert-name>
```

### 5.4 Reload the web server

certbot's deploy hook should reload the server automatically. If not:

```bash
sudo systemctl reload nginx    # or: sudo systemctl reload apache2
```

Verify the reload hook is configured:

```bash
ls /etc/letsencrypt/renewal-hooks/deploy/
```

### 5.5 Verify

```bash
echo | openssl s_client -servername <host> -connect <host>:443 2>/dev/null \
  | openssl x509 -noout -dates -subject
```

---

## 6. Rollback

### 6.1 cert-manager rollback

If a newly issued certificate causes issues (e.g. wrong SANs, chain problems), restore the previous `Secret` from backup or re-apply the last known-good `Certificate` manifest from Git:

```bash
# Restore the previous TLS secret if backed up
kubectl apply -f <previous-secret-backup.yaml>

# Or revert the Certificate manifest and re-apply
git checkout <last-good-commit> -- <path-to-certificate-manifest.yaml>
kubectl apply -f <path-to-certificate-manifest.yaml>
```

If the previous certificate is still valid and stored in the `Secret`, you can temporarily pin it by disabling auto-renewal on the `Certificate` (set `spec.renewBefore` to a large value or remove the `Certificate` and manage the `Secret` manually) until the root cause is fixed.

### 6.2 certbot rollback

certbot keeps previous certificates under `/etc/letsencrypt/archive/<cert-name>/`. To roll back:

```bash
sudo ls -la /etc/letsencrypt/archive/<cert-name>/
# Restore the previous symlink targets in /etc/letsencrypt/live/<cert-name>/
sudo ln -sf /etc/letsencrypt/archive/<cert-name>/fullchain<N-1>.pem /etc/letsencrypt/live/<cert-name>/fullchain.pem
sudo ln -sf /etc/letsencrypt/archive/<cert-name>/privkey<N-1>.pem  /etc/letsencrypt/live/<cert-name>/privkey.pem
sudo systemctl reload nginx
```

---

## 7. Post-renewal verification checklist

- [ ] `openssl s_client` shows the new `notAfter` date on all affected hostnames.
- [ ] `kubectl get certificate -A` shows `Ready=True` for all certificates (cert-manager path).
- [ ] `sudo certbot certificates` shows the renewed expiry (certbot path).
- [ ] `./scripts/check-tls-expiry.sh` passes with no warnings.
- [ ] The `TLSCertificateExpiringSoon` / `TLSCertificateRenewalFailed` alerts have resolved in Prometheus/Alertmanager.
- [ ] No new `Challenge`/`Order` resources remain in `pending` or `invalid` state.
- [ ] The `.github/workflows/tls-monitor.yml` scheduled run is green.

---

## 8. Escalation

If renewal cannot be completed:

1. Check the CA's status page (Let's Encrypt status) for outages or rate limits.
2. Verify rate limits: Let's Encrypt enforces failed-validation and duplicate-certificate limits. Repeated forced renewals can trigger a lockout.
3. Escalate to the on-call platform engineer with:
   - Affected hostnames and current expiry dates
   - Output of `kubectl describe certificate/order/challenge` (cert-manager) or `certbot certificates` (certbot)
   - Relevant cert-manager controller logs
   - Any ACME error messages from the CA
