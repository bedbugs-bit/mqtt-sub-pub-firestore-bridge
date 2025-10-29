import mqtt from "mqtt";
import { Firestore } from "@google-cloud/firestore";
import express from "express";


// Load environment variables from .env file
import dotenv from "dotenv";
dotenv.config();

// Initialize Firestore client. When using a service account JSON file,
const db = new Firestore();

// MQTT configuration from environment variables
const mqttUrl = process.env.MQTT_URL ;
const options = {
  username: process.env.MQTT_USERNAME ,
  password: process.env.MQTT_PASSWORD ,
  port: Number(process.env.MQTT_PORT),
};
// validate MQTT_URL before connecting
if (!mqttUrl || mqttUrl.trim() === "") {
  console.error(
    "Missing or empty MQTT_URL. Set MQTT_URL in your environment or in a .env file. Example: mqtts://broker.example.com:8883"
  );
  process.exit(1);
}
if (!/^mqtts?:\/\//.test(mqttUrl)) {
  console.error("MQTT_URL must start with mqtt:// or mqtts://");
  process.exit(1);
}
const client = mqtt.connect(mqttUrl, options);

client.on("connect", () => {
  console.log("Connected to HiveMQ Cloud");

  // Subscribe to all device topics
  // Topic format: devices/{deviceId}/data
  client.subscribe("devices/+/data", () => {
    console.log("Subscribed to devices/+/data");
  });
});

// Handle incoming sensor data for the topics that have been subscribed to
client.on("message", async (topic, message) => {
  const payload = message.toString();
  console.log(`${topic}: ${payload}`);

  try {
    const data = JSON.parse(payload);
    const deviceId = topic.split("/")[1];

    await db.collection("device_readings").add({
      deviceId,
      ...data,
      timestamp: Date.now(),
    });

    console.log(`Stored data for ${deviceId}`);
  } catch (err) {
    console.error("Failed to process message:", err);
  }
});

// function to send a command to a device
async function sendCommand(deviceId, command) {
  // Topic format: devices/{deviceId}/command
  const topic = `devices/${deviceId}/command`;
  client.publish(topic, JSON.stringify(command));
  console.log(`Sent command to ${deviceId}:`, command);
}

// Export HTTP server so Cloud Run stays alive
const app = express();

app.get("/", (req, res) => res.send("MQTT bridge running"));
app.get("/send/:deviceId/:cmd", (req, res) => {
  const { deviceId, cmd } = req.params;
  // Send command to device
  sendCommand(deviceId, { action: cmd });
  res.send(`Command sent to ${deviceId}: ${cmd}`);
});

app.listen(process.env.PORT || 8080);
