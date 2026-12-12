
require("dotenv").config();

const request = require("supertest");
const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../app");
const db = require("../src/config/db");

test("Order Placement API", async (t) => {

    await t.test("should reject missing order fields", async () => {
        const res = await request(app)
            .post("/api/v1/orders")
            .send({ sales_rep_id: "rep_1" });

        assert.equal(res.status, 400);
    });

    await t.test("should reject empty items array", async () => {
        const res = await request(app)
            .post("/api/v1/orders")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                items: []
            });

        assert.equal(res.status, 400);
    });

    await t.test("should reject zero or negative quantity", async () => {
        const res = await request(app)
            .post("/api/v1/orders")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                items: [
                    { sku_code: "SKU001", qty: 0 }
                ]
            });

        assert.equal(res.status, 400);
    });

    await t.test("should reject invalid item structure", async () => {
        const res = await request(app)
            .post("/api/v1/orders")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                items: [
                    { sku_code: 123, qty: 2 }
                ]
            });

        assert.equal(res.status, 400);
    });

    await t.test("should reject invalid product SKU", async () => {
        const res = await request(app)
            .post("/api/v1/orders")
            .send({
                sales_rep_id: "rep_1",
                outlet_id: "out_1",
                items: [
                    { sku_code: "INVALID_SKU", qty: 2 }
                ]
            });

        assert.ok([400, 404].includes(res.status));
    });

    await t.after(async () => {
        await db.end();
    });
});
