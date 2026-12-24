import { AdapterDataError } from "./base.js";
import { validateJsonSchema } from "./schema.js";

/** Default per-request timeout for `fetchJson`, in milliseconds. */
export const DEFAULT_FETCH_TIMEOUT_MS = 10_000;

/**
 * GET `endpoint` and parse the JSON body. The request is aborted after
 * `timeoutMs`; pass `schema` (see `validateJsonSchema`) to reject a payload
 * of the wrong shape with a `SCHEMA_MISMATCH` error.
 */
export async function fetchJson(
  fetchImpl,
  endpoint,
  { query = {}, headers = {}, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, schema } = {},
) {
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A fetch implementation is required");
  }

  const url = new URL(endpoint);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) {
    throw new Error(`Oracle source returned HTTP ${response.status}`);
  }

  const data = await response.json();
  if (schema) {
    const problems = validateJsonSchema(data, schema);
    if (problems.length > 0) {
      throw new AdapterDataError(
        `Oracle source response does not match the expected schema (${problems.slice(0, 3).join("; ")})`,
      );
    }
  }
  return data;
}

export function requireString(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${name} must be a non-empty string`);
  }
  return value.trim();
}
