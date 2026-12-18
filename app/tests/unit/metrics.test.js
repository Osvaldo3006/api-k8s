const { once } = require("node:events");
const request = require("supertest");

jest.mock("../../src/config/database");
const app = require("../../src/app");
const { registry, createMetricsServer } = require("../../src/metrics");

// The histogram's _count samples, one per label set, as "METHOD route status" strings.
async function countedRequests() {
    const { values } = await registry.getSingleMetric("http_request_duration_seconds").get();
    return values
        .filter((sample) => sample.metricName === "http_request_duration_seconds_count")
        .flatMap(({ labels, value }) => Array(value).fill(`${labels.method} ${labels.route} ${labels.status_code}`));
}

describe("HTTP metrics", () => {
    beforeEach(() => registry.resetMetrics());

    test("labels requests with the route template, not the raw URL", async () => {
        await request(app).get("/user/42");
        await request(app).get("/user/43");
        await request(app).put("/user");

        expect((await countedRequests()).sort()).toEqual([
            "GET /user/:userId 401",
            "GET /user/:userId 401",
            "PUT /user 405"
        ]);
    });

    test("labels requests that fail before routing as unmatched", async () => {
        await request(app).post("/user").set("Content-Type", "application/json").send("{not json");

        expect(await countedRequests()).toEqual(["POST unmatched 400"]);
    });

    test("doesn't time the probes", async () => {
        await request(app).get("/healthz");
        await request(app).get("/readyz");

        expect(await countedRequests()).toEqual([]);
    });
});

describe("metrics server", () => {
    let server;
    let baseUrl;

    beforeAll(async () => {
        server = createMetricsServer().listen(0);
        await once(server, "listening");
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    afterAll(() => new Promise((resolve) => server.close(resolve)));

    test("GET /metrics answers in the Prometheus text format, with process metrics", async () => {
        const res = await fetch(`${baseUrl}/metrics`);

        expect(res.status).toBe(200);
        expect(res.headers.get("content-type")).toMatch(/^text\/plain; version=0\.0\.4/);
        const body = await res.text();
        expect(body).toContain("# TYPE http_request_duration_seconds histogram");
        expect(body).toContain("process_cpu_seconds_total");
        expect(body).toContain("nodejs_eventloop_lag_seconds");
    });

    test("serves nothing but /metrics", async () => {
        expect((await fetch(`${baseUrl}/`)).status).toBe(404);
        expect((await fetch(`${baseUrl}/healthz`)).status).toBe(404);
    });

    test("answers 405 to other verbs on /metrics", async () => {
        const res = await fetch(`${baseUrl}/metrics`, { method: "POST" });

        expect(res.status).toBe(405);
        expect(res.headers.get("allow")).toBe("GET, HEAD");
    });
});
