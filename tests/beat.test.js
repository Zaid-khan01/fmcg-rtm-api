require("dotenv").config();

const request = require("supertest");
const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../app");
const db = require("../src/config/db");

test("Beat Plan API", async (t) => {

    await t.test("should return 400 for missing date", async () => {
        const res = await request(app)
            .get("/api/v1/reps/rep_1/beat-plan");

        assert.equal(res.status, 400);
    });

    await t.test("should return 400 for invalid date", async () => {
        const res = await request(app)
            .get("/api/v1/reps/rep_1/beat-plan")
            .query({ date: "2026-02-30" });

        assert.equal(res.status, 400);
    });

    await t.test("should return 400 for incomplete coordinates", async () => {
        const res = await request(app)
            .get("/api/v1/reps/rep_1/beat-plan")
            .query({
                date: "2026-12-14",
                lat: 28.6139
            });

        assert.equal(res.status, 400);
    });

    await t.test("should return 400 for invalid coordinates", async () => {
        const res = await request(app)
            .get("/api/v1/reps/rep_1/beat-plan")
            .query({
                date: "2026-12-14",
                lat: 200,
                lng: 77.2090
            });

        assert.equal(res.status, 400);
    });

    await t.test("should return 200 for valid beat plan request", async () => {
        const res = await request(app)
            .get("/api/v1/reps/rep_1/beat-plan")
            .query({ date: "2026-12-14" });

        assert.equal(res.status, 200);
        assert.ok(res.body);
    });

    await t.after(async () => {
        await db.end();
    });
});
