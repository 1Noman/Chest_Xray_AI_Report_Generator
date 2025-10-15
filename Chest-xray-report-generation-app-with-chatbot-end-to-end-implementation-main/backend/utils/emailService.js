const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Create a transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: process.env.EMAIL_SECURE === 'true' || false,
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'your-app-password'
  }
});

// Log email configuration for debugging (without sensitive info)
console.log('Email configuration:', {
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: process.env.EMAIL_SECURE === 'true',
  user: process.env.EMAIL_USER ? process.env.EMAIL_USER : 'not set'
});

// Generate a verification token
const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Send verification email
const sendVerificationEmail = async (email, token, userId) => {
  const verificationLink = `http://localhost:3000/verify-email?token=${token}&userId=${userId}`;
  
  const mailOptions = {
    from: process.env.EMAIL_USER || 'your-email@gmail.com',
    to: email,
    subject: 'Email Verification - Chest X-ray Report Generation App',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4a5568;">Verify Your Email Address</h2>
        <p>Thank you for signing up! Please verify your email address by clicking the button below:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationLink}" style="background-color: #4299e1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Verify Email</a>
        </div>
        <p>If the button doesn't work, you can also copy and paste the following link into your browser:</p>
        <p style="word-break: break-all; color: #4a5568;">${verificationLink}</p>
        <p>This link will expire in 24 hours.</p>
        <p>If you didn't sign up for an account, you can safely ignore this email.</p>
      </div>
    `
  };

  try {
    // Check if we're in development mode and email credentials aren't set
    if (process.env.NODE_ENV === 'development' && 
        (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your-email@gmail.com')) {
      // Log the verification link for testing purposes
      console.log('\n==== DEVELOPMENT MODE: EMAIL NOT SENT ====');
      console.log(`Email would have been sent to: ${email}`);
      console.log(`Verification Link: ${verificationLink}`);
      console.log('============================================\n');
      return true; // Return success in development mode
    }
    
    // Attempt to send the email
    const info = await transporter.sendMail(mailOptions);
    console.log('Verification email sent:', info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending verification email:', error);
    // Log the verification link for testing purposes when email fails
    console.log('\n==== EMAIL SENDING FAILED - USE THIS LINK FOR TESTING ====');
    console.log(`Verification Link: ${verificationLink}`);
    console.log('======================================================\n');
    return false;
  }
};

module.exports = {
  generateVerificationToken,
  sendVerificationEmail
};