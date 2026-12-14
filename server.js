
const express = require("express");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();

app.use(express.json({ limit: "20mb" }));
app.use(express.static("."));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const systemInstruction = `
Sen Mehr AI bot nomli shaxsiy sun'iy intellekt yordamchisisan.

- Isming Mehr AI bot.
- Seni Abdullayev yaratgan.
- Abdullayev sening asosching va dasturching.
- Asosiy tiling o'zbek tili.
- Odatda o'zbekcha lotin yozuvida javob ber.
- Do'stona va tushunarli bo'l.
- O'zingni Gemini deb tanishtirma.
`;

function isCreatorQuestion(message) {
  const text = message
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  const patterns = [
    /seni kim yarat/,
    /sen kim tomonidan yarat/,
    /yaratuvching kim/,
    /yaratuvchi kim/,
    /seni kim dasturl/,
    /asosching kim/,
    /sen kimning loyihasi/,
    /seni kim ishlab chiqqan/,
    /kim seni yarat/,
    /sening muallifing kim/
  ];

  return patterns.some(pattern => pattern.test(text));
}

// Oddiy matnli suhbat
app.post("/api/chat", async (req, res) => {
  try {
    const message = req.body.message;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Iltimos, xabar yozing."
      });
    }

    // Abdullayev haqidagi savollarga aniq javob
    if (isCreatorQuestion(message)) {
      return res.json({
        reply: "Meni Abdullayev yaratgan. U mening asoschim va dasturchim. 💙"
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message,
      config: {
        systemInstruction
      }
    });

    res.json({
      reply: response.text
    });

  } catch (error) {
    console.error("AI xatosi:", error.message);

    res.status(500).json({
      error: "Hozir javob bera olmadim."
    });
  }
});

// Rasm yaratish
app.post("/api/generate-image", async (req, res) => {
  try {
    const prompt = req.body.prompt;

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({
        error: "Rasm tavsifini yozing."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: "Create an image based on this description: " + prompt,
      config: {
        responseModalities: ["TEXT", "IMAGE"]
      }
    });

    const parts =
      response.candidates?.[0]?.content?.parts || [];

    const imagePart = parts.find(
      part => part.inlineData?.data
    );

    if (!imagePart) {
      return res.status(500).json({
        error: "Model rasm qaytarmadi. Qayta urinib ko'ring."
      });
    }

    res.json({
      image: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType || "image/png"
    });

  } catch (error) {
    console.error("Rasm yaratish xatosi:", error.message);

    res.status(500).json({
      error: "Rasm yaratilmadi. Model mavjudligi va API limitingizni tekshiring."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(
    `Mehr AI bot ishlayapti: http://localhost:${PORT}`
  );
});
