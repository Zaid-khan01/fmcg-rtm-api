
const db = require("../config/db");
const calculateDistance = require("../utils/distance");
const { randomUUID } = require("crypto");

class VisitService {
    async checkIn(salesRepId, outletId, lat, lng) {
        // Check whether sales representative exists
        const [reps] = await db.query(
            "SELECT id FROM sales_reps WHERE id = ?",
            [salesRepId]
        );

        if (reps.length === 0) {
            const error = new Error("Sales representative not found");
            error.statusCode = 404;
            throw error;
        }

        // Get registered outlet location
        const [outlets] = await db.query(
            "SELECT id, name, lat, lng FROM outlets WHERE id = ?",
            [outletId]
        );

        if (outlets.length === 0) {
            const error = new Error("Outlet not found");
            error.statusCode = 404;
            throw error;
        }

        const outlet = outlets[0];

        // Calculate distance between submitted and registered location
        const distance = calculateDistance(
            lat,
            lng,
            Number(outlet.lat),
            Number(outlet.lng)
        );

        // Reject if distance is greater than 500 meters
        if (distance > 500) {
            const error = new Error(
                `Check-in rejected. You are ${distance.toFixed(2)} meters away. Maximum allowed distance is 500 meters.`
            );
            error.statusCode = 400;
            throw error;
        }

        // Save successful visit
        const visitId = randomUUID();

        await db.query(
            `INSERT INTO visits
             (id, sales_rep_id, outlet_id, lat, lng, distance_meters)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [visitId, salesRepId, outletId, lat, lng, distance.toFixed(2)]
        );

        return {
            visit_id: visitId,
            sales_rep_id: salesRepId,
            outlet_id: outletId,
            outlet_name: outlet.name,
            distance_meters: Number(distance.toFixed(2)),
            message: "Check-in successful"
        };
    }
}

module.exports = new VisitService();
