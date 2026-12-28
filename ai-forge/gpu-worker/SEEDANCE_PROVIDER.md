# Seedance provider adapter

## Deployment status

Seedance 2.0 is **not installed locally** in Forge. The official material located for this integration describes hosted access (for example, BytePlus ModelArk / Volcano Engine endpoints), not downloadable model weights. Do not create a fake local model entry or claim the Seedance weights are installed on Kaggle.

## Integration contract

Implement Seedance as a hosted provider adapter behind the Forge backend:

- `POST /providers/seedance/jobs` — validate prompt, model version, aspect ratio, duration, references, user entitlement and provider terms; submit the provider request.
- `GET /providers/seedance/jobs/{job_id}` — retrieve provider status and progress.
- `GET /providers/seedance/jobs/{job_id}/result` — securely fetch the completed video and copy it into the common Forge export store.
- `GET /providers/seedance/capabilities` — expose only model versions and parameters confirmed by the configured provider account.

The exact request/response schema must be taken from the user's chosen provider's current official API documentation. Do not guess endpoint paths, model IDs, payload fields, or pricing.

## Secrets

Store the API key only in server-side environment secrets (for example Vercel project environment variables or a private worker secret store). Never commit it, print it in logs, place it in browser code, or embed it in a Kaggle notebook. The UI should show a connection status without revealing the secret.

## User experience

In Forge's model selector show:
- **Seedance — Hosted API**
- Connection: connected / not configured
- Provider and model version
- Current price/credit estimate from the provider, if available
- Data-processing and retention notice
- A clear confirmation before submitting a paid job

The result should use the same MP4 preview and Android export flow as locally generated videos.

## No API key supplied

If no key is configured, keep the model visible as **Connect provider** and do not pretend that generation is available. The user should add the key directly to the provider's secure settings, not send it in chat.
