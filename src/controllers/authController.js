const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../database/connection');

const register = async (req, res, next) => {
  try {
    const { name, owner, phone, email, smtp_app_password, username, password } = req.body;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Create shop
      const shopResult = await client.query(
        `INSERT INTO shops (name, owner, phone, email, smtp_app_password)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, owner, phone, email, created_at`,
        [name, owner, phone, email, smtp_app_password]
      );

      const shop = shopResult.rows[0];

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (shop_id, username, password_hash, email, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, username, email, role`,
        [shop.id, username, passwordHash, email, 'owner']
      );

      const user = userResult.rows[0];

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, shopId: shop.id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      await client.query('COMMIT');

      res.status(201).json({
        success: true,
        message: 'Shop registered successfully',
        data: {
          token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
          },
          shop: {
            id: shop.id,
            name: shop.name,
            owner: shop.owner,
            phone: shop.phone,
            email: shop.email,
          },
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({
        success: false,
        message: 'Email or username already exists',
      });
    }
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { username, password, shop_id } = req.body;

    // Find user
    const userResult = await pool.query(
      `SELECT u.id, u.shop_id, u.username, u.password_hash, u.email, u.role,
              s.name as shop_name, s.owner, s.phone, s.email as shop_email
       FROM users u
       JOIN shops s ON u.shop_id = s.id
       WHERE u.username = $1 ${shop_id ? 'AND u.shop_id = $2' : ''}`,
      shop_id ? [username, shop_id] : [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    const user = userResult.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, shopId: user.shop_id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
        shop: {
          id: user.shop_id,
          name: user.shop_name,
          owner: user.owner,
          phone: user.phone,
          email: user.shop_email,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const shopResult = await pool.query(
      `SELECT s.id, s.name, s.owner, s.phone, s.email, s.created_at,
              u.id as user_id, u.username, u.email as user_email, u.role
       FROM shops s
       JOIN users u ON s.id = u.shop_id
       WHERE s.id = $1 AND u.id = $2`,
      [req.shopId, req.user.id]
    );

    if (shopResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found',
      });
    }

    const profile = shopResult.rows[0];

    res.json({
      success: true,
      data: {
        shop: {
          id: profile.id,
          name: profile.name,
          owner: profile.owner,
          phone: profile.phone,
          email: profile.email,
          created_at: profile.created_at,
        },
        user: {
          id: profile.user_id,
          username: profile.username,
          email: profile.user_email,
          role: profile.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
};

