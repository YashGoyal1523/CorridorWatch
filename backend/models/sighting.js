// Data access for the synthetic sighting dataset (SIMULATED FOR DEMO / synthetic,
// see backend/data/syntheticSightings.json meta block for provenance notes).
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(readFileSync(path.join(__dirname, "../data/syntheticSightings.json"), "utf-8"));

function getAllSightings() {
  return dataset.sightings;
}

export { getAllSightings };
