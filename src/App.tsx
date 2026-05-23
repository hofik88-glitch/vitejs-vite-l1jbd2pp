import { useEffect, useRef, useState } from "react";

const AIRPORT = {
  lat: 50.1008,
  lon: 14.2632,
};

const REFRESH_SECONDS = 15;

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function detectAirline(callsign: string) {
  const code = callsign.replace(/[0-9]/g, "").trim().toUpperCase();

  const airlines: Record<string, string> = {
    QS: "Smartwings",
    CSA: "Czech Airlines",
    OK: "Česká registrace",
    DLH: "Lufthansa",
    LH: "Lufthansa",
    RYR: "Ryanair",
    WZZ: "Wizz Air",
    EZY: "easyJet",
    UAE: "Emirates",
    QTR: "Qatar Airways",
    THY: "Turkish Airlines",
    KLM: "KLM",
    AFR: "Air France",
    BAW: "British Airways",
    LOT: "LOT Polish Airlines",
    AUA: "Austrian Airlines",
    SWR: "Swiss",
  };

  return airlines[code] || "Nezjištěno";
}

export default function App() {
  const [planes, setPlanes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [lastUpdate, setLastUpdate] = useState("");
  const [error, setError] = useState("");

  const alertedPlanes = useRef<Set<string>>(new Set());

  async function loadPlanes() {
    setLoading(true);
    setError("");

    const url = "/api/planes";

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Backend neodpověděl správně.");
      }

      const data = await response.json();

      const mapped =
        data.states
          ?.map((plane: any[]) => {
            const id = plane[0];
            const callsign = plane[1]?.trim() || "Neznámý let";
            const country = plane[2];
            const lon = plane[5];
            const lat = plane[6];
            const altitude = plane[13] || plane[7];
            const speed = plane[9];

            if (!lat || !lon) return null;

            const distance = distanceKm(AIRPORT.lat, AIRPORT.lon, lat, lon);

            return {
              id,
              callsign,
              airline: detectAirline(callsign),
              country,
              distance,
              altitude,
              speed: speed ? speed * 3.6 : null,
            };
          })
          .filter(Boolean)
          .sort((a: any, b: any) => a.distance - b.distance) || [];

      setPlanes(mapped);
      setLastUpdate(new Date().toLocaleTimeString("cs-CZ"));

      if (soundEnabled) {
        mapped.forEach((plane: any) => {
          if (plane.distance <= 1 && !alertedPlanes.current.has(plane.id)) {
            alertedPlanes.current.add(plane.id);

            const audio = new Audio(
              "https://actions.google.com/sounds/v1/alarms/beep_short.ogg"
            );

            audio.play().catch(() => {
              console.log("Zvuk byl zablokován prohlížečem.");
            });
          }
        });
      }
    } catch (e) {
      console.error(e);
      setError("Nepodařilo se načíst živá data.");
    }

    setLoading(false);
  }

  useEffect(() => {
    loadPlanes();

    const interval = setInterval(loadPlanes, REFRESH_SECONDS * 1000);

    return () => clearInterval(interval);
  }, [soundEnabled]);

  return (
    <div
      style={{
        background: "#0f172a",
        minHeight: "100vh",
        color: "white",
        padding: 20,
        fontFamily: "Arial",
        textAlign: "center",
      }}
    >
      <h1>✈️ Letadla u letiště Praha</h1>

      <p>Živá data z okolí letiště Praha — obnovuje se každých 15 sekund.</p>

      <button
        onClick={() => setSoundEnabled(true)}
        style={{
          padding: 12,
          borderRadius: 10,
          border: "none",
          background: soundEnabled ? "#22c55e" : "#38bdf8",
          cursor: "pointer",
          margin: 8,
          fontWeight: "bold",
        }}
      >
        {soundEnabled ? "Zvuk zapnutý ✅" : "Zapnout zvuk 🔊"}
      </button>

      <button
        onClick={loadPlanes}
        style={{
          padding: 12,
          borderRadius: 10,
          border: "none",
          background: "#facc15",
          cursor: "pointer",
          margin: 8,
          fontWeight: "bold",
        }}
      >
        {loading ? "Načítám..." : "Obnovit data"}
      </button>

      <p style={{ opacity: 0.7 }}>
        Poslední aktualizace: {lastUpdate || "zatím neproběhla"}
      </p>

      {error && (
        <p style={{ color: "#f87171", fontWeight: "bold" }}>{error}</p>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {planes.map((plane, index) => (
          <div
            key={plane.id || index}
            style={{
              background: plane.distance <= 1 ? "#facc15" : "#1e293b",
              color: plane.distance <= 1 ? "black" : "white",
              padding: 16,
              borderRadius: 12,
              marginBottom: 20,
              maxWidth: 700,
              width: "100%",
            }}
          >
            <h2>{plane.callsign}</h2>

            <p>
              <strong>Aerolinka:</strong> {plane.airline}
            </p>

            <p>
              <strong>Země původu:</strong> {plane.country}
            </p>

            <p>
              <strong>Odkud letí:</strong> OpenSky trasu letu většinou nevrací
            </p>

            <p>
              <strong>Typ letadla:</strong> OpenSky typ letadla většinou nevrací
            </p>

            <p>
              <strong>Vzdálenost od letiště:</strong>{" "}
              {plane.distance.toFixed(2)} km
            </p>

            <p>
              <strong>Výška:</strong>{" "}
              {plane.altitude ? `${Math.round(plane.altitude)} m` : "—"}
            </p>

            <p>
              <strong>Rychlost:</strong>{" "}
              {plane.speed ? `${Math.round(plane.speed)} km/h` : "—"}
            </p>

            {plane.distance <= 1 && (
              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 10,
                  background: "#dc2626",
                  color: "white",
                  fontWeight: "bold",
                }}
              >
                🚨 Letadlo je do 1 km od letiště!
              </div>
            )}
          </div>
        ))}

        {planes.length === 0 && !loading && !error && (
          <p>V okolí letiště teď nejsou dostupná žádná letadla.</p>
        )}
      </div>
    </div>
  );
}