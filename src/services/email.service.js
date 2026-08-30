import nodemailer from "nodemailer";
import config from "../config/config.js";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        type: "OAuth2",
        clientId: config.google_client_Id,
        clientSecret: config.google_client_Secret,
        user: config.google_user,
        refreshToken: config.google_refresh_token,
    },
});

transporter.verify((error, success) => {
    if (error) {
        console.error("Error verifying transporter:", error);
    } else {
        console.log("Transporter verified successfully:", success);
    }
});

export const sendEmail = async (to, subject,text, html) => {

    const mailOptions = {
        from: config.google_user,
        to,
        subject,
        text,
        html
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        cosole.log("Email sent: " + info.response);
        console.log("Preview URL: " + nodemailer.getTestMessageUrl(info));
    } catch (error) {
        console.error("Error sending email:", error);
    }
};

