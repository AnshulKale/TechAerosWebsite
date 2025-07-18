import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
  // 1) Create a transporter object using SMTP transport
  const transporter = nodemailer.createTransport({
    host: 'smtp.sendgrid.net',
    port: 587, // or 465 for SSL
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SENDGRID_USERNAME,
      pass: process.env.SENDGRID_PASSWORD,
    },
  });

  // 2) Define the email options
  const mailOptions = {
    from: 'Anshul luhsna98@gmail.com', // The sender you verified with SendGrid
    to: options.email,
    subject: options.subject,
    text: options.message,
    // html: can also add html content
  };

  // 3) Actually send the email
  await transporter.sendMail(mailOptions);
};

export default sendEmail;