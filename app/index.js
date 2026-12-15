require("dotenv").config();
const { start } = require("./src/server");

// Kubernetes sends SIGTERM, then SIGKILL after terminationGracePeriodSeconds (30 by default).
const SHUTDOWN_TIMEOUT_MS = 25_000;

const { stop } = start();

for (const signal of ["SIGTERM", "SIGINT"]) {
    process.once(signal, () => {
        setTimeout(() => {
            console.error(`Shutdown took longer than ${SHUTDOWN_TIMEOUT_MS} ms, exiting`);
            process.exit(1);
        }, SHUTDOWN_TIMEOUT_MS).unref();

        stop(signal).then(
            () => process.exit(0),
            (error) => {
                console.error(error);
                process.exit(1);
            }
        );
    });
}
