/**
 * AWS SES email client.
 *
 * Sends a confirmation email to new subscribers with a direct PDF link.
 * The SES sender address must be verified in your AWS account before use.
 *
 * SES Sandbox note: In sandbox mode, recipient addresses must also be verified.
 * Request production access at: AWS Console → SES → Account Dashboard → Request Production Access
 */

import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { config } from "@/config/env";

function buildSESClient(): SESClient {
  return new SESClient({ region: config.aws.region });
}

const sesClient = buildSESClient();

// ─── Email templates ─────────────────────────────────────────────────────────

function buildHtmlEmail(email: string): string {
  const appUrl  = config.app.url;
  const pdfUrl  = config.app.pdfUrl;
  const unsubUrl = `${appUrl}/api/unsubscribe?email=${encodeURIComponent(email)}`;
  const year    = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Your free PDF is ready</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f2f2;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">

  <!-- Outer wrapper -->
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f2f2f2;padding:40px 0;">
    <tr>
      <td align="center">

        <!-- Container -->
        <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color:#ffffff;border:1px solid #dddddd;">

          <!-- Header -->
          <tr>
            <td bgcolor="#000000" align="left" style="padding:28px 48px;">
              <a href="${appUrl}" target="_blank" style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.5px;text-decoration:none;">Gopi Bhoyar</a>
            </td>
          </tr>

          <!-- Divider -->
          <tr><td height="1" bgcolor="#000000" style="font-size:1px;line-height:1px;">&nbsp;</td></tr>

          <!-- Body -->
          <tr>
            <td style="padding:48px 48px 32px 48px;">

              <h1 style="margin:0 0 24px 0;font-size:28px;font-weight:700;color:#111111;line-height:1.3;letter-spacing:-0.3px;">Your free PDF is ready.</h1>

              <p style="margin:0 0 32px 0;font-size:15px;color:#444444;line-height:1.7;">
                Inside you'll find curated lists of overlooked companies with new job opportunities that most job seekers often miss. Target these companies for applications as these companies have thin competition.
              </p>

              <!-- CTA Button -->
              <table border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td bgcolor="#000000" style="border-radius:4px;">
                    <a href="${pdfUrl}" target="_blank"
                       style="display:inline-block;padding:14px 36px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.3px;">
                      Open PDF
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:20px 0 0 0;font-size:12px;color:#999999;line-height:1.6;">
                If the button doesn't work, <a href="${pdfUrl}" style="color:#111111;">click here</a>.
              </p>

            </td>
          </tr>

          <!-- Divider -->
          <tr><td height="1" bgcolor="#e5e5e5" style="font-size:1px;line-height:1px;">&nbsp;</td></tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 48px;background-color:#f9f9f9;">
              <p style="margin:0;font-size:11px;color:#aaaaaa;line-height:1.6;">
                &copy; ${year} gopibhoyar.com &nbsp;&middot;&nbsp;
                <a href="${unsubUrl}" style="color:#aaaaaa;text-decoration:underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>

        </table>
        <!-- /Container -->

      </td>
    </tr>
  </table>

</body>
</html>`;
}

function buildTextEmail(email: string): string {
  const appUrl  = config.app.url;
  const pdfUrl  = config.app.pdfUrl;
  const unsubUrl = `${appUrl}/api/unsubscribe?email=${encodeURIComponent(email)}`;
  const year    = new Date().getFullYear();

  return `gopibhoyar.com — Your free PDF is ready.

Inside you'll find curated lists of overlooked employers — companies with real
openings that most job seekers never see. Use them to find application targets
where the competition is thin.

Open your PDF:
${pdfUrl}

---
© ${year} gopibhoyar.com
Unsubscribe: ${unsubUrl}`;
}

// ─── Issue notification template ─────────────────────────────────────────────

function buildIssueNotificationEmail(reporterEmail: string, message: string): string {
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New issue reported</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f2f2;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f2f2f2;padding:40px 0;">
    <tr>
      <td align="center">
        <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color:#ffffff;border:1px solid #dddddd;">

          <!-- Header -->
          <tr>
            <td bgcolor="#000000" align="left" style="padding:28px 48px;">
              <span style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">Gopi Bhoyar</span>
            </td>
          </tr>
          <tr><td height="1" bgcolor="#000000" style="font-size:1px;line-height:1px;">&nbsp;</td></tr>

          <!-- Body -->
          <tr>
            <td style="padding:48px 48px 32px 48px;">
              <h1 style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#111111;line-height:1.3;">New issue on the subscribe gopibhoyar.com</h1>
              <p style="margin:0 0 24px 0;font-size:13px;color:#999999;">Reported at ${new Date().toUTCString()}</p>

              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #eeeeee;border-radius:6px;">
                <tr>
                  <td style="padding:16px 20px;border-bottom:1px solid #eeeeee;">
                    <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;color:#999999;text-transform:uppercase;letter-spacing:0.5px;">From</p>
                    <p style="margin:0;font-size:14px;color:#111111;">${reporterEmail}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;color:#999999;text-transform:uppercase;letter-spacing:0.5px;">Message</p>
                    <p style="margin:0;font-size:14px;color:#111111;line-height:1.7;white-space:pre-wrap;">${message}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr><td height="1" bgcolor="#e5e5e5" style="font-size:1px;line-height:1px;">&nbsp;</td></tr>
          <tr>
            <td style="padding:20px 48px;background-color:#f9f9f9;">
              <p style="margin:0;font-size:11px;color:#aaaaaa;">&copy; ${year} gopibhoyar.com</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Send an issue notification to the site owners.
 */
export async function sendIssueNotificationEmail(
  reporterEmail: string,
  message: string
): Promise<void> {
  await sesClient.send(
    new SendEmailCommand({
      Source: `${config.ses.fromName} <${config.ses.fromEmail}>`,
      Destination: {
        ToAddresses: ["gopibhoyar3@gmail.com", "support@clazy.ai"],
      },
      Message: {
        Subject: {
          Data: "New issue on the subscribe gopibhoyar.com",
          Charset: "UTF-8",
        },
        Body: {
          Html: {
            Data: buildIssueNotificationEmail(reporterEmail, message),
            Charset: "UTF-8",
          },
          Text: {
            Data: `New issue on the subscribe gopibhoyar.com\n\nFrom: ${reporterEmail}\n\n${message}`,
            Charset: "UTF-8",
          },
        },
      },
    })
  );
}

/**
 * Send a confirmation email to a new subscriber with a direct PDF link.
 *
 * @throws Error if SES rejects the send request (e.g. unverified sender)
 */
export async function sendConfirmationEmail(email: string): Promise<void> {
  await sesClient.send(
    new SendEmailCommand({
      Source: `${config.ses.fromName} <${config.ses.fromEmail}>`,
      ConfigurationSetName: "careerspage-events",
      Destination: {
        ToAddresses: [email],
      },
      Message: {
        Subject: {
          Data: "List of Overlooked Employers | Thin Competition",
          Charset: "UTF-8",
        },
        Body: {
          Html: {
            Data: buildHtmlEmail(email),
            Charset: "UTF-8",
          },
          Text: {
            Data: buildTextEmail(email),
            Charset: "UTF-8",
          },
        },
      },
    })
  );
}
