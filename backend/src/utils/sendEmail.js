import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
    // If we're not in a production environment, just log the email to the console
    if (process.env.NODE_ENV !== 'production') {
        console.log('--- Development Email ---');
        console.log(`To: ${options.email}`);
        console.log(`Subject: ${options.subject}`);
        console.log('Body:');
        console.log(options.message);
        console.log('-------------------------');
        return; // Stop execution for non-production environments
    }

    // --- Production Email Logic (will run when NODE_ENV is 'production') ---
    
    // 1. Create a transporter
    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        auth: {
            user: process.env.EMAIL_USERNAME,
            pass: process.env.EMAIL_PASSWORD,
        },
    });

    // 2. Define the email options
    const mailOptions = {
        from: 'TechAeros Support <support@techaeros.online>',
        to: options.email,
        subject: options.subject,
        html: options.message,
    };

    // 3. Actually send the email
    await transporter.sendMail(mailOptions);
};

export default sendEmail;