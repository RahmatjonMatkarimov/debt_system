const pool = require('../database/connection');

const createOrUpdateDebt = async (req, res, next) => {
  try {
    const { customer_id, amount, taken_at, due_at, notes } = req.body;

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Check if customer exists and belongs to shop
      const customerCheck = await client.query(
        'SELECT id FROM customers WHERE id = $1 AND shop_id = $2',
        [customer_id, req.shopId]
      );

      if (customerCheck.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Customer not found',
        });
      }

      // Check if customer has existing active debt
      const existingDebt = await client.query(
        `SELECT id FROM debts 
         WHERE customer_id = $1 AND shop_id = $2 AND status = 'active'`,
        [customer_id, req.shopId]
      );

      let debtId;
      let isUpdate = false;

      if (existingDebt.rows.length > 0) {
        // Update existing debt
        isUpdate = true;
        debtId = existingDebt.rows[0].id;

        await client.query(
          `UPDATE debts 
           SET amount = $1, taken_at = $2, due_at = $3, notes = $4, 
               updated_at = CURRENT_TIMESTAMP, status = 'active'
           WHERE id = $5`,
          [amount, taken_at, due_at, notes || null, debtId]
        );
      } else {
        // Create new debt
        const result = await client.query(
          `INSERT INTO debts (customer_id, shop_id, amount, taken_at, due_at, notes, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'active')
           RETURNING id`,
          [customer_id, req.shopId, amount, taken_at, due_at, notes || null]
        );
        debtId = result.rows[0].id;
      }

      // Get full debt information
      const debtResult = await client.query(
        `SELECT d.id, d.customer_id, d.amount, d.taken_at, d.due_at, d.status, d.notes,
                d.created_at, d.updated_at,
                c.name as customer_name, c.phone as customer_phone, c.email as customer_email
         FROM debts d
         JOIN customers c ON d.customer_id = c.id
         WHERE d.id = $1`,
        [debtId]
      );

      await client.query('COMMIT');

      res.status(isUpdate ? 200 : 201).json({
        success: true,
        message: isUpdate ? 'Debt updated successfully' : 'Debt created successfully',
        data: debtResult.rows[0],
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
};

const getDebts = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, status, customer_id } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT d.id, d.customer_id, d.amount, d.taken_at, d.due_at, d.status, d.notes,
             d.created_at, d.updated_at,
             c.name as customer_name, c.phone as customer_phone, c.email as customer_email
      FROM debts d
      JOIN customers c ON d.customer_id = c.id
      WHERE d.shop_id = $1
    `;
    const params = [req.shopId];
    let paramIndex = 2;

    if (status) {
      query += ` AND d.status = $${paramIndex++}`;
      params.push(status);
    }

    if (customer_id) {
      query += ` AND d.customer_id = $${paramIndex++}`;
      params.push(customer_id);
    }

    query += ` ORDER BY d.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM debts WHERE shop_id = $1';
    const countParams = [req.shopId];

    if (status) {
      countQuery += ` AND status = $2`;
      countParams.push(status);
    }

    if (customer_id) {
      countQuery += status ? ` AND customer_id = $3` : ` AND customer_id = $2`;
      countParams.push(customer_id);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getDebt = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT d.id, d.customer_id, d.amount, d.taken_at, d.due_at, d.status, d.notes,
              d.created_at, d.updated_at,
              c.name as customer_name, c.phone as customer_phone, c.email as customer_email
       FROM debts d
       JOIN customers c ON d.customer_id = c.id
       WHERE d.id = $1 AND d.shop_id = $2`,
      [id, req.shopId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Debt not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const updateDebtStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'paid', 'overdue'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: active, paid, overdue',
      });
    }

    const result = await pool.query(
      `UPDATE debts 
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND shop_id = $3
       RETURNING id, status`,
      [status, id, req.shopId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Debt not found',
      });
    }

    res.json({
      success: true,
      message: 'Debt status updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const deleteDebt = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM debts WHERE id = $1 AND shop_id = $2 RETURNING id',
      [id, req.shopId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Debt not found',
      });
    }

    res.json({
      success: true,
      message: 'Debt deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// Function to check and update overdue debts (can be called by a cron job)
const updateOverdueDebts = async () => {
  try {
    const result = await pool.query(
      `UPDATE debts 
       SET status = 'overdue', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'active' AND due_at < CURRENT_TIMESTAMP
       RETURNING id`
    );
    console.log(`Updated ${result.rows.length} debts to overdue status`);
    return result.rows.length;
  } catch (error) {
    console.error('Error updating overdue debts:', error);
    throw error;
  }
};

module.exports = {
  createOrUpdateDebt,
  getDebts,
  getDebt,
  updateDebtStatus,
  deleteDebt,
  updateOverdueDebts,
};

