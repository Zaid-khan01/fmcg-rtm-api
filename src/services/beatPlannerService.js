
const db = require("../config/db");
const calculateDistance = require("../utils/distance");

class BeatPlannerService {
    async getBeatPlan(repId, date, lat, lng) {
        // Check whether sales representative exists
        const [reps] = await db.query(
            "SELECT id FROM sales_reps WHERE id = ?",
            [repId]
        );

        if (reps.length === 0) {
            const error = new Error("Sales representative not found");
            error.statusCode = 404;
            throw error;
        }

        // Calculate weekday from requested date
        const day = new Date(`${date}T00:00:00`).getDay();

        const days = [
            "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY",
            "THURSDAY", "FRIDAY", "SATURDAY"
        ];

        const dayOfWeek = days[day];

        // Find beat assigned to this rep on this day
        const [beats] = await db.query(
            `SELECT id, name
             FROM beats
             WHERE sales_rep_id = ?
             AND UPPER(day_of_week) = ?`,
            [repId, dayOfWeek]
        );

        // No beat scheduled
        if (beats.length === 0) {
            return {
                date,
                day_of_week: dayOfWeek,
                beat: null
            };
        }

        const beat = beats[0];

        // Fetch outlets and check whether each was visited on this date
        const [outlets] = await db.query(
            `SELECT
                o.id,
                o.name,
                o.lat,
                o.lng,
                o.credit_limit,
                o.current_due,
                EXISTS (
                    SELECT 1
                    FROM visits v
                    WHERE v.outlet_id = o.id
                    AND v.sales_rep_id = ?
                    AND v.checked_in_at >= ?
                    AND v.checked_in_at < DATE_ADD(?, INTERVAL 1 DAY)
                ) AS visited_today
             FROM outlets o
             WHERE o.beat_id = ?`,
            [repId, date, date, beat.id]
        );

        // Calculate distances if starting coordinates are provided
        const hasLocation = lat !== undefined && lng !== undefined;

        const result = outlets.map(outlet => {
            let distance = null;

            if (hasLocation) {
                distance = calculateDistance(
                    Number(lat),
                    Number(lng),
                    Number(outlet.lat),
                    Number(outlet.lng)
                );
            }

            return {
                ...outlet,
                lat: Number(outlet.lat),
                lng: Number(outlet.lng),
                credit_limit: Number(outlet.credit_limit),
                current_due: Number(outlet.current_due),
                distance_from_rep_meters:
                    distance === null ? null : Number(distance.toFixed(2)),
                visited_today: Boolean(outlet.visited_today)
            };
        });

        // Nearest outlet first
        if (hasLocation) {
            result.sort(
                (a, b) =>
                    a.distance_from_rep_meters -
                    b.distance_from_rep_meters
            );
        }

        return {
            date,
            day_of_week: dayOfWeek,
            beat: {
                id: beat.id,
                name: beat.name,
                outlets: result
            }
        };
    }
}

module.exports = new BeatPlannerService();
