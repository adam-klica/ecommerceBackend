const express = require('express');
const router = express.Router();
// internal
const brandController = require('../controller/brand.controller');
const verifyAdminToken = require('../middleware/verifyAdminToken');
const checkAdminAccess = require('../middleware/checkAdminAccess');
const checkProductAccess = require('../middleware/checkProductAccess');

// add Brand
router.post('/add', verifyAdminToken, checkProductAccess, brandController.addBrand);
// add All Brand
router.post('/add-all', verifyAdminToken, checkAdminAccess, brandController.addAllBrand);
// get Active Brands
router.get('/active',brandController.getActiveBrands);
// get all Brands
router.get('/all',brandController.getAllBrands);
// delete brand
router.delete('/delete/:id', verifyAdminToken, checkAdminAccess, brandController.deleteBrand);
// get single
router.get('/get/:id', brandController.getSingleBrand);
// delete product
router.patch('/edit/:id', verifyAdminToken, checkProductAccess, brandController.updateBrand);

module.exports = router;