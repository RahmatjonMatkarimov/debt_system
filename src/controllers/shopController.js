const pool = require('../database/connection');

const getShop = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, owner, phone, email, created_at, updated_at FROM shops WHERE id = $1',
      [req.shopId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found',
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

const updateShop = async (req, res, next) => {
  try {
    const { name, owner, phone, email, smtp_app_password } = req.body;

    const updateFields = [];
    const values = [];
    let paramIndex = 1;

    if (name) {
      updateFields.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (owner) {
      updateFields.push(`owner = $${paramIndex++}`);
      values.push(owner);
    }
    if (phone) {
      updateFields.push(`phone = $${paramIndex++}`);
      values.push(phone);
    }
    if (email) {
      updateFields.push(`email = $${paramIndex++}`);
      values.push(email);
    }
    if (smtp_app_password) {
      updateFields.push(`smtp_app_password = $${paramIndex++}`);
      values.push(smtp_app_password);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update',
      });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.shopId);

    const result = await pool.query(
      `UPDATE shops SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING id, name, owner, phone, email, updated_at`,
      values
    );

    res.json({
      success: true,
      message: 'Shop updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }
    next(error);
  }
};

module.exports = {
  getShop,
  updateShop,
};

