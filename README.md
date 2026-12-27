# Paycheck Debt Killer – Netlify Launch Bundle

## Files included
- `index.html` – Free simulator + Stripe Pro upgrade + verified Pro Multi-Card Tracker
- `netlify/functions/verify-pro.js` – Verifies Stripe Checkout Session server-side and issues a signed token
- `netlify/functions/stripe-webhook.js` – Verifies Stripe webhook signatures for `checkout.session.completed`
- `netlify.toml` – Netlify Functions configuration

## Setup Steps (No coding required)
1. Upload this folder / connect to GitHub on Netlify (Netlify Functions require Git/CLI deploy, not Drag & Drop alone).
2. In Netlify Site Settings -> Environment variables, add:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `PRO_TOKEN_SECRET` (any long random secret string)
3. In Stripe Payment Link (`https://buy.stripe.com/14AeVfaTQdnPcZidcY3ZK00`), set the redirect after payment to:
   `https://deptfreecalculator.netlify.app/?session_id={CHECKOUT_SESSION_ID}`
4. In Stripe Webhooks, add endpoint:
   `https://deptfreecalculator.netlify.app/.netlify/functions/stripe-webhook`
   with event `checkout.session.completed`.
