import { getRequestId } from "./requestContext.js";

export function formatRequestLogEntry({
  method,
  path,
  statusCode,
  durationMs,
  requestId = getRequestId(),
}) {
  return {
    timestamp: new Date().toISOString(),
    level: statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info",
    requestId: requestId ?? null,
    method,
    path,
    statusCode,
    durationMs: Math.round(durationMs * 100) / 100,
  };
}

export function structuredRequestLogger(writeLog = (line) => console.log(line)) {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      const entry = formatRequestLogEntry({
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        durationMs,
        requestId: req.id ?? getRequestId(),
      });
      writeLog(JSON.stringify(entry));
    });
    next();
  };
}
