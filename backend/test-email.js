// Test email configuration
require('dotenv').config();
const nodemailer = require('nodemailer');

const testEmailConfig = async () => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  try {
    // Test connection
    await transporter.verify();
    console.log('✅ SMTP connection successful!');
    
    // Send test email
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.SMTP_USER, // Send to yourself
      subject: 'Test Email from Resume Parser',
      html: '<h1>Email configuration is working!</h1><p>Your SMTP setup is correct.</p>'
    });
    
    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', info.messageId);
    
  } catch (error) {
    console.error('❌ SMTP configuration error:', error.message);
    console.log('\nTroubleshooting tips:');
    console.log('1. Check your email and app password');
    console.log('2. Ensure 2FA is enabled on your Google account');
    console.log('3. Verify the app password is correct');
    console.log('4. Check if "Less secure app access" is enabled (if using regular password)');
  }
};

// Run the test
testEmailConfig();
