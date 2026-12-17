const app = require("./app");
const { closeSequelize } = require("./config/database");
const logger = require("./logger");

// Starts the HTTP server. stop() stops accepting connections, waits for in-flight
// requests, then closes the database connection. Calling it again returns the same promise.
function start({ port = Number(process.env.PORT ?? 3000) } = {}) {
    const server = app.listen(port, () => {
        logger.info({ port: server.address().port }, "Server started");
    });

    let stopping;
    const stop = (signal = "stop") => {
        stopping ??= (async () => {
            logger.info({ signal }, "Shutting down");
            // Since Node 19, close() also ends idle keep-alive connections.
            await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
            await closeSequelize();
        })();
        return stopping;
    };

    return { server, stop };
}

module.exports = { start };
