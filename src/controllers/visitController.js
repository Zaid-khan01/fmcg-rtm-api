
const visitService = require("../services/visitService");

exports.checkIn = async (req, res) => {
    try {
        const { sales_rep_id, outlet_id, lat, lng } = req.body;

        // Validate required fields
        if (
            !sales_rep_id ||
            !outlet_id ||
            lat === undefined ||
            lng === undefined
        ) {
            return res.status(400).json({
                error: "sales_rep_id, outlet_id, lat and lng are required"
            });
        }

        // Validate coordinates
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

        const result = await visitService.checkIn(
            sales_rep_id,
            outlet_id,
            latitude,
            longitude
        );

        return res.status(201).json(result);

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            error: error.message || "Internal server error"
        });
    }
};
