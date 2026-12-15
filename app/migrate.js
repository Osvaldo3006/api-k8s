require("dotenv").config();
const { runMigrations } = require("./src/config/migrator");

// Runs as a Kubernetes Job before each release: a non-zero exit fails the Job, which stops the sync.
runMigrations()
    .then((applied) => console.log("Migrations applied:", applied))
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
