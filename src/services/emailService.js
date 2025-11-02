const nodemailer = require('nodemailer');
const pool = require('../database/connection');

async function sendDebtReminder(shopId, customerEmail, customerName, debtAmount, dueAt) {
  try {
    // Get shop SMTP credentials
    const shopResult = await pool.query(
      'SELECT name, email, smtp_app_password FROM shops WHERE id = $1',
      [shopId]
    );

    if (shopResult.rows.length === 0) {
      throw new Error('Shop not found');
    }

    const shop = shopResult.rows[0];

    // Create transporter using shop's SMTP credentials
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: shop.email,
        pass: shop.smtp_app_password,
      },
    });

    // Format due date
    const dueDate = new Date(dueAt).toLocaleString('uz-UZ', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Email content
    const mailOptions = {
      from: `${shop.name} <${shop.email}>`,
      to: customerEmail,
      subject: `Qarz eslatmasi - ${shop.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Hurmatli ${customerName},</h2>
          <p>Sizda <strong>${shop.name}</strong> dokonidan qarz bor:</p>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Miqdor:</strong> ${debtAmount.toLocaleString('uz-UZ')} so'm</p>
            <p><strong>Qaytarish sanasi:</strong> ${dueDate}</p>
          </div>
          <p>Iltimos, qarzni muddatida qaytaring.</p>
          <p>Rahmat!</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">${shop.name} - Qarz boshqarish tizimi</p>
        </div>
      `,
      text: `
        Hurmatli ${customerName},
        
        Sizda ${shop.name} dokonidan qarz bor:
        
        Miqdor: ${debtAmount.toLocaleString('uz-UZ')} so'm
        Qaytarish sanasi: ${dueDate}
        
        Iltimos, qarzni muddatida qaytaring.
        
        Rahmat!
        ${shop.name} - Qarz boshqarish tizimi
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${customerEmail}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
}

module.exports = {
  sendDebtReminder,
};

