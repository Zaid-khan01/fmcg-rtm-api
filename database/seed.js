require('dotenv').config();
const db = require('../src/config/db');

async function seedDatabase() {
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        // clear old data first
        await conn.query('delete from order_items');
        await conn.query('delete from orders');
        await conn.query('delete from visits');
        await conn.query('delete from outlets');
        await conn.query('delete from beats');
        await conn.query('delete from products');
        await conn.query('delete from sales_reps');
        await conn.query('delete from distributors');

        // distributors
        await conn.query(
            `insert into distributors (id, name, region_code)
             values ('dist_1', 'ABC Distributors', 'DEL-NCR')`
        );

        // sales reps
        await conn.query(
            `insert into sales_reps (id, name, phone, distributor_id)
             values
             ('rep_1', 'Rahul Sharma', '9876543210', 'dist_1'),
             ('rep_2', 'Aman Verma', '9876543211', 'dist_1')`
        );

        // beats
        await conn.query(
            `insert into beats (id, name, sales_rep_id, day_of_week)
             values
             ('beat_1', 'North Delhi Beat', 'rep_1', 'Monday'),
             ('beat_2', 'South Delhi Beat', 'rep_2', 'Tuesday')`
        );

        // outlets
        await conn.query(
            `insert into outlets (id, name, beat_id, lat, lng, credit_limit, current_due)
             values
             ('out_1', 'Sharma General Store', 'beat_1', 28.6139, 77.2090, 10000, 1000),
             ('out_2', 'Gupta Kirana Store', 'beat_1', 28.6200, 77.2150, 12000, 2000),
             ('out_3', 'City Mart', 'beat_1', 28.6250, 77.2200, 15000, 0),
             ('out_4', 'Verma Stores', 'beat_2', 28.5355, 77.3910, 10000, 500),
             ('out_5', 'Daily Needs Shop', 'beat_2', 28.5400, 77.3950, 12000, 1500)`
        );

        // products
        await conn.query(
            `insert into products (id, sku_code, name, unit_price, stock_qty, distributor_id)
             values
             ('prod_1', 'SKU001', 'Biscuit Pack', 20.00, 100, 'dist_1'),
             ('prod_2', 'SKU002', 'Chips Packet', 10.00, 200, 'dist_1'),
             ('prod_3', 'SKU003', 'Cold Drink', 40.00, 80, 'dist_1'),
             ('prod_4', 'SKU004', 'Chocolate Bar', 30.00, 150, 'dist_1'),
             ('prod_5', 'SKU005', 'Juice Pack', 25.00, 120, 'dist_1')`
        );

        await conn.commit();
        console.log('Seed data inserted successfully!');

    } catch (err) {
        await conn.rollback();
        console.error('Seeding failed:', err.message);
    } finally {
        conn.release();
        await db.end();
    }
}

seedDatabase();
