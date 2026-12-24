# Razorpay and RazorpayX setup

Keep all credentials in the untracked `.env` file. Copy `.env.example` to `.env` and fill in real values; do not use placeholder credentials in a deployed environment.

## Razorpay Standard (customer checkout)

1. In Razorpay Dashboard, create API keys and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
2. Create a webhook pointing to `https://YOUR_DOMAIN/api/payment/razorpay/webhook` and subscribe to `payment.captured`.
3. Save its secret as `RAZORPAY_WEBHOOK_SECRET`.
4. Set `SERVER_URL` to the public API origin and `FRONTEND_URL` to the public website origin.
5. In Super Admin → Configuration, select Razorpay, Manual UPI, or Both. A valid Razorpay key is required before enabling Razorpay checkout.

The client creates a server-side order before checkout and the server verifies the returned signature. Never expose `RAZORPAY_KEY_SECRET` to the browser.

## RazorpayX (referral payouts)

1. Complete RazorpayX activation and obtain API credentials.
2. Set `RAZORPAYX_KEY_ID`, `RAZORPAYX_KEY_SECRET`, and `RAZORPAYX_ACCOUNT_NUMBER`.
3. In the Referrals admin screen, process only payout requests that have been checked for fraud and eligibility.

The server creates a RazorpayX contact, UPI fund account, and payout. Store no payment secrets in the database or frontend.

## First-run data

After MongoDB is available, run these once:

```powershell
node server/scripts/seed-admin.js
node server/scripts/seed-templates.js
```

Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` before running the administrator seed. The starter template seed copies the supplied backgrounds into `server/uploads/templates` and registers the matching template IDs required by the public site.
