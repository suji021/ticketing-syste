const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

async function login(req, res) {
  try {
    const { user_code, userCode, password } = req.body;
    const targetUserCode = user_code || userCode;

    if (!targetUserCode || !password) {
      return res.status(400).json({
        error: 'اطلاعات ناقص است',
        message: 'کد کاربری و کلمه عبور الزامی است'
      });
    }

    const user = await db('users').where({ user_code: targetUserCode.trim() }).first();

    if (!user) {
      return res.status(401).json({
        error: 'خطای ورود',
        message: 'شماره کاربری یا کلمه عبور اشتباه است'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        error: 'خطای ورود',
        message: 'شماره کاربری یا کلمه عبور اشتباه است'
      });
    }

    const payload = {
      id: user.id,
      user_code: user.user_code,
      name: user.name,
      role: user.role
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return res.status(200).json({
      token,
      user: payload
    });
  } catch (error) {
    console.error('[Auth Controller Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در پردازش درخواست رخ داد'
    });
  }
}

async function getMe(req, res) {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: 'تأیید هویت الزامی است',
        message: 'کاربر ورود نکرده است'
      });
    }

    const user = await db('users').where({ id: req.user.id }).select('id', 'user_code', 'name', 'role', 'created_at').first();
    if (!user) {
      return res.status(404).json({
        error: 'کاربر یافت نشد',
        message: 'کاربر مورد نظر در سیستم موجود نیست'
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error('[Auth Controller getMe Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در دریافت اطلاعات کاربر رخ داد'
    });
  }
}

module.exports = {
  login,
  getMe
};
