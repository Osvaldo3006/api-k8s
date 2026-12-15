const { createSequelize, resolveCredentials, closeSequelize } = require("../../src/config/database");
const { appUserCredentials } = require("../../src/config/migrator");

const credentials = { username: "app", password: "secret" };

// Restores the variables a test changes, so tests don't leak environment into each other.
function withEnv(names) {
    const saved = {};
    beforeEach(() => names.forEach((name) => { saved[name] = process.env[name]; delete process.env[name]; }));
    afterEach(() => names.forEach((name) => {
        if (saved[name] === undefined) {
            delete process.env[name];
        } else {
            process.env[name] = saved[name];
        }
    }));
}

describe("createSequelize", () => {
    withEnv(["DB_TLS"]);

    test("connects without TLS by default", () => {
        const sequelize = createSequelize(credentials);
        expect(sequelize.options.dialectOptions.ssl).toBeUndefined();
    });

    test("verifies the server against the RDS CA bundle when DB_TLS is true", () => {
        process.env.DB_TLS = "true";
        const { ssl } = createSequelize(credentials).options.dialectOptions;
        expect(ssl.rejectUnauthorized).toBe(true);
        expect(ssl.ca).toContain("-----BEGIN CERTIFICATE-----");
    });
});

describe("resolveCredentials", () => {
    withEnv(["DB_USERNAME", "DB_PASSWORD"]);

    test("reads DB_USERNAME and DB_PASSWORD", () => {
        process.env.DB_USERNAME = "app";
        process.env.DB_PASSWORD = "secret";
        expect(resolveCredentials()).toEqual(credentials);
    });

    test("accepts an empty password, as local MySQL servers often use", () => {
        process.env.DB_USERNAME = "root";
        process.env.DB_PASSWORD = "";
        expect(resolveCredentials()).toEqual({ username: "root", password: "" });
    });

    test("fails when the credentials are missing", () => {
        expect(() => resolveCredentials()).toThrow(/DB_USERNAME and DB_PASSWORD/);
    });
});

describe("appUserCredentials", () => {
    withEnv(["APP_DB_USERNAME", "APP_DB_PASSWORD"]);

    test("is null when neither variable is set, so no user is created", () => {
        expect(appUserCredentials()).toBeNull();
    });

    test("reads both variables", () => {
        process.env.APP_DB_USERNAME = "webapp_user";
        process.env.APP_DB_PASSWORD = "secret";
        expect(appUserCredentials()).toEqual({ username: "webapp_user", password: "secret" });
    });

    test("fails when only one is set", () => {
        process.env.APP_DB_USERNAME = "webapp_user";
        expect(() => appUserCredentials()).toThrow(/both/);
    });
});

describe("closeSequelize", () => {
    test("does nothing when no connection was opened", async () => {
        await expect(closeSequelize()).resolves.toBeUndefined();
    });
});
