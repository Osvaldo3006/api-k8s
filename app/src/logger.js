const pino = require("pino");

// JSON lines on stdout, collected per node in the cluster. Tests run silent unless LOG_LEVEL is set.
const level = process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" ? "silent" : "info");

const logger = pino({
    level,
    redact: {
        paths: ["req.headers.authorization", "req.headers.cookie", "password", "*.password"],
        censor: "[REDACTED]"
    }
});

module.exports = logger;
