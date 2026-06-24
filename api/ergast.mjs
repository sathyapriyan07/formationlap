export default async function handler(req, res) {
  const targetUrl = `https://api.jolpi.ca${req.url.replace("/api/ergast", "/ergast")}`;
  try {
    const response = await fetch(targetUrl);
    const data = await response.json();
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
