const express = require("express");
const {
  addOrder,
  getOrders,
  updateOrderStatus,
  getSingleOrder,
  exportOrderPdf,
  updateOrderAdmin,
} = require("../controller/order.controller");
const verifyAdminToken = require("../middleware/verifyAdminToken");

// router
const router = express.Router();

// static routes first (before parameterized /:id)
// save Order (no payment needed - all products are free)
router.post("/saveOrder", addOrder);
// get orders
router.get("/orders", verifyAdminToken, getOrders);
// update status (legacy)
router.patch("/update-status/:id", verifyAdminToken, updateOrderStatus);
// parameterized routes
// export order invoice PDF
router.get("/:id/pdf", verifyAdminToken, exportOrderPdf);
// single order
router.get("/:id", verifyAdminToken, getSingleOrder);
// unified order update (status/tracking/notes)
router.patch("/:id", verifyAdminToken, updateOrderAdmin);

module.exports = router;
