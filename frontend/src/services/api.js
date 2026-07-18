import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 15000,
});

export const getSensorStatus = () => api.get("/sensors/status").then((r) => r.data);
export const getAlerts = () => api.get("/alerts").then((r) => r.data);

export const getSplunkQueries = () => api.get("/splunk/queries").then((r) => r.data);
export const runSplunkQuery = (key) => api.get(`/splunk/search?query=${key}`).then((r) => r.data);

export const simulateHubFailure = (hubId) => api.post("/simulate/hub-failure", { hubId }).then((r) => r.data);
export const simulateHubRecover = (hubId) => api.post("/simulate/hub-recover", { hubId }).then((r) => r.data);
export const simulateHerderPosition = (lat, lng, hour) =>
  api.post("/simulate/herder-position", { lat, lng, hour }).then((r) => r.data);
export const getHotspots = () => api.get("/simulate/hotspots").then((r) => r.data);

export const getDuoSession = () => api.get("/duo/session").then((r) => r.data);

export const getActivity = () => api.get("/activity").then((r) => r.data);

export const blinkMerakiDevice = (serial) => api.post(`/meraki/devices/${serial}/blink`).then((r) => r.data);
