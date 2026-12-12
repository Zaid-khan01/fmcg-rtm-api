create database if not exists fmcg_rtm;
use fmcg_rtm;

-- distributors table
create table distributors (
    id varchar(36) primary key,
    name varchar(100) not null,
    region_code varchar(20) not null
);

-- sales reps
create table sales_reps (
    id varchar(36) primary key,
    name varchar(100) not null,
    phone varchar(15) not null,
    distributor_id varchar(36) not null,
    foreign key (distributor_id) references distributors(id)
);

-- beats
create table beats (
    id varchar(36) primary key,
    name varchar(100) not null,
    sales_rep_id varchar(36) not null,
    day_of_week varchar(10) not null,
    foreign key (sales_rep_id) references sales_reps(id),
    unique (sales_rep_id, day_of_week)
);

-- outlets
create table outlets (
    id varchar(36) primary key,
    name varchar(100) not null,
    beat_id varchar(36) not null,
    lat decimal(10, 7) not null,
    lng decimal(10, 7) not null,
    credit_limit decimal(12, 2) not null default 10000,
    current_due decimal(12, 2) not null default 0,
    foreign key (beat_id) references beats(id)
);

-- products
create table products (
    id varchar(36) primary key,
    sku_code varchar(50) not null unique,
    name varchar(100) not null,
    unit_price decimal(10, 2) not null,
    stock_qty int not null default 0,
    distributor_id varchar(36) not null,
    foreign key (distributor_id) references distributors(id)
);

-- visits
create table visits (
    id varchar(36) primary key,
    sales_rep_id varchar(36) not null,
    outlet_id varchar(36) not null,
    lat decimal(10, 7) not null,
    lng decimal(10, 7) not null,
    distance_meters decimal(10, 2) not null,
    checked_in_at datetime not null default current_timestamp,
    foreign key (sales_rep_id) references sales_reps(id),
    foreign key (outlet_id) references outlets(id),
    index idx_visit_rep_outlet_date (sales_rep_id, outlet_id, checked_in_at)
);

-- orders
create table orders (
    id varchar(36) primary key,
    outlet_id varchar(36) not null,
    sales_rep_id varchar(36) not null,
    status enum('confirmed', 'rejected') not null,
    total_amount decimal(12, 2) not null,
    created_at datetime not null default current_timestamp,
    foreign key (outlet_id) references outlets(id),
    foreign key (sales_rep_id) references sales_reps(id)
);

-- order items
create table order_items (
    id varchar(36) primary key,
    order_id varchar(36) not null,
    sku_code varchar(50) not null,
    qty int not null,
    unit_price decimal(10, 2) not null,
    foreign key (order_id) references orders(id),
    foreign key (sku_code) references products(sku_code)
);
