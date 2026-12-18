const express = require("express");
const upload = require("express-fileupload");
const pinoHttp = require("pino-http");
const logger = require("./logger");
const { httpMetrics } = require("./metrics");
const router = require("./routes");
const errorHandler = require("./middleware/errorHandler");

// Kubernetes probes hit these every few seconds; logging or timing them would bury real traffic.
const PROBE_PATHS = new Set(["/healthz", "/readyz"]);

const app = express();

app.use(pinoHttp({
    logger,
    autoLogging: { ignore: (req) => PROBE_PATHS.has(req.url) },
    customLogLevel: (req, res, err) => {
        if (err || res.statusCode >= 500) {
            return "error";
        }
        return res.statusCode >= 400 ? "warn" : "info";
    }
}));
app.use(httpMetrics({ ignore: PROBE_PATHS }));
app.use(express.json());
app.use(upload());
// Express 5 leaves req.body undefined when no parser matched the request.
app.use((req, res, next) => {
    req.body ??= {};
    next();
});
app.use("/", router);
app.use(errorHandler);

module.exports = app;
