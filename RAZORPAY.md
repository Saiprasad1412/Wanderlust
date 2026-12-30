# Take payments on WanderLust

Start on a separate test deployment with its own database. Test bookings simulate payment and never reserve a real stay. No ₹1 transfer is needed.

## Local Windows preview

With the local preview database running, open PowerShell in this project and run `./Start-TestCheckout.ps1`. Enter only Test Mode Key ID and its secret in the local prompt. The script checks the credentials with a read-only API call, starts the existing isolated preview in test mode and does not write API keys to disk. This enables real Razorpay sandbox checkout and signed callback verification; public webhook delivery remains a separate check. Never share keys in chat.

## Connect your account

1. Open the [Razorpay Dashboard](https://dashboard.razorpay.com/) in Test Mode. Generate test API keys and enable automatic payment capture.
2. In your hosting dashboard, add the settings below alongside the existing app settings. For local development use the ignored .env file. Never commit secrets or paste them into chat.
3. Choose a separate random webhook secret. In Razorpay Test Mode, create a webhook for **payment.captured** at `https://YOUR-PUBLIC-HOST/bookings/webhook`. Enter the same webhook secret there. Razorpay needs a reachable HTTPS URL. A local server needs an HTTPS tunnel.
4. Redeploy or restart. With the existing database, session and login settings configured, run `npm ci` and `node app.js` locally. The app listens on port 8080.

```dotenv
RAZORPAY_KEY_ID=rzp_test_replace_me
RAZORPAY_KEY_SECRET=replace_with_test_api_secret
RAZORPAY_WEBHOOK_SECRET=replace_with_separate_random_secret
RAZORPAY_LIVE=false
```

## Check before accepting money

- Sign in, choose dates, rooms and guests, then pay using [Razorpay test checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/). Check the amount and payment reference in My Bookings and the dashboard.
- Try closing checkout and a failed payment. Neither should confirm a stay. Verify that a captured payment still confirms through the webhook if the browser callback never arrives. Check webhook delivery logs for a 2xx response.
- The server verifies the signature, fetches the payment and checks capture, order, INR and amount. A single database update confirms the booking. Optional Gmail confirmation uses EMAIL_USER and EMAIL_PASS. Email delivery is best effort.
- Run `npm test` for local checks. Set TEST_MONGO_URL to a disposable local MongoDB URI to include the HTTP test. It creates and drops a randomly named test database. Razorpay responses are simulated.
- Old manual bookings keep their records. Review their payment history separately. Abandoned attempts stay pending. If money was debited, check the order in the dashboard before retrying.
- Cancellation preserves the payment record. Handle refunds manually in Razorpay and reconcile them separately. This integration does not synchronize refunds, reserve inventory across overlapping stays or distribute funds to individual hosts. Arrange availability and refund handling before accepting real bookings.

## Go live

For a future commercial launch only (not demo stays), obtain verified inventory, appropriate map/photo licensing, account activation and successful testing, then configure automatic capture and the same event on the production HTTPS endpoint in Live Mode. Use a new webhook secret, live API keys and RAZORPAY_LIVE=true on the production deployment. Restart and monitor webhook deliveries. Keep test and live environments separate. Payments use the connected merchant account.
