const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { authenticate } = require('../middleware/auth');

/**
 * @swagger
 * /api/shops:
 *   get:
 *     summary: Get current shop information
 *     tags: [Shops]
 *     security:
 *       - bearerAuth: []
 */
router.get('/', authenticate, shopController.getShop);

/**
 * @swagger
 * /api/shops:
 *   put:
 *     summary: Update shop information
 *     tags: [Shops]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               owner:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               smtp_app_password:
 *                 type: string
 */
router.put('/', authenticate, shopController.updateShop);

module.exports = router;

