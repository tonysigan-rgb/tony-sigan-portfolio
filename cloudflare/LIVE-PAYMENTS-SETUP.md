# Pluffy Studio — production checkout activation

Real payments must be explicitly enabled. The previous Stripe sandbox integration stays separate (test customers, order history and webhook). Do not copy test grants into real entitlements.

## Before activation

- Confirm the Stripe live account is activated and payout bank details verified; check Stripe's live business settings.
- Published refund policy: customers may request a refund within 7 days if purchased content cannot be accessed; contact purchase support to arrange it. Review purchase details in terms.html. Check any applicable consumer, tax and invoicing requirements for the business and customers. Prices are USD 0.99 for a single episode and USD 6.99 for one series pass. A previously bought individual episode is not credited toward a pass.
- P.S. I Think, I Like You is the only series wired to protected playback. Other series cannot take real payments until their player and private storage are connected. Paid videos must be in the private pluffy-minis-paid R2 bucket, not the public pluffy-minis bucket. The checkout requires at least one released private premium episode, with no public duplicate. For a pass, future premium episodes are included as released.
- Keep the R2 private bucket private. Do not enable a public bucket URL.
- Public viewers use Stripe-hosted checkout; the server never asks for card numbers.

## Create the separate live webhook

In the live Stripe Dashboard, open Workbench -> Webhooks, create an event destination for **your account**, with the **snapshot** payload format and HTTPS endpoint:

https://pluffy-studio.tonysigan.workers.dev/api/stripe-live-webhook

Select:
- checkout.session.completed
- checkout.session.async_payment_succeeded
- charge.refunded
- charge.dispute.created

Record the new live webhook signing secret in the Cloudflare Worker. Do not change or delete the test webhook. Full refunds and new disputes revoke the matching live entitlement; partial refunds do not automatically revoke access. Disputes that are won and repurchase of fully refunded items require manual review. Stripe Dashboard remains the authoritative transaction and refund record.

## Configure Worker secrets securely

Cloudflare Dashboard -> Workers & Pages -> pluffy-studio -> Settings -> Variables and Secrets -> Add. Use **Secret** type for each entry. Enter them directly in your own dashboard, never paste into chat, GitHub source, public files, or logs.

| Name | Value |
| --- | --- |
| STRIPE_LIVE_SECRET_KEY | A live Stripe restricted secret key (rk_live_...) with Customers and Checkout Sessions write access, Payment Intents and Charges read access; or a live secret (sk_live_...) if necessary |
| STRIPE_LIVE_WEBHOOK_SECRET | The signing secret (whsec_...) of the newly created live endpoint, not the sandbox signing secret |
| PREMIUM_VIDEO_SECRET | A newly generated random secret, at least 32 characters (recommended 32 random bytes represented in hex). Generate locally, e.g. openssl rand -hex 32 |
| LIVE_PAYMENTS_ENABLED | Set to 1 **last**, after credentials, webhook and purchase information are ready. Set to 0 to pause new real checkouts without revoking existing live grants. |

No publishable key is needed for server-created hosted checkout sessions. Existing test secrets must remain unchanged. The activation flag and live secret are not committed to source control.

## Verification and monitoring

1. Visit Pluffy Studio -> Monetisation and confirm it reports production checkout configured. Verify the live purchase page has the correct USD prices and no sandbox notice.
2. A released private paid episode should be eligible to buy; an unreleased or missing episode should not accept payment. Stripe-hosted payment requests must show the correct merchant and exact purchase.
3. The account owner should make a deliberate, low-value real purchase using their own payment method only after checking the price. Do not use Stripe test cards in live mode. This is not performed by the automation.
4. Return to the site with the same verified Google account. Confirm the episode appears in purchase history and the Watch purchased episode button plays it. Check Stripe Dashboard -> Payments for the successful payment, and Webhooks for successful delivery. If fulfillment is delayed, restore purchases.
5. Review real payouts, support requests, refunds and disputes in Stripe Dashboard. To pause new sales, set LIVE_PAYMENTS_ENABLED to 0 (keep the live keys and video secret installed so verified customers can restore purchases and watch).
6. Never rotate the video-signing secret without expecting existing video links to expire. Signed playback URLs expire in 30 minutes; they are bearer links, not DRM. Replaying after expiry requests a fresh ticket. A signed-in customer can select another purchased episode from Manage purchases.

Automated tests use mock Stripe responses and simulated R2/SQLite data, not real transactions.
