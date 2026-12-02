// broadcast.js
require('dotenv').config();
const nodemailer = require('nodemailer');
const db = require('./src/config/db');

// ==========================================
// EDIT YOUR EMAIL HERE
// ==========================================
const EMAIL_SUBJECT = '🌍 New Alert: We just added 9 new countries for WhatsApp verification!';

const EMAIL_HTML = `
  <div style="font-family: Arial, sans-serif; background-color: #0f172a; color: #ffffff; padding: 40px 20px; text-align: center;">
    <div style="max-width: 500px; margin: 0 auto; background-color: #1e293b; padding: 30px; border-radius: 12px; border: 1px solid #334155;">
      
      <h2 style="color: #ffffff; margin-bottom: 20px;">New Countries Added! 🌍</h2>
      
      <p style="color: #94a3b8; font-size: 16px; line-height: 1.5;">Hey there,</p>
      
      <p style="color: #94a3b8; font-size: 16px; line-height: 1.5;">
        We are constantly expanding to give you more options. 🎉
        <br><br>
        You asked, and we delivered! We just added <strong>9 new countries</strong> to our WhatsApp verification services. Whether you need them for business, privacy, or personal use, we've got you covered.
      </p>
      
      <div style="background-color: #0f172a; padding: 15px 20px; border-radius: 8px; margin: 20px 0; text-align: left;">
        <p style="margin: 0 0 10px 0; color: #ffffff; font-size: 16px;"><strong>Now Available:</strong></p>
        
        <table style="width: 100%; color: #ffffff; font-size: 15px; line-height: 1.8;">
          <tr>
            <td>🇵🇭 Philippines</td>
            <td>🇮🇳 India</td>
          </tr>
          <tr>
            <td>🇻🇳 Vietnam</td>
            <td>🇲🇾 Malaysia</td>
          </tr>
          <tr>
            <td>🇬🇭 Ghana</td>
            <td>🇰🇪 Kenya</td>
          </tr>
          <tr>
            <td>🇿🇦 South Africa</td>
            <td>🇮🇩 Indonesia</td>
          </tr>
        </table>
      </div>
      
      <p style="color: #94a3b8; font-size: 16px; line-height: 1.5;">
        Same instant delivery. Same high success rate. Just more choices for you. 🚀
      </p>
      
      <a href="https://otp360.store/dashboard/rent" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; margin-top: 20px;">
        Rent a Number Now
      </a>
      
      <p style="color: #64748b; font-size: 12px; margin-top: 30px;">
        Remember to always match your VPN to the country of the number you are renting!<br><br>
        Need help? <a href="https://wa.me/2347040763069" style="color: #3b82f6;">Chat with us on WhatsApp</a>.<br>
        <span style="font-size: 10px; color: #475569; margin-top: 10px; display: block;">You are receiving this because you signed up on OTP360.</span>
      </p>
    </div>
  </div>
`;

// ==========================================

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendBroadcast() {
  console.log('Fetching users from database...');
  
  try {
    // 1. Get all user emails
    const { rows } = await db.query('SELECT email FROM public.users');
    
    if (rows.length === 0) {
      console.log('No users found.');
      process.exit(0);
    }

    const allEmails = rows.map(row => row.email);
    console.log(`Found ${allEmails.length} users. Starting broadcast...`);

    // 2. Batch emails to avoid Gmail limits 
    const chunkSize = 50;
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < allEmails.length; i += chunkSize) {
      const chunk = allEmails.slice(i, i + chunkSize);
      
      try {
        await transporter.sendMail({
          from: '"OTP360 Team" <otpreseller360@gmail.com>',
          to: '"OTP360 Team" <otpreseller360@gmail.com>', 
          bcc: chunk.join(', '), 
          subject: EMAIL_SUBJECT,
          html: EMAIL_HTML,
        });
        
        successCount += chunk.length;
        console.log(`✅ Sent batch of ${chunk.length} emails (Users ${i + 1} to ${i + chunk.length})`);
        
        // Wait 3 seconds between batches to be safe
        await new Promise(resolve => setTimeout(resolve, 3000));
        
      } catch (err) {
        failCount += chunk.length;
        console.error(`❌ Failed to send batch (Users ${i + 1} to ${i + chunk.length}):`, err.message);
      }
    }

    console.log('\n========================================');
    console.log(`BROADCAST COMPLETE!`);
    console.log(`Successfully sent to: ${successCount} users`);
    console.log(`Failed for: ${failCount} users`);
    console.log('========================================');
    
    process.exit(0);
    
  } catch (err) {
    console.error('Database error:', err.message);
    process.exit(1);
  }
}

sendBroadcast();