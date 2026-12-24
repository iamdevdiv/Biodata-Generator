# JodiMaker

A marriage biodata maker. A visitor fills in their details, picks a template, pays, and receives the finished biodata as JPG and PDF files. Built for a client through Upwork.

Demo site: [biodata-generator-eight.vercel.app](https://biodata-generator-eight.vercel.app)

## Features

- **Biodata wizard**: Step by step form with a live preview. Details are kept in the browser until the order is placed.
- **Templates**: Free and paid templates, with an admin layout editor for placing text, photo and icon.
- **Payments**: Razorpay checkout, or manual UPI with a screenshot that an admin verifies.
- **Delivery**: Files are rendered on the server, downloaded from the order page and optionally sent by email.
- **Coupons and referrals**: Discount coupons, referral codes and payout requests.
- **Admin panel**: Orders, templates, coupons, referrals, statistics, settings and administrator accounts.
- **Data retention**: A daily job deletes customer data after the configured number of days.

## Tech Stack

- **Frontend**: React 19, Vite, React Router
- **Backend**: Node.js, Express
- **Database**: MongoDB with Mongoose
- **Rendering**: sharp
- **Payments**: Razorpay
- **Email**: Nodemailer

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in the values. `JWT_SECRET` also signs the download links, so use a long random string.
3. Start the API and the frontend:
   ```bash
   npm run dev:all
   ```

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) and [RAZORPAY_SETUP.md](RAZORPAY_SETUP.md).
