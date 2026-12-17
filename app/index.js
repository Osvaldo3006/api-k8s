require("dotenv").config();
const { start } = require("./src/server");
const logger = require("./src/logger");

// Kubernetes sends SIGTERM, then SIGKILL after terminationGracePeriodSeconds (30 by default).
const SHUTDOWN_TIMEOUT_MS = 25_000;

const { stop } = start();

for (const signal of ["SIGTERM", "SIGINT"]) {
    process.once(signal, () => {
        setTimeout(() => {
            logger.error({ timeoutMs: SHUTDOWN_TIMEOUT_MS }, "Shutdown timed out, exiting");
            process.exit(1);
        }, SHUTDOWN_TIMEOUT_MS).unref();

        stop(signal).then(
            () => process.exit(0),
            (error) => {
                logger.error({ err: error }, "Shutdown failed");
                process.exit(1);
            }
        );
    });
}
