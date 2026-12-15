const { once } = require("node:events");

jest.mock("../../src/config/database");
const { closeSequelize } = require("../../src/config/database");
const { start } = require("../../src/server");

describe("server", () => {
    beforeEach(() => {
        jest.resetAllMocks();
        jest.spyOn(console, "log").mockImplementation(() => {});
    });
    afterEach(() => jest.restoreAllMocks());

    test("serves requests until stopped, then closes the database connection once", async () => {
        const { server, stop } = start({ port: 0 });
        await once(server, "listening");
        const url = `http://127.0.0.1:${server.address().port}/healthz`;

        expect((await fetch(url)).status).toBe(200);

        const first = stop("SIGTERM");
        expect(stop("SIGTERM")).toBe(first);
        await first;

        expect(server.listening).toBe(false);
        expect(closeSequelize).toHaveBeenCalledTimes(1);
        await expect(fetch(url)).rejects.toThrow();
    });

    test("finishes a request that is in flight when the shutdown starts", async () => {
        const { server, stop } = start({ port: 0 });
        await once(server, "listening");

        // Start shutting down as soon as the request reaches the server, before Express answers it.
        server.prependOnceListener("request", () => stop("SIGTERM"));
        const response = await fetch(`http://127.0.0.1:${server.address().port}/healthz`);

        expect(response.status).toBe(200);
        await stop();
        expect(server.listening).toBe(false);
    });
});
