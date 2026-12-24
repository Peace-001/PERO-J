export const DEFAULT_MAX_JSON_BODY_BYTES = 100 * 1024;
export const MIN_COMPRESS_BYTES = 1024;

export function shouldCompressResponse(contentType, byteLength) {
  if (typeof contentType !== "string" || !Number.isFinite(byteLength)) return false;
  if (byteLength < MIN_COMPRESS_BYTES) return false;
  const lower = contentType.toLowerCase();
  if (lower.includes("text/event-stream")) return false;
  return lower.includes("application/json") || lower.startsWith("text/");
}
