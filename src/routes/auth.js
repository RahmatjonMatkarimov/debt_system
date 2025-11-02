const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { shopValidation, handleValidationErrors } = require('../utils/validation');

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new shop
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - owner
 *               - phone
 *               - email
 *               - smtp_app_password
 *               - username
 *               - password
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
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 */
router.post('/register', shopValidation, handleValidationErrors, authController.register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login to the system
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *               shop_id:
 *                 type: integer
 */
router.post('/login', authController.login);

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 */
router.get('/profile', authenticate, authController.getProfile);

module.exports = router;

