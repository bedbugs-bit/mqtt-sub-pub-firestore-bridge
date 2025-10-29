# GCP MQTT Firestore Bridge

A lightweight Node.js service that connects ESP32 IoT devices to **Google Cloud Firestore** via **HiveMQ MQTT broker** 
It is a serverless architecture using **Cloud Run** for telemetry ingestion and persistence in Firestore. It provides a REST endpoint for sending(publishing) commands from Web/Mobile devices to ESP32 IoT device.

## Features
- Secure MQTT connection to (TLS) to GCP
- Real-time telemetry ingestion
- Firestore persistence
- Serverless architecture
- REST endpoint for command publishing
- Use case: ESP32 microcontroller published telemetry to GCP Firestore via HiveMQTT broker

## Quick start

1. Copy the example env and fill in values:

    ```bash
    cp .env.example .env
    # Edit .env and add your MQTT broker + Firestore credentials
    ```

2. Install dependencies:

    ```bash
    npm install
    ```

3. Run the service locally:

    ```bash
    npm start
    ```

    The service will start an HTTP server (default port `8080`) and attempt to connect to the MQTT broker.


## Endpoints
- `GET /` — service health endpoint 
- `GET /send/:deviceId/:cmd` — sends `{ action: <cmd> }` command to topic `devices/{deviceId}/command`

## Data storage
Messages published to topics matching are expected to have JSON payloads. Each message is stored in the Firestore collection with fields

Note: If a message payload is not valid JSON, it will be logged and ignored.


## Deployment notes (Cloud Run)

1. Set environment variables in your Cloud Run service .
2. Assign a service account with Firestore permissions to the Cloud Run service.
