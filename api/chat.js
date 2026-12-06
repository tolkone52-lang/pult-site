export default async function handler(req, res) {
  // Настройка CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).send('Only POST');

  const { prompt } = req.body;

  try {
    const clientId = process.env.CLIENT_ID;
    const clientSecret = process.env.CLIENT_SECRET;
    
    // Кодируем ключи в base64
    const authString = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    // 1. Получаем токен у Сбера
    const tokenResponse = await fetch("https://ngw.devices.sberbank.ru:9443/api/v2/oauth", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
        "RqUID": crypto.randomUUID(),
        "Authorization": `Basic ${authString}`
      },
      body: "scope=GIGACHAT_API_PERS"
    });

    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) throw new Error("Не удалось получить токен GigaChat");

    // 2. Отправляем запрос в GigaChat
    const chatResponse = await fetch("https://gigachat.devices.sberbank.ru/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${tokenData.access_token}`
      },
      body: JSON.stringify({
        model: "GigaChat",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7
      })
    });

    const chatData = await chatResponse.json();
    const reply = chatData.choices[0].message.content;

    res.status(200).json({ reply });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
