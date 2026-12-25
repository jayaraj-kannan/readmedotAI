import { readFileSync, writeFileSync } from "node:fs";
const path = "ios/App/App/capacitor.config.json";
const config = JSON.parse(readFileSync(path));
config.server = { url: "http://localhost:5173" };
writeFileSync(path, JSON.stringify(config, null, 2));
