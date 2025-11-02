const cron = require('node-cron');
const emailService = require('./emailService');
const pool = require('../database/connection');

// Function to check for debts due within 1 hour and send email reminders
async function checkAndSendDebtReminders() {
  try {
    const now = new Date();
    // Calculate time 1 hour from now
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    // Get all active debts that are due within the next hour but haven't been notified yet
    const debtsResult = await pool.query(`
      SELECT 
        d.id as debt_id,
        d.amount,
        d.due_at,
        c.name as customer_name,
        c.email as customer_email,
        d.shop_id
      FROM debts d
      JOIN customers c ON d.customer_id = c.id
      WHERE d.status = 'active'
        AND d.due_at > $1
        AND d.due_at <= $2
        AND c.email IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM reminders r 
          WHERE r.debt_id = d.id 
          AND r.status = 'sent'
          AND r.created_at >= $3
        )
      ORDER BY d.due_at ASC
    `, [
      now,                    // due_at must be in the future
      oneHourFromNow,         // but within 1 hour
      new Date(now.getTime() - 2 * 60 * 60 * 1000) // check reminders sent in last 2 hours to avoid duplicates
    ]);

    const debts = debtsResult.rows;

    if (debts.length === 0) {
      return { processed: 0 };
    }

    console.log(`Found ${debts.length} debts due within 1 hour. Sending reminders...`);

    let successCount = 0;
    let failCount = 0;

    for (const debt of debts) {
      try {
        // Send email reminder
        await emailService.sendDebtReminder(
          debt.shop_id,
          debt.customer_email,
          debt.customer_name,
          parseFloat(debt.amount),
          debt.due_at
        );

        // Save sent reminder to database
        await pool.query(
          `INSERT INTO reminders (debt_id, scheduled_at, sent_at, reminder_type, status)
           VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4)`,
          [debt.debt_id, debt.due_at, 'email', 'sent']
        );

        console.log(`Reminder sent successfully for debt ${debt.debt_id} to ${debt.customer_email}`);
        successCount++;
      } catch (error) {
        console.error(`Error sending reminder for debt ${debt.debt_id}:`, error);
        
        // Save failed reminder to database
        await pool.query(
          `INSERT INTO reminders (debt_id, scheduled_at, reminder_type, status)
           VALUES ($1, $2, $3, $4)`,
          [debt.debt_id, debt.due_at, 'email', 'failed']
        );
        
        failCount++;
      }
    }

    console.log(`Reminders processed: ${successCount} sent, ${failCount} failed`);
    return { processed: debts.length, success: successCount, failed: failCount };
  } catch (error) {
    console.error('Error checking debt reminders:', error);
    throw error;
  }
}

// Run reminder check every hour
// This checks for debts that will be due within the next hour
const reminderJob = cron.schedule('0 * * * *', async () => {
  try {
    await checkAndSendDebtReminders();
  } catch (error) {
    console.error('Error in reminder cron job:', error);
  }
}, {
  scheduled: true,
  timezone: "UTC"
});

// Run once on startup after a short delay to let the database connect
setTimeout(() => {
  checkAndSendDebtReminders().catch(error => {
    console.error('Error running initial reminder check:', error);
  });
}, 5000);

console.log('Reminder service started: Checking for debts due within 1 hour every hour');

module.exports = {
  checkAndSendDebtReminders,
};