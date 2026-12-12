
const calculateDistance = require("./distance");

const distance = calculateDistance(
    28.6139, 77.2090,
    28.6200, 77.2150
);

console.log("Distance:", distance.toFixed(2), "meters");
