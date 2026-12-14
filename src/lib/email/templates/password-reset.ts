import { BRAND, BRAND_COLORS } from "@/lib/branding";

export function passwordResetEmailHtml(opts: {
  resetUrl: string;
  logoAbsoluteUrl: string;
  expiresMinutes?: number;
}): string {
  const mins = opts.expiresMinutes ?? 60;
  const year = new Date().getFullYear();
  const { resetUrl, logoAbsoluteUrl } = opts;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Reset your ${BRAND.name} password</title>
</head>
<body style="margin:0;padding:0;background:${BRAND_COLORS.wash};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(165deg,#eef2ff 0%,#f8fafc 45%,#fdf4ff 100%);padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:480px;background:${BRAND_COLORS.paper};border:1px solid #e2e8f0;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(79,70,229,0.12);">
          <tr>
            <td style="padding:32px 28px 20px;text-align:center;background:linear-gradient(135deg,${BRAND_COLORS.blue}12,${BRAND_COLORS.violet}18);">
              <img src="${logoAbsoluteUrl}" width="168" height="auto" alt="${BRAND.name}" style="display:block;margin:0 auto 20px;max-width:100%;height:auto;" />
              <p style="margin:0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND_COLORS.indigo};font-weight:600;">Account security</p>
              <h1 style="margin:10px 0 0;font-size:22px;font-weight:700;color:${BRAND_COLORS.ink};line-height:1.25;">Reset your password</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 4px;color:#475569;font-size:15px;line-height:1.65;">
              <p style="margin:0 0 14px;">We received a request to reset the password for your ${BRAND.name} account. Use the button below to choose a new password.</p>
              <p style="margin:0 0 8px;color:#64748b;font-size:13px;">This link expires in <strong style="color:#334155;">${mins} minutes</strong>. If you did not request a reset, you can ignore this email — your password will stay the same.</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 28px 28px;">
              <a href="${resetUrl}" style="display:inline-block;padding:14px 36px;border-radius:14px;background:linear-gradient(135deg,${BRAND_COLORS.indigo},${BRAND_COLORS.violet});color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;box-shadow:0 10px 28px rgba(79,70,229,0.35);">Reset password</a>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 28px;">
              <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">Button not working? Copy and paste this link into your browser:</p>
              <p style="margin:8px 0 0;font-size:12px;word-break:break-all;"><a href="${resetUrl}" style="color:${BRAND_COLORS.indigo};">${resetUrl}</a></p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 24px;border-top:1px solid #f1f5f9;text-align:center;">
              <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.5;">${BRAND.tagline}<br />© ${year} ${BRAND.name}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function passwordResetEmailText(opts: {
  resetUrl: string;
  expiresMinutes?: number;
}): string {
  const mins = opts.expiresMinutes ?? 60;
  return `${BRAND.name} — Reset your password

We received a request to reset your password.

Open this link (expires in ${mins} minutes):
${opts.resetUrl}

If you did not request this, ignore this email.

${BRAND.tagline}`;
}