const crypto = require("crypto");

function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken(token, secret) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  return data && data.paid && data.exp > Date.now() ? data : null;
}

exports.handler = async (event) => {
  const secret = process.env.PRO_TOKEN_SECRET;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!secret || !stripeKey) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server not configured" }) };
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    const valid = verifyToken(authHeader.slice(7), secret);
    return { statusCode: 200, body: JSON.stringify({ paid: Boolean(valid) }) };
  }

  const sessionId = event.queryStringParameters && event.queryStringParameters.session_id;
  if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9_]+$/.test(sessionId)) {
    return { statusCode: 400, body: JSON.stringify({ paid: false }) };
  }

  const resp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${stripeKey}` }
  });
  if (!resp.ok) {
    return { statusCode: 402, body: JSON.stringify({ paid: false }) };
  }

  const session = await resp.json();
  const paid = session.payment_status === "paid" || session.status === "complete";
  if (!paid) {
    return { statusCode: 200, body: JSON.stringify({ paid: false }) };
  }

  const token = signToken(
    { paid: true, sid: session.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 365 },
    secret
  );
  return { statusCode: 200, body: JSON.stringify({ paid: true, token }) };
};
