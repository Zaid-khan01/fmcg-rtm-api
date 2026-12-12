const orderService = require("../services/orderService");

exports.createOrder = async (req, res) => {
    try {
        const { sales_rep_id, outlet_id, items } = req.body;

        // Validate required fields
        if (!sales_rep_id || !outlet_id || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                error: "sales_rep_id, outlet_id and non-empty items array are required"
            });
        }

        // Validate each item
        for (const item of items) {
            if (
                !item.sku_code ||
                typeof item.sku_code !== "string" ||
                !Number.isInteger(item.qty) ||
                item.qty <= 0
            ) {
                return res.status(400).json({
                    error: "Each item must have a valid sku_code and positive integer qty"
                });
            }
        }

        const result = await orderService.createOrder(
            sales_rep_id,
            outlet_id,
            items
        );

        return res.status(201).json(result);

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            error: error.errorCode || "ORDER_FAILED",
            message: error.message || "Internal server error"
        });
    }
};
