const express = require("express");
const router = express.Router();
const verifyAdminToken = require("../middleware/verifyAdminToken");
const checkAdminAccess = require("../middleware/checkAdminAccess");
const { addReview, deleteReviews} = require("../controller/review.controller");

// add a review
router.post("/add", addReview);
// delete reviews
router.delete("/delete/:id", verifyAdminToken, checkAdminAccess, deleteReviews);

module.exports = router;
