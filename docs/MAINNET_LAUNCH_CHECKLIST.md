# Mainnet launch checklist

Before publishing the PEROJ asset metadata:

- Replace the placeholder `[[CURRENCIES]].issuer` with the real issuer account. The repo does not identify a verified issuer, so this value must come from the maintainer.
- Set `ORG_OFFICIAL_EMAIL` and `ORG_LICENSE` in `stellar.toml`.
- Publish the metadata file at `/.well-known/stellar.toml` and verify the CORS response.
- Configure GitHub's `mainnet` environment approval and deployment secrets.
