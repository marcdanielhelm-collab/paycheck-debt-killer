const crypto = require("crypto");

function verifyStripeSignature(rawBody, sigHeader, webhookSecret) {
  if (!sigHeader || !webhookSecret) return false;
  const parts = Object.fromEntries(
    sigHeader.split(",").map((p) => {
      const idx = p.indexOf("=");
      return idx === -1 ? [p, ""] : [p.slice(0, idx), p.slice(idx + 1)];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const signedPayload = `${parts.t}.${rawBody}`;
  const expected = crypto.createHmac("sha256", webhookSecret).update(signedPayload).digest("hex");
  const a = Buffer.from(parts.v1, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

exports.handler = async (event) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : (event.body || "");
  const sig = event.headers["stripe-signature"] || event.headers["Stripe-Signature"];

  if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
    return { statusCode: 400, body: "Invalid signature" };
  }

  const evt = JSON.parse(rawBody);
  if (evt.type === "checkout.session.completed") {
    console.log("Pro paid:", evt.data && evt.data.object && evt.data.object.id);
  }
  return { statusCode: 200, body: JSON.stringify({ received: true }) };
};
