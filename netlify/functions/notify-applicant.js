export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { name, email, phone, jobTitle, txId, status } = JSON.parse(event.body || "{}");
    if (!status) {
      return { statusCode: 400, body: "Missing status" };
    }

    const messageText =
      `Assalam-o-Alaikum ${name || "Applicant"},\n` +
      `Your application for "${jobTitle || "Job"}" has been ${status}.\n` +
      (txId ? `Transaction ID: ${txId}\n` : "") +
      `Thank you — Pakistan & Punjab Jobs Portal.`;

    const results = { emailSent: false, whatsappSent: false };

    // A) Gmail / Email via Resend
    if (email && process.env.RESEND_API_KEY && process.env.FROM_EMAIL) {
      const mailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: process.env.FROM_EMAIL,
          to: [email],
          subject: `Application ${status} - ${jobTitle || "Job Portal"}`,
          text: messageText
        })
      });
      results.emailSent = mailRes.ok;
    }

    // B) WhatsApp via Meta Cloud API
    const cleanPhone = String(phone || "").replace(/[^\d]/g, "");
    if (cleanPhone && process.env.WA_PHONE_NUMBER_ID && process.env.WA_ACCESS_TOKEN) {
      const waRes = await fetch(
        `https://graph.facebook.com/v21.0/${process.env.WA_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.WA_ACCESS_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: cleanPhone,
            type: "text",
            text: { body: messageText }
          })
        }
      );
      results.whatsappSent = waRes.ok;
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, results })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ ok: false, error: err.message }) };
  }
}
