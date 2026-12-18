const app = require("./app");
const { closeSequelize } = require("./config/database");
const { createMetricsServer } = require("./metrics");
const logger = require("./logger");

function close(server) {
    return new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
}

// Starts the HTTP server, and the metrics server on its own port. stop() stops accepting
// connections, waits for in-flight requests, then closes the database connection.
// Calling it again returns the same promise.
function start({
    port = Number(process.env.PORT ?? 3000),
    metricsPort = Number(process.env.METRICS_PORT ?? 9464)
} = {}) {
    const server = app.listen(port, () => {
        logger.info({ port: server.address().port }, "Server started");
    });
    const metricsServer = createMetricsServer().listen(metricsPort, () => {
        logger.info({ port: metricsServer.address().port }, "Metrics server started");
    });

    let stopping;
    const stop = (signal = "stop") => {
        stopping ??= (async () => {
            logger.info({ signal }, "Shutting down");
            // Since Node 19, close() also ends idle keep-alive connections.
            // Metrics stay up until the API has drained, so the last scrape still sees it.
            await close(server);
            await close(metricsServer);
            await closeSequelize();
        })();
        return stopping;
    };

    return { server, metricsServer, stop };
}

module.exports = { start };
