const { updateOverdueDebts } = require('../controllers/debtController');

// Run every hour to check and update overdue debts
setInterval(async () => {
  try {
    console.log('Checking for overdue debts...');
    const count = await updateOverdueDebts();
    if (count > 0) {
      console.log(`Updated ${count} debts to overdue status`);
    }
  } catch (error) {
    console.error('Error updating overdue debts:', error);
  }
}, 60 * 60 * 1000); // Run every hour

// Run once on startup
updateOverdueDebts().catch(console.error);

console.log('Cron service started: Checking overdue debts every hour');

