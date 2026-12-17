const path = require("path");
const { Umzug, SequelizeStorage } = require("umzug");
const { createSequelize, resolveCredentials } = require("./database");
const logger = require("../logger");

const SAFE_IDENTIFIER = /^[A-Za-z0-9_]+$/;

// Creates the API's database user with data-only privileges. Idempotent, so it also applies password changes.
async function provisionAppUser(sequelize, databaseName, { username, password }) {
    if (!SAFE_IDENTIFIER.test(username) || !SAFE_IDENTIFIER.test(databaseName)) {
        throw new Error("Database user and database name may only contain letters, digits and underscores.");
    }
    // Sequelize can't bind a name followed by "@", so the validated username is inlined.
    // logging: false keeps the password out of the logs.
    const account = `'${username}'@'%'`;
    const options = { replacements: { password }, logging: false };
    await sequelize.query(`CREATE USER IF NOT EXISTS ${account} IDENTIFIED BY :password`, options);
    await sequelize.query(`ALTER USER ${account} IDENTIFIED BY :password`, options);
    await sequelize.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON \`${databaseName}\`.* TO ${account}`, options);
}

function createUmzug(sequelize) {
    return new Umzug({
        migrations: { glob: ["*.js", { cwd: path.join(__dirname, "../../migrations") }] },
        context: sequelize.getQueryInterface(),
        storage: new SequelizeStorage({ sequelize }),
        logger
    });
}

// The API's database user, from APP_DB_USERNAME and APP_DB_PASSWORD. Both or neither must be set.
function appUserCredentials() {
    const { APP_DB_USERNAME: username, APP_DB_PASSWORD: password } = process.env;
    if (!username && !password) {
        return null;
    }
    if (!username || !password) {
        throw new Error("Set both APP_DB_USERNAME and APP_DB_PASSWORD, or neither.");
    }
    return { username, password };
}

// Runs with the admin credentials (DB_USERNAME/DB_PASSWORD), which the API's own pods never get.
async function runMigrations() {
    const appUser = appUserCredentials();
    const sequelize = createSequelize(resolveCredentials());
    try {
        const applied = await createUmzug(sequelize).up();
        if (appUser) {
            await provisionAppUser(sequelize, process.env.DATABASE, appUser);
        }
        return applied.map((migration) => migration.name);
    } finally {
        await sequelize.close();
    }
}

module.exports = { runMigrations, provisionAppUser, appUserCredentials };
