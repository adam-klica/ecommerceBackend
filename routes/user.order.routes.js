const express = require("express");
const router = express.Router();
const userOrderController = require("../controller/user.order.controller");
const verifyToken = require("../middleware/verifyToken");
const verifyAdminToken = require("../middleware/verifyAdminToken");
const checkProductAccess = require("../middleware/checkProductAccess");

// get dashboard amount
router.get("/dashboard-amount", verifyAdminToken, checkProductAccess, userOrderController.getDashboardAmount);

// get sales-report
router.get("/sales-report", verifyAdminToken, checkProductAccess, userOrderController.getSalesReport);

// get sales-report
router.get("/most-selling-category", verifyAdminToken, checkProductAccess, userOrderController.mostSellingCategory);

// get sales-report
router.get(
  "/dashboard-recent-order",
  verifyAdminToken,
  checkProductAccess,
  userOrderController.getDashboardRecentOrder
);

// public routes (no auth required - for guest checkout)
router.get("/public/:id/pdf", userOrderController.exportOrderPdfPublic);
router.get("/public/:id", userOrderController.getOrderByIdPublic);

//get a order by id (authenticated)
router.get("/:id/pdf", verifyToken, userOrderController.exportUserOrderPdf);
router.get("/:id", verifyToken, userOrderController.getOrderById);

//get all order by a user
router.get("/", verifyToken, userOrderController.getOrderByUser);

module.exports = router;
