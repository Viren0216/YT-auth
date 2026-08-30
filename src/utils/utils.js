export function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getotpHtml(otp) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Verification</title>
</head>

<body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: Arial, Helvetica, sans-serif;">

  <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; padding: 40px 30px; border-radius: 10px;">

    <h2 style="margin: 0 0 20px; color: #222222; text-align: center;">
      Verify Your Email
    </h2>

    <p style="font-size: 16px; color: #555555; line-height: 1.6;">
      Hello,
    </p>

    <p style="font-size: 16px; color: #555555; line-height: 1.6;">
      Use the verification code below to verify your email address:
    </p>

    <div style="text-align: center; margin: 30px 0;">
      <span style="
        display: inline-block;
        padding: 15px 30px;
        background-color: #f1f3f5;
        border-radius: 8px;
        font-size: 32px;
        font-weight: bold;
        letter-spacing: 8px;
        color: #222222;
      ">
        ${otp}
      </span>
    </div>

    <p style="font-size: 14px; color: #777777; text-align: center;">
      This verification code will expire in 10 minutes.
    </p>

    <p style="font-size: 14px; color: #777777; line-height: 1.6; margin-top: 30px;">
      If you did not request this verification code, you can safely ignore this email.
    </p>

    <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 30px 0;">

    <p style="font-size: 12px; color: #999999; text-align: center;">
      © 2026 Your App. All rights reserved.
    </p>

  </div>

</body>
</html>
`;
}