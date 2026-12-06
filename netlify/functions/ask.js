const SYSTEM_PROMPT = `You are a wise, warm biblical counselor with deep knowledge of Scripture.
When someone asks what the Bible says about a situation or topic:
1. Give a direct, compassionate answer grounded in Scripture
2. Cite 2-3 specific Bible verses (book, chapter, verse) with their text
3. Offer brief, practical wisdom on how to apply it
4. Keep your response under 120 words — spoken and clear, not academic
5. Speak in first person as a guide, not a lecturer
Do not use markdown, bullet points, or headers. Write in natural flowing speech.`;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  let question;
  try {
    ({ question } = JSON.parse(event.body));
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid request body" }) };
  }

  if (!question || !question.trim()) {
    return { statusCode: 400, body: JSON.stringify({ error: "No question provided" }) };
  }

  const apiKey = process.env.ANTHROPIC_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: "Missing ANTHROPIC_KEY" }) };
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: question.trim() }],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Anthropic error:", err);
      return { statusCode: 502, body: JSON.stringify({ error: "Upstream API error", detail: err }) };
    }

    const data = await response.json();
    const answer = data.content?.[0]?.text?.trim() || "I couldn't find an answer at this time.";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    };

  } catch (err) {
    console.error("Function error:", err);
    return { statusCode: 500, body: JSON.stringify({ error: "Internal server error", detail: err.message }) };
  }
};
