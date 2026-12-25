const express = require('express');
const router = express.Router();
// internal
const categoryController = require('../controller/category.controller');
const verifyAdminToken = require('../middleware/verifyAdminToken');
const checkAdminAccess = require('../middleware/checkAdminAccess');
const checkProductAccess = require('../middleware/checkProductAccess');

// get
router.get('/get/:id', categoryController.getSingleCategory);
// add
router.post('/add', verifyAdminToken, checkProductAccess, categoryController.addCategory);
// add All Category
router.post('/add-all', verifyAdminToken, checkAdminAccess, categoryController.addAllCategory);
// get all Category
router.get('/all', categoryController.getAllCategory);
// get Product Type Category
router.get('/show/:type', categoryController.getProductTypeCategory);
// get Show Category
router.get('/show', categoryController.getShowCategory);
// delete category
router.delete('/delete/:id', verifyAdminToken, checkAdminAccess, categoryController.deleteCategory);
// delete product
router.patch('/edit/:id', verifyAdminToken, checkProductAccess, categoryController.updateCategory);

module.exports = router;