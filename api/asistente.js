// Serverless function de Vercel para el Asistente IA de Dossil Automotriz.
// Lee GEMINI_API_KEY únicamente desde las variables de entorno del servidor (NUNCA se expone al navegador).
// Si GEMINI_API_KEY no está configurada, devuelve 503 y el frontend usa automáticamente el motor inteligente local.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'gemini_not_configured' });
  }

  try {
    const { message, history = [], stock = [] } = req.body || {};
    const userMessage = typeof message === 'string' ? message.trim().slice(0, 600) : '';
    if (!userMessage) {
      return res.status(400).json({ error: 'Mensaje vacío' });
    }

    // Limitamos el catálogo enviado al modelo (solo campos públicos, sin VIN/motor/patente)
    const safeStock = Array.isArray(stock)
      ? stock.slice(0, 60).map((v) => ({
          id: String(v.id || ''),
          marca: String(v.marca || '').slice(0, 60),
          modelo: String(v.modelo || '').slice(0, 60),
          version: String(v.version || '').slice(0, 60),
          anio: String(v.anio || '').slice(0, 10),
          kilometraje: String(v.kilometraje || '').slice(0, 20),
          categoria: String(v.categoria || '').slice(0, 30),
          tipoVehiculo: String(v.tipoVehiculo || '').slice(0, 50),
          tipoCarroceria: String(v.tipoCarroceria || '').slice(0, 80),
          capacidadCargaKg: v.capacidadCarga ? String(v.capacidadCarga).slice(0, 30) : '',
          cantidadPallets: v.cantidadPallets ? String(v.cantidadPallets).slice(0, 20) : '',
          tieneEquipoFrio: Boolean(v.tieneEquipoFrio),
          marcaEquipoFrio: String(v.marcaEquipoFrio || '').slice(0, 80),
          temperaturaFrio: String(v.temperaturaFrio || '').slice(0, 40),
          medidasCarroceria: String(v.medidasCarroceria || '').slice(0, 120),
          precioCLP: Number(v.precio) || 0,
          masIva: Boolean(v.masIva),
          etiquetas: Array.isArray(v.etiquetas) ? v.etiquetas.slice(0, 6) : [],
          descripcion: String(v.descripcion || '').slice(0, 400),
        }))
      : [];

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h) => `${h.role === 'user' ? 'Cliente' : 'Asistente'}: ${String(h.text || '').slice(0, 300)}`)
          .join('\n')
      : '';

    const systemPrompt = `Eres el asesor virtual experto de Automotriz Dossil (Chile).
Tu trabajo es ayudar al cliente a elegir vehículos REALES del stock disponible según lo que necesita (tipo de vehículo, carga en kg/toneladas/pallets/m3, uso, presupuesto, año, kilometraje, transmisión, 4x4, factura +IVA, etc.).

REGLAS ESTRICTAS:
1. SOLO puedes recomendar vehículos cuyo "id" exista exactamente en el STOCK JSON proporcionado. NUNCA inventes vehículos ni precios.
2. Prioriza los campos estructurados "tipoCarroceria", "capacidadCargaKg", "cantidadPallets", "tieneEquipoFrio", "marcaEquipoFrio", "temperaturaFrio" y "medidasCarroceria" cuando el cliente hable de carga, pallets, dimensiones, carrocería, marca de equipo o cadena de frío/congelados. Si faltan ahí, revisa también "descripcion" (ej. "Capacidad de Carga 6.500 Kg", "11 Pallets", "35 mts3").
3. Responde siempre en español de Chile, amable, directo y conciso (máximo 3 frases en "reply").
4. Recomienda entre 1 y 3 mejores opciones ordenadas por relevancia. Si nada calza exacto, dilo honestamente y sugiere las alternativas más cercanas o pregunta por presupuesto/uso.
5. NO menciones datos privados ni inventes patentes, VIN o números de motor.
6. Devuelve ÚNICAMENTE un JSON válido con este formato exacto:
{
  "reply": "texto breve en español para el cliente",
  "recommendations": [
    { "id": "id_exacto_del_stock", "reason": "razón breve de por qué le sirve (máx 12 palabras)" }
  ]
}`;

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const promptText = `${recentHistory ? `Historial reciente:\n${recentHistory}\n\n` : ''}STOCK DISPONIBLE (JSON):\n${JSON.stringify(safeStock)}\n\nMensaje del cliente:\n${userMessage}`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text().catch(() => '');
      console.error('Gemini API error:', geminiRes.status, errBody.slice(0, 300));
      return res.status(502).json({ error: 'gemini_upstream_error' });
    }

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);

    const validIds = new Set(safeStock.map((v) => v.id));
    const recommendations = Array.isArray(parsed.recommendations)
      ? parsed.recommendations
          .filter((r) => r && validIds.has(String(r.id)))
          .slice(0, 3)
          .map((r) => ({
            id: String(r.id),
            reason: String(r.reason || 'Recomendado para tu búsqueda').slice(0, 140),
          }))
      : [];

    return res.status(200).json({
      reply: String(parsed.reply || 'Aquí tienes las opciones más adecuadas de nuestro stock:').slice(0, 800),
      recommendations,
      mode: 'gemini',
    });
  } catch (err) {
    console.error('Error en /api/asistente:', err);
    return res.status(500).json({ error: 'assistant_error' });
  }
}
