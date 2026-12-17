const fs = require("node:fs");
const path = require("node:path");
const { Sequelize } = require("sequelize");
const logger = require("../logger");

const RDS_CA_BUNDLE = path.join(__dirname, "../../certs/rds-global-bundle.pem");

// In Kubernetes, DB_USERNAME and DB_PASSWORD come from a Secret synced from Vault by External Secrets.
function resolveCredentials() {
    if (process.env.DB_USERNAME && process.env.DB_PASSWORD !== undefined) {
        return { username: process.env.DB_USERNAME, password: process.env.DB_PASSWORD };
    }
    throw new Error("Database credentials not configured: set DB_USERNAME and DB_PASSWORD.");
}

// RDS and Aurora require TLS (require_secure_transport). In the local cluster the mesh encrypts
// traffic with mTLS and MySQL doesn't offer TLS itself, so it's opt-in.
function tlsOptions() {
    if (process.env.DB_TLS !== "true") {
        return {};
    }
    return { ssl: { ca: fs.readFileSync(RDS_CA_BUNDLE, "utf8"), rejectUnauthorized: true } };
}

function createSequelize({ username, password }) {
    return new Sequelize(process.env.DATABASE, username, password, {
        host: process.env.HOST,
        port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
        dialect: "mysql",
        dialectOptions: tlsOptions(),
        timezone: "+00:00",
        // Every query, including the readiness probe's, so only at debug.
        logging: (sql) => logger.debug({ sql }, "SQL query")
    });
}

let connection;

// The connection is opened on first use and shared by every request. A failed attempt is not
// cached, so the next request retries.
function getSequelize() {
    if (!connection) {
        connection = (async () => {
            const sequelize = createSequelize(resolveCredentials());
            await sequelize.authenticate();
            return sequelize;
        })().catch((error) => {
            connection = undefined;
            throw error;
        });
    }
    return connection;
}

// Closes the shared connection, if one was opened. Used on shutdown.
async function closeSequelize() {
    const pending = connection;
    connection = undefined;
    if (!pending) {
        return;
    }
    let sequelize;
    try {
        sequelize = await pending;
    } catch {
        return; // It never connected, so there is nothing to close.
    }
    await sequelize.close();
}

module.exports = { getSequelize, closeSequelize, createSequelize, resolveCredentials };
