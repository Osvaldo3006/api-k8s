const { getSequelize } = require("../config/database");
const logger = require("../logger");

// Liveness: the process answers. It doesn't touch the database, so an outage doesn't restart the pods.
const health = (req, res) => {
    res.status(200).send({ Status: 200, Message: "Server is up and running." });
};

// Readiness: the database answers. authenticate() runs a query on every call, because
// getSequelize() only checks the connection the first time. S3 is left out on purpose:
// without it, users and products still work, so the pods stay in the Service.
const ready = async (req, res) => {
    try {
        const sequelize = await getSequelize();
        await sequelize.authenticate();
        res.status(200).send({ Status: 200, Message: "Server is ready." });
    } catch (error) {
        logger.error({ reason: error.message }, "Readiness check failed");
        res.status(503).send({ Status: 503, Message: "Database unavailable." });
    }
};

module.exports = { health, ready };
