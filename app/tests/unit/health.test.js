const request = require("supertest");

jest.mock("../../src/config/database");
const { getSequelize } = require("../../src/config/database");
const app = require("../../src/app");
const logger = require("../../src/logger");

describe("health endpoints", () => {
    beforeEach(() => jest.resetAllMocks());

    test("GET /healthz answers 200 without touching the database", async () => {
        const res = await request(app).get("/healthz");
        expect(res.status).toBe(200);
        expect(getSequelize).not.toHaveBeenCalled();
    });

    test("GET /readyz answers 200 when the database answers", async () => {
        const authenticate = jest.fn().mockResolvedValue();
        getSequelize.mockResolvedValue({ authenticate });

        const res = await request(app).get("/readyz");

        expect(res.status).toBe(200);
        expect(authenticate).toHaveBeenCalledTimes(1);
    });

    test.each([
        ["the connection can't be opened", () => getSequelize.mockRejectedValue(new Error("connect ECONNREFUSED"))],
        ["an open connection stops answering", () => getSequelize.mockResolvedValue({
            authenticate: jest.fn().mockRejectedValue(new Error("Connection lost"))
        })]
    ])("GET /readyz answers 503 when %s", async (_, arrange) => {
        jest.spyOn(logger, "error");
        arrange();

        const res = await request(app).get("/readyz");

        expect(res.status).toBe(503);
        expect(logger.error).toHaveBeenCalled();
    });

    test("an unsupported verb on /readyz answers 405", async () => {
        const res = await request(app).post("/readyz");
        expect(res.status).toBe(405);
    });
});
