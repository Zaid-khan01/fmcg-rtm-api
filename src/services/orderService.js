const db = require('../config/db');
const { randomUUID } = require('crypto');

class OrderService {
    async createOrder(salesRepId, outletId, items) {
        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            // check outlet and lock row
            const [outlets] = await conn.query(
                `select id, credit_limit, current_due
                 from outlets
                 where id = ?
                 for update`,
                [outletId]
            );

            if (outlets.length === 0) {
                const err = new Error('Outlet not found');
                err.statusCode = 404;
                throw err;
            }

            const outlet = outlets[0];

            // verify rep checked in today
            const [visits] = await conn.query(
                `select id
                 from visits
                 where sales_rep_id = ?
                 and outlet_id = ?
                 and checked_in_at >= curdate()
                 and checked_in_at < curdate() + interval 1 day
                 limit 1`,
                [salesRepId, outletId]
            );

            if (visits.length === 0) {
                const err = new Error('Sales representative must check in before placing an order');
                err.statusCode = 400;
                err.errorCode = 'CHECK_IN_REQUIRED';
                throw err;
            }

            // group duplicate skus
            const quantities = {};
            for (const item of items) {
                quantities[item.sku_code] = (quantities[item.sku_code] || 0) + item.qty;
            }

            const skuCodes = Object.keys(quantities);
            const placeholders = skuCodes.map(() => '?').join(',');

            // fetch and lock products
            const [products] = await conn.query(
                `select sku_code, name, unit_price, stock_qty
                 from products
                 where sku_code in (${placeholders})
                 order by sku_code
                 for update`,
                skuCodes
            );

            if (products.length !== skuCodes.length) {
                const err = new Error('One or more products were not found');
                err.statusCode = 400;
                err.errorCode = 'INVALID_SKU';
                throw err;
            }

            // validate stock and calculate total
            let totalAmount = 0;

            for (const product of products) {
                const requestedQty = quantities[product.sku_code];

                if (requestedQty > product.stock_qty) {
                    const err = new Error(`Insufficient stock for ${product.sku_code}`);
                    err.statusCode = 400;
                    err.errorCode = 'INSUFFICIENT_STOCK';
                    throw err;
                }

                totalAmount += requestedQty * Number(product.unit_price);
            }

            totalAmount = Number(totalAmount.toFixed(2));

            // check credit limit
            const currentDue = Number(outlet.current_due);
            const creditLimit = Number(outlet.credit_limit);

            if (currentDue + totalAmount > creditLimit) {
                const err = new Error(
                    `Order total (${totalAmount}) plus current due (${currentDue}) exceeds outlet credit limit (${creditLimit})`
                );
                err.statusCode = 400;
                err.errorCode = 'CREDIT_LIMIT_EXCEEDED';
                throw err;
            }

            // insert order
            const orderId = randomUUID();

            await conn.query(
                `insert into orders (id, outlet_id, sales_rep_id, status, total_amount)
                 values (?, ?, ?, 'confirmed', ?)`,
                [orderId, outletId, salesRepId, totalAmount]
            );

            // insert order items and update stock
            for (const product of products) {
                const qty = quantities[product.sku_code];
                const itemId = randomUUID();

                await conn.query(
                    `insert into order_items (id, order_id, sku_code, qty, unit_price)
                     values (?, ?, ?, ?, ?)`,
                    [itemId, orderId, product.sku_code, qty, product.unit_price]
                );

                await conn.query(
                    `update products
                     set stock_qty = stock_qty - ?
                     where sku_code = ?`,
                    [qty, product.sku_code]
                );
            }

            // update outlet due
            await conn.query(
                `update outlets
                 set current_due = current_due + ?
                 where id = ?`,
                [totalAmount, outletId]
            );

            await conn.commit();

            return {
                order_id: orderId,
                outlet_id: outletId,
                sales_rep_id: salesRepId,
                status: 'confirmed',
                total_amount: totalAmount,
                items: products.map(product => ({
                    sku_code: product.sku_code,
                    name: product.name,
                    qty: quantities[product.sku_code],
                    unit_price: Number(product.unit_price)
                })),
                message: 'Order placed successfully'
            };

        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    }
}

module.exports = new OrderService();
