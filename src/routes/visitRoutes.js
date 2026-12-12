
const express = require("express");
const router = express.Router();

const { checkIn } = require("../controllers/visitController");

router.post("/visits/check-in", checkIn);

module.exports = router;
