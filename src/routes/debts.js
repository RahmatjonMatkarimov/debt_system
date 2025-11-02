const express = require('express');
const router = express.Router();
const debtController = require('../controllers/debtController');
const { authenticate } = require('../middleware/auth');
const { debtValidation, handleValidationErrors } = require('../utils/validation');

/**
 * @swagger
 * /api/debts:
 *   post:
 *     summary: Create or update debt (if customer has existing active debt, it will be updated)
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customer_id
 *               - amount
 *               - taken_at
 *               - due_at
 *             properties:
 *               customer_id:
 *                 type: integer
 *               amount:
 *                 type: number
 *               taken_at:
 *                 type: string
 *                 format: date
 *               due_at:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 */
router.post('/', authenticate, debtValidation, handleValidationErrors, debtController.createOrUpdateDebt);

/**
 * @swagger
 * /api/debts:
 *   get:
 *     summary: Get all debts for current shop
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, paid, overdue]
 *       - in: query
 *         name: customer_id
 *         schema:
 *           type: integer
 */
router.get('/', authenticate, debtController.getDebts);

/**
 * @swagger
 * /api/debts/{id}:
 *   get:
 *     summary: Get debt by ID
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 */
router.get('/:id', authenticate, debtController.getDebt);

/**
 * @swagger
 * /api/debts/{id}/status:
 *   put:
 *     summary: Update debt status
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, paid, overdue]
 */
router.put('/:id/status', authenticate, debtController.updateDebtStatus);

/**
 * @swagger
 * /api/debts/{id}:
 *   delete:
 *     summary: Delete debt
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 */
router.delete('/:id', authenticate, debtController.deleteDebt);

module.exports = router;

