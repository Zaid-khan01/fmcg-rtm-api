const express = require("express");
const cors = require("cors");

const app = express();

const beatRoutes = require("./src/routes/beatRoutes");
const visitRoutes = require("./src/routes/visitRoutes");
const orderRoutes = require("./src/routes/orderRoutes");

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "FMCG RTM API is running"
    });
});

app.use("/api/v1", beatRoutes);
app.use("/api/v1", visitRoutes);
app.use("/api/v1", orderRoutes);

module.exports = app;
