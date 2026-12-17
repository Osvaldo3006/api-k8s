require("dotenv").config();
const { runMigrations } = require("./src/config/migrator");
const logger = require("./src/logger");

// Runs as a Kubernetes Job before each release: a non-zero exit fails the Job, which stops the sync.
runMigrations()
    .then((applied) => logger.info({ applied }, "Migrations applied"))
    .catch((error) => {
        logger.error({ err: error }, "Migrations failed");
        process.exitCode = 1;
    });
