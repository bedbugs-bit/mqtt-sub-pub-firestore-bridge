// index.js (Firebase Cloud Function)

const functions = require('firebase-functions');
const mqtt = require('mqtt');
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
admin.initializeApp();

// --- CONFIGURATION ---
// Broker URL for the secure connection (TLS/SSL)
const MQTT_BROKER_URL = 'tls://df8fb88676714b18b69e81cf82dee7dd.s1.eu.hivemq.cloud:8883';

// Use Firebase Secrets for secure credential management
const MQTT_USERNAME = process.env.HIVEMQ_USERNAME;
const MQTT_PASSWORD = process.env.HIVEMQ_PASSWORD; 

// The specific Firestore document to watch
const FIRESTORE_PATH = 'device_readings/FcIK76OWDcVeNcX9YuKxH'; 

// The target device ID (from the document content)
const TARGET_DEVICE_ID = 'D4_BC_49_57_42_CC'; 

// The topic to publish the alarm command to (matching the ESP32's subscription)
const MQTT_COMMAND_TOPIC = `devices/${TARGET_DEVICE_ID}/command`; 
// ---------------------

/**
 * Triggers every time the specified Firestore document is updated.
 * It publishes the new data as a JSON command to the HiveMQ broker.
 */
exports.publishUpdateToEsp32 = functions.firestore
    .document(FIRESTORE_PATH)
    .onUpdate(async (change, context) => {
        
        // 1. Get the new data from the document
        const newValue = change.after.data();
        
        // 2. Format the payload for the receiving ESP32
        const payloadObject = {
            action: "UPDATE_DISPLAY", // Custom command for the ESP32 to recognize
            temp: newValue.temp,      // Temperature reading
            motion: newValue.motion,  // PIR motion status
            timestamp: newValue.timestamp 
        };
        
        const payload = JSON.stringify(payloadObject);
        console.log(`Firestore change detected. Publishing payload to ${MQTT_COMMAND_TOPIC}: ${payload}`);

        // 3. MQTT Connection Options
        const options = {
            username: MQTT_USERNAME,
            password: MQTT_PASSWORD,
            // rejectUnauthorized: false is often needed when connecting from server environments
            // to brokers using certain TLS certificates (like HiveMQ Cloud Basic)
            rejectUnauthorized: false, 
            clientId: `cf-display-sender-${Date.now()}` // Unique ID for this function instance
        };

        const client = mqtt.connect(MQTT_BROKER_URL, options);

        // 4. Handle Connection and Publish
        client.on('connect', () => {
            console.log('Successfully connected to HiveMQ Cloud.');
            
            // Publish the message with QoS 1 (At Least Once delivery)
            client.publish(MQTT_COMMAND_TOPIC, payload, { qos: 1, retain: false }, (error) => {
                if (error) {
                    console.error('MQTT Publish error:', error);
                } else {
                    console.log('Message published successfully. Disconnecting.');
                }
                client.end(); // Disconnect promptly
            });
        });

        client.on('error', (err) => {
            console.error('MQTT Connection/Client Error:', err);
            client.end();
        });
        
        // Ensure the Cloud Function waits for the publish/disconnect before completing
        return new Promise(resolve => client.on('end', resolve));
    });
