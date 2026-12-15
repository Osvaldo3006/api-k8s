const app = require("./app");
const { closeSequelize } = require("./config/database");

// Starts the HTTP server. stop() stops accepting connections, waits for in-flight
// requests, then closes the database connection. Calling it again returns the same promise.
function start({ port = Number(process.env.PORT ?? 3000) } = {}) {
    const server = app.listen(port, () => {
        console.log(`Server started on port:${server.address().port}`);
    });

    let stopping;
    const stop = (signal = "stop") => {
        stopping ??= (async () => {
            console.log(`${signal} received, shutting down`);
            // Since Node 19, close() also ends idle keep-alive connections.
            await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
            await closeSequelize();
        })();
        return stopping;
    };

    return { server, stop };
}

module.exports = { start };
