
const beatPlannerService = require("../services/beatPlannerService");

exports.getBeatPlan = async (req, res) => {
    try {
        const { repId } = req.params;
        const { date, lat, lng } = req.query;

        // Date is required
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                error: "Please provide date in YYYY-MM-DD format"
            });
        }

        // Check that date is a real calendar date
        const parsedDate = new Date(`${date}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                error: "Invalid date"
            });
        }

        // Both coordinates must be provided together
        if ((lat === undefined) !== (lng === undefined)) {
            return res.status(400).json({
                error: "Both lat and lng must be provided together"
            });
        }

        // Validate coordinates
        if (lat !== undefined) {
            const latitude = Number(lat);
            const longitude = Number(lng);

            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 || latitude > 90 ||
                longitude < -180 || longitude > 180
            ) {
                return res.status(400).json({
                    error: "Invalid latitude or longitude"
                });
            }
        }

        const result = await beatPlannerService.getBeatPlan(
            repId,
            date,
            lat,
            lng
        );

        return res.status(200).json(result);

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            error: error.message || "Internal server error"
        });
    }
};
