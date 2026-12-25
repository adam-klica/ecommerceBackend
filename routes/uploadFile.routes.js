const express = require("express");
const { fileUpload } = require("../controller/upload.controller");
const uploader = require("../middleware/uploder");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

// routes
router.post("/single", verifyToken, uploader.single("file"), fileUpload);
router.post("/image", verifyToken, uploader.single("image"), fileUpload);

module.exports = router;
