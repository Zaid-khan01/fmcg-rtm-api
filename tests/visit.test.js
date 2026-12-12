
require("dotenv").config();

const request = require("supertest");
const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../app");
const db = require("../src/config/db");

test("Store Check-in API", async (t) => {

    await t.test("should reject missing fields", async () => {
        const res = await request(app)
            .post("/api/v1/visits/check-in")
            .send({ sales_rep_id: "rep_1" });

        assert.equal(res.status, 400);
    });

    await t.test("should reject invalid coordinates", async () => {
        const res = await request(app)
            .post("/api/v1/visits/check-in")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                lat: 200,
                lng: 77.2090
            });

        assert.equal(res.status, 400);
    });

    await t.test("should reject check-in outside 500 meters", async () => {
        const res = await request(app)
            .post("/api/v1/visits/check-in")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                lat: 28.6300,
                lng: 77.2090
            });

        assert.equal(res.status, 400);
    });

    await t.test("should successfully check in within 500 meters", async () => {
        const res = await request(app)
            .post("/api/v1/visits/check-in")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                lat: 28.6139,
                lng: 77.2090
            });

        assert.equal(res.status, 201);
        assert.equal(res.body.message, "Check-in successful");
        assert.ok(res.body.visit_id);
    });

    await t.test("should reject unknown sales representative", async () => {
        const res = await request(app)
            .post("/api/v1/visits/check-in")
            .send({
                sales_rep_id: "unknown_rep",
                outlet_id: "out_1",
                lat: 28.6139,
                lng: 77.2090
            });

        assert.equal(res.status, 404);
    });

    await t.after(async () => {
        await db.end();
    });
});
