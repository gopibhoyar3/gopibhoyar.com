import { Resend } from "resend";
import { config } from "@/config/env";

const resend = new Resend(config.resend.apiKey);

function buildOtpHtml(otp: string): string {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your verification code</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f2f2;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f2f2f2;padding:40px 0;">
    <tr><td align="center">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color:#ffffff;border:1px solid #dddddd;">
        <tr>
          <td bgcolor="#000000" align="left" style="padding:28px 48px;">
            <span style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">Gopi Bhoyar</span>
          </td>
        </tr>
        <tr><td height="1" bgcolor="#000000" style="font-size:1px;line-height:1px;">&nbsp;</td></tr>
        <tr>
          <td style="padding:48px 48px 40px 48px;">
            <h1 style="margin:0 0 16px 0;font-size:24px;font-weight:700;color:#111111;line-height:1.3;">Your verification code</h1>
            <p style="margin:0 0 32px 0;font-size:15px;color:#444444;line-height:1.7;">
              Use this code to verify your email and download your free PDF. It expires in 10 minutes.
            </p>
            <div style="display:inline-block;padding:20px 40px;background-color:#f4f4f4;border-radius:8px;border:1px solid #e0e0e0;">
              <span style="font-family:'Courier New',Courier,monospace;font-size:36px;font-weight:700;color:#111111;letter-spacing:10px;">${otp}</span>
            </div>
            <p style="margin:24px 0 0 0;font-size:12px;color:#999999;">
              If you didn't request this, you can safely ignore this email.
            </p>
          </td>
        </tr>
        <tr><td height="1" bgcolor="#e5e5e5" style="font-size:1px;line-height:1px;">&nbsp;</td></tr>
        <tr>
          <td style="padding:20px 48px;background-color:#f9f9f9;">
            <p style="margin:0;font-size:11px;color:#aaaaaa;">&copy; ${year} gopibhoyar.com</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendOtpEmail(email: string, otp: string): Promise<void> {
  await resend.emails.send({
    from: "Gopi Bhoyar <noreply@gopibhoyar.com>",
    to: email,
    subject: `${otp} is your verification code`,
    html: buildOtpHtml(otp),
    text: `Your verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you didn't request this, you can safely ignore this email.`,
  });
}
