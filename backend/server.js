// Import environment variables and necessary modules
import 'dotenv/config';
//console.log(`[SERVER START] BASE_URL is: ${process.env.BASE_URL}`);
import app from './src/app.js';
import connectDB from './src/config/db.js';
import cron from 'node-cron';
import { exec } from 'child_process';

const PORT = process.env.PORT || 5000;

// Connect to the database and start the server
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`));
});


// Schedule the aggregation script to run automatically
// The '0 1 * * *' syntax means it will run once every day at 1:00 AM server time.
cron.schedule('0 1 * * *', () => {
  console.log('⏰ Running the daily analytics aggregation cron job...');
  
  // 'exec' runs our script as a separate command-line process.
  exec('node src/scripts/aggregateAnalytics.js', (error, stdout, stderr) => {
    if (error) {
      console.error(`[CRON-ERROR] Failed to execute script: ${error.message}`);
      return;
    }
    if (stderr) {
      console.error(`[CRON-STDERR] ${stderr}`);
      return;
    }
    // Log the successful output from the script
    console.log(`[CRON-STDOUT] \n${stdout}`);
  });
});