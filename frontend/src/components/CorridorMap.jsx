import { MapContainer, TileLayer, Marker, CircleMarker, Circle, Popup, Tooltip } from "react-leaflet";
import L from "leaflet";

const STATUS_COLOR = { green: "#0ca30c", amber: "#fab219", red: "#d03b3b" };
const ACCENT = "#3987e5";

const CORRIDOR_CENTER = [20.2333, 79.3667]; // Moharli Gate

const LEGEND = [
  { key: "green", label: "Healthy" },
  { key: "amber", label: "Degrading" },
  { key: "red", label: "Offline" },
];

// Divs (not vector circles) so a CSS pulse ring can draw the eye to hubs that
// need attention; healthy hubs stay a quiet solid dot.
function hubIcon(status) {
  const color = STATUS_COLOR[status];
  const ring = status === "green" ? "" : `<span class="hub-marker__ring" style="background:${color}"></span>`;
  return L.divIcon({
    className: "",
    html: `<div class="hub-marker">${ring}<span class="hub-marker__dot" style="background:${color}"></span></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export default function CorridorMap({ hubs = [], herder = null, center = CORRIDOR_CENTER, zoom = 13, showLegend = true }) {
  return (
    <div className="relative h-full w-full">
      <MapContainer center={center} zoom={zoom} className="h-full w-full">
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {hubs.map((hub) => (
          <Marker key={hub.id} position={[hub.lat, hub.lng]} icon={hubIcon(hub.status)}>
            <Tooltip permanent direction="top" offset={[0, -10]}>
              {hub.village}
            </Tooltip>
            <Popup>
              <strong>{hub.name}</strong>
              <br />
              Status: {hub.status} (score {hub.score})
              <br />
              {hub.merakiMapped && <em>Real Meraki sandbox device</em>}
            </Popup>
          </Marker>
        ))}

        {herder && (
          <>
            <CircleMarker
              center={[herder.lat, herder.lng]}
              radius={8}
              pathOptions={{ color: ACCENT, fillColor: ACCENT, fillOpacity: 1 }}
            >
              <Popup>Herder (simulated wearable concept)</Popup>
            </CircleMarker>
            <Circle
              center={[herder.lat, herder.lng]}
              radius={herder.riskRadiusM}
              pathOptions={{
                color: herder.atRisk ? STATUS_COLOR.red : STATUS_COLOR.amber,
                fillOpacity: 0.1,
                dashArray: "6 6",
              }}
            />
          </>
        )}
      </MapContainer>

      {showLegend && (
        <div className="absolute bottom-2.5 left-2.5 z-1000 flex gap-3 rounded-lg bg-surface/90 px-3 py-2 text-xs text-ink-secondary shadow-lg backdrop-blur-sm">
          {LEGEND.map((l) => (
            <span key={l.key} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[l.key] }} />
              {l.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
