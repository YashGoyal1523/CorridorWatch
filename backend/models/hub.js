// Village hubs along the Moharli corridor. "mohurli-gate" is mapped onto a
// real Meraki Always-On sandbox device (see routes/meraki.js); the rest are
// simulated relay hubs for the other two villages in the corridor.
const HUBS = [
  {
    id: "hub-mohurli-gate",
    name: "Village Hub - Mohurli",
    village: "Moharli Gate",
    lat: 20.2333,
    lng: 79.3667,
    merakiMapped: true, // SIMULATED FOR DEMO: real device data, simulated failure trigger
  },
  {
    id: "hub-mudholi",
    name: "Village Hub - Mudholi",
    village: "Mudholi",
    lat: 20.2201,
    lng: 79.3552,
    merakiMapped: false,
  },
  {
    id: "hub-bhagwanpur",
    name: "Village Hub - Bhagwanpur",
    village: "Bhagwanpur",
    lat: 20.2417,
    lng: 79.3701,
    merakiMapped: false,
  },
  {
    id: "hub-kantapeth",
    name: "Village Hub - Kantapeth",
    village: "Kantapeth",
    lat: 20.2093,
    lng: 79.3819,
    merakiMapped: false,
  },
];

function getHubs() {
  return HUBS;
}

function getHubById(id) {
  return HUBS.find((h) => h.id === id);
}

export { getHubs, getHubById };
