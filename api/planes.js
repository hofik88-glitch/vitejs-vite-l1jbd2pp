export default async function handler(req, res) {
  const username = process.env.OPENSKY_USERNAME;
  const password = process.env.OPENSKY_PASSWORD;

  const url =
    "https://opensky-network.org/api/states/all?lamin=49.95&lomin=14.05&lamax=50.25&lomax=14.48";

  try {
    const response = await fetch(url, {
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`${username}:${password}`).toString("base64"),
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({
        error: "OpenSky API chyba",
        status: response.status,
      });
    }

    const data = await response.json();

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({
      error: "Nepodařilo se načíst OpenSky data",
      detail: err.message,
    });
  }
}
