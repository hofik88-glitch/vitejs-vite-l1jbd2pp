export default async function handler(req, res) {
    const url =
      "https://opensky-network.org/api/states/all?lamin=49.95&lamax=50.25&lomin=14.05&lomax=14.48";
  
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "LKPR-plane-tracker/1.0",
        },
      });
  
      if (!response.ok) {
        return res.status(response.status).json({
          error: "OpenSky neodpověděl správně",
          status: response.status,
        });
      }
  
      const data = await response.json();
      return res.status(200).json(data);
    } catch (error) {
      return res.status(500).json({
        error: "Nepodařilo se načíst OpenSky data",
        detail: error?.message || String(error),
      });
    }
  }