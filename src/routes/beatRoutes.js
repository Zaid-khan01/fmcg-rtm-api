
const express = require("express");
const router = express.Router();

const { getBeatPlan } = require("../controllers/beatController");

router.get("/reps/:repId/beat-plan", getBeatPlan);

module.exports = router;
