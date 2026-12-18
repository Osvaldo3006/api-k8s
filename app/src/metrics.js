const http = require("node:http");
const client = require("prom-client");
const logger = require("./logger");

// Prometheus metrics, served on their own port so the gateway never exposes them.
const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });

const httpRequestDuration = new client.Histogram({
    name: "http_request_duration_seconds",
    help: "Duration of HTTP requests in seconds, by method, route template and status code",
    labelNames: ["method", "route", "status_code"],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [registry]
});

// Times every request except those to the paths given (the probes).
// The route label is the matched template (/product/:productId), never the raw URL,
// so the number of series stays bounded.
function httpMetrics({ ignore = new Set() } = {}) {
    return (req, res, next) => {
        if (ignore.has(req.path)) {
            return next();
        }
        const end = httpRequestDuration.startTimer({ method: req.method });
        res.once("finish", () => {
            end({ route: req.route?.path ?? "unmatched", status_code: res.statusCode });
        });
        next();
    };
}

// A server that answers GET /metrics and nothing else.
function createMetricsServer() {
    return http.createServer(async (req, res) => {
        if (req.url !== "/metrics") {
            res.writeHead(404).end();
            return;
        }
        if (req.method !== "GET" && req.method !== "HEAD") {
            res.writeHead(405, { Allow: "GET, HEAD" }).end();
            return;
        }
        try {
            const body = await registry.metrics();
            res.writeHead(200, { "Content-Type": registry.contentType }).end(req.method === "HEAD" ? undefined : body);
        } catch (error) {
            logger.error({ err: error }, "Collecting metrics failed");
            res.writeHead(500).end();
        }
    });
}

module.exports = { registry, httpMetrics, createMetricsServer };
