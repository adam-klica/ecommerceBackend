const express = require("express");
const router = express.Router();
// internal
const uploader = require("../middleware/uploder");
const { cloudinaryController } = require("../controller/cloudinary.controller");
const multer = require("multer");
const verifyAdminToken = require("../middleware/verifyAdminToken");
const checkProductAccess = require("../middleware/checkProductAccess");

const upload = multer();
//add image
router.post(
  "/add-img",
  verifyAdminToken,
  checkProductAccess,
  upload.single("image"),
  cloudinaryController.saveImageCloudinary
);

//add image
router.post(
  "/add-multiple-img",
  verifyAdminToken,
  checkProductAccess,
  upload.array("images", 5),
  cloudinaryController.addMultipleImageCloudinary
);

//delete image
router.delete("/img-delete", verifyAdminToken, checkProductAccess, cloudinaryController.cloudinaryDeleteController);

module.exports = router;
