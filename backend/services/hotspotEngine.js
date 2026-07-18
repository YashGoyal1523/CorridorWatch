// REAL LOGIC, SYNTHETIC DATA - aggregation logic is genuine; it runs against
// the fabricated syntheticSightings.json dataset, not real telemetry.
import { getAllSightings } from "../models/sighting.js";

const SEVERITY_WEIGHT = {
  sighting: 1,
  livestock_attack: 2,
  human_injury: 4,
  human_death: 8,
};

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Groups sightings by village into weighted hotspot centroids. Weight favors
// severity (a death counts far more than a sighting) so "hotspot" tracks
// conflict severity, not just raw event volume.
function computeHotspots() {
  const sightings = getAllSightings();
  const byVillage = new Map();

  sightings.forEach((s) => {
    if (!byVillage.has(s.village)) {
      byVillage.set(s.village, { village: s.village, latSum: 0, lngSum: 0, count: 0, weight: 0 });
    }
    const bucket = byVillage.get(s.village);
    bucket.latSum += s.lat;
    bucket.lngSum += s.lng;
    bucket.count += 1;
    bucket.weight += SEVERITY_WEIGHT[s.severity] || 1;
  });

  return Array.from(byVillage.values()).map((b) => ({
    village: b.village,
    lat: b.latSum / b.count,
    lng: b.lngSum / b.count,
    count: b.count,
    weight: b.weight,
  }));
}

// Distance in km from (lat, lng) to the nearest hotspot centroid.
function nearestHotspotKm(lat, lng) {
  const hotspots = computeHotspots();
  if (!hotspots.length) return Infinity;
  return Math.min(...hotspots.map((h) => haversineKm(lat, lng, h.lat, h.lng)));
}

// Event counts bucketed by hour-of-day, for the risk heatmap's time slider.
function hourlyProfile() {
  const sightings = getAllSightings();
  const counts = Array.from({ length: 24 }, () => 0);
  sightings.forEach((s) => {
    counts[s.hour] += SEVERITY_WEIGHT[s.severity] || 1;
  });
  return counts.map((weight, hour) => ({ hour, weight }));
}

// Totals + severity breakdown for the dashboard's headline stats. Real
// aggregation over the synthetic dataset (see file header).
function summarizeSightings() {
  const sightings = getAllSightings();
  const bySeverity = { sighting: 0, livestock_attack: 0, human_injury: 0, human_death: 0 };
  sightings.forEach((s) => {
    bySeverity[s.severity] = (bySeverity[s.severity] || 0) + 1;
  });
  return { totalEvents: sightings.length, bySeverity };
}

const HIGH_RISK_HOURS = [5, 6, 7, 18, 19, 20];

// What share of recorded conflict weight falls inside just the 6 dusk/dawn
// hours - the real number that justifies why the herder concept's risk
// radius expands specifically at those hours instead of being flat all day.
function highRiskHourSharePct() {
  const profile = hourlyProfile();
  const total = profile.reduce((sum, p) => sum + p.weight, 0);
  if (!total) return 0;
  const highRisk = profile.filter((p) => HIGH_RISK_HOURS.includes(p.hour)).reduce((sum, p) => sum + p.weight, 0);
  return Math.round((highRisk / total) * 100);
}

export { computeHotspots, nearestHotspotKm, hourlyProfile, haversineKm, summarizeSightings, highRiskHourSharePct };
