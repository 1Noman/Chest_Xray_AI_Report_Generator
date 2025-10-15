# Email Verification Setup Guide

## Overview

This document explains how to set up email verification for the Chest X-ray Report Generation App. The application uses Nodemailer to send verification emails to users when they sign up.

## Development Mode

In development mode, the application provides a fallback mechanism that displays verification links in the console instead of actually sending emails. This allows you to test the verification flow without configuring an email service.

### How to Use Development Mode

1. When you sign up a new user, the application will display the verification link in the console
2. Look for a message like this in your backend console:
   ```
   ==== DEVELOPMENT MODE: EMAIL NOT SENT ====
   Email would have been sent to: user@example.com
   Verification Link: http://localhost:3000/verify-email?token=abc123&userId=xyz789
   ============================================
   ```
3. Copy the verification link and paste it into your browser to verify the account

## Production Setup

For production or to test actual email sending, you need to configure the email settings in the `.env` file.

### Gmail Configuration

To use Gmail as your email service:

1. Edit the `.env` file in the backend directory
2. Update the following settings:
   ```
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_SECURE=false
   EMAIL_USER=your-gmail-address@gmail.com
   EMAIL_PASS=your-app-password
   ```

### Important: Using Gmail App Passwords

Google no longer allows less secure apps to access Gmail accounts. Instead, you need to use an App Password:

1. Enable 2-Step Verification on your Google account
   - Go to your Google Account > Security > 2-Step Verification

2. Generate an App Password
   - Go to your Google Account > Security > App passwords
   - Select "Mail" as the app and "Other" as the device (name it "Chest X-ray App")
   - Click "Generate"

3. Use the generated 16-character password as your `EMAIL_PASS` in the `.env` file

### Other Email Providers

To use a different email provider:

1. Update the `EMAIL_HOST`, `EMAIL_PORT`, and `EMAIL_SECURE` values according to your provider's SMTP settings
2. Set `EMAIL_USER` to your email address
3. Set `EMAIL_PASS` to your email password or app-specific password

## Troubleshooting

If emails are not being sent:

1. Check the backend console for error messages
2. Verify your email credentials in the `.env` file
3. Ensure your email provider allows SMTP access
4. For Gmail, confirm you're using an App Password, not your regular password
5. Check if your email provider is blocking the connection (some providers have security measures that block automated emails)

## Testing the Verification Flow

Even when email sending fails, the application will display the verification link in the console:

```
==== EMAIL SENDING FAILED - USE THIS LINK FOR TESTING ====
Verification Link: http://localhost:3000/verify-email?token=abc123&userId=xyz789
======================================================
```

You can use this link to complete the verification process during testing.