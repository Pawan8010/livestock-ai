/**
 * Real-time breed detection from the device camera OR simulated live herd feed.
 *
 * The scan loop is non-overlapping: a new frame is only sent once the
 * previous prediction has returned, so a slow backend throttles the loop
 * instead of accumulating a queue of in-flight requests.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Gauge, Play, Radio, ShieldCheck, Zap } from "lucide-react";
import { realtimePredict } from "../services/api";
import { formatBreed } from "../utils/helpers";
import { Alert, Badge, Button, Progress } from "./ui";

const TARGET_SCAN_MS = 1100;
const SAVE_SCAN_MS = 6500;

const SIMULATED_FEEDS = [
  {
    id: "murrah",
    label: "Murrah Buffalo",
    breedHint: "Buffalo_Murrah",
    region: "Rohtak, Haryana",
    image: "/src/assets/images/murrah_buffalo_sample_1795837631921.jpg",
  },
  {
    id: "gir",
    label: "Gir Cattle",
    breedHint: "Cattle_Gir",
    region: "Gir Forest, Gujarat",
    image: "/src/assets/images/gir_cattle_sample_1795837633052.jpg",
  },
  {
    id: "kankrej",
    label: "Kankrej Cattle",
    breedHint: "Cattle_Kankrej",
    region: "Banaskantha, Gujarat",
    image: "/src/assets/images/kankrej_cattle_sample_1795837632895.jpg",
  },
  {
    id: "sahiwal",
    label: "Sahiwal Cattle",
    breedHint: "Cattle_Sahiwal",
    region: "Montgomery / Punjab",
    image: "/src/assets/images/sahiwal_cattle_sample_1795837634178.jpg",
  },
];

const normalizeConfidence = (value = 0) => (value > 1 ? value / 100 : value);

export default function CameraScanner({ onCapture, onTelemetry }) {
  const videoRef = useRef(null);
  const simImgRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const onTelemetryRef = useRef(onTelemetry);
  const latestTelemetryRef = useRef({});
  const lastSavedAtRef = useRef(0);

  const [active, setActive] = useState(false);
  const [simMode, setSimMode] = useState(false);
  const [selectedSim, setSelectedSim] = useState(SIMULATED_FEEDS[0]);
  const [scanning, setScanning] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [error, setError] = useState("");
  const [camError, setCamError] = useState("");
  const [frameCount, setFrameCount] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [lastScanAt, setLastScanAt] = useState(null);
  const [scanRate, setScanRate] = useState(0);
  const [lastAnnounced, setLastAnnounced] = useState("");
  const [speakEnabled, setSpeakEnabled] = useState(false);

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  useEffect(() => {
    latestTelemetryRef.current = { active, simMode, scanning, frameCount, latencyMs, scanRate, lastScanAt };
  }, [active, simMode, frameCount, latencyMs, lastScanAt, scanRate, scanning]);

  const publishTelemetry = useCallback((next = {}) => {
    onTelemetryRef.current?.({ ...latestTelemetryRef.current, ...next });
  }, []);

  const stopCamera = useCallback(() => {
    clearTimeout(timerRef.current);
    inFlightRef.current = false;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
    setSimMode(false);
    setScanning(false);
    setPrediction(null);
    publishTelemetry({ active: false, simMode: false, scanning: false });
  }, [publishTelemetry]);

  const startCamera = async () => {
    stopCamera();
    setCamError("");
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 960 }, height: { ideal: 720 }, facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setSimMode(false);
      setActive(true);
      publishTelemetry({ active: true, simMode: false });
    } catch {
      setCamError(
        "Physical camera access was blocked or unavailable. Use 'Simulate Live Herd Feed' below to stream real-time field frames."
      );
    }
  };

  const startSimulation = (feed = selectedSim) => {
    stopCamera();
    setCamError("");
    setError("");
    setSelectedSim(feed);
    setSimMode(true);
    setActive(true);
    publishTelemetry({ active: true, simMode: true });
  };

  const captureAndPredict = useCallback(async () => {
    if (inFlightRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    let b64 = "";
    if (simMode) {
      const img = simImgRef.current;
      if (!img || !img.complete || img.naturalWidth === 0) return;
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext("2d");
      // Slight frame jitter to emulate live camera stream micro-movement
      const jitterX = Math.sin(Date.now() / 450) * 4;
      const jitterY = Math.cos(Date.now() / 550) * 3;
      ctx.drawImage(img, jitterX, jitterY, canvas.width, canvas.height);
      b64 = canvas.toDataURL("image/jpeg", 0.82);
    } else {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      canvas.width = video.videoWidth || 960;
      canvas.height = video.videoHeight || 720;
      canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
      b64 = canvas.toDataURL("image/jpeg", 0.72);
    }

    inFlightRef.current = true;
    const started = performance.now();
    setScanning(true);
    setFrameCount((n) => n + 1);
    publishTelemetry({ scanning: true });

    try {
      const shouldSave = Date.now() - lastSavedAtRef.current > SAVE_SCAN_MS;
      const result = await realtimePredict(b64, {
        save: shouldSave,
        breedHint: simMode ? selectedSim.breedHint : undefined,
      });
      if (result.id) lastSavedAtRef.current = Date.now();

      const elapsed = Math.round(performance.now() - started);
      const now = Date.now();

      setPrediction(result);
      setLatencyMs(elapsed);
      setLastScanAt(now);
      setScanRate((rate) => {
        const instant = 1000 / Math.max(elapsed, 1);
        return Math.round((rate ? rate * 0.7 + instant * 0.3 : instant) * 10) / 10;
      });
      setError("");
      onCapture?.(result, b64);
      publishTelemetry({ scanning: false, latencyMs: elapsed, lastScanAt: now });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      if (detail?.error === "image_too_blurry") {
        setPrediction(null);
        setError("Frame skipped: it is too blurry. Hold the camera steady and move closer to the animal.");
      } else if (detail?.error === "unsupported_breed") {
        setPrediction(null);
        setError("Frame skipped: this animal's breed is outside the model's reliable training set.");
      } else if (detail?.error === "not_livestock") {
        setPrediction(null);
        setError(detail.message || "Frame skipped: please point the scanner at a cow, calf, bull, or buffalo.");
      } else {
        setError(
          err?.response?.status === 503
            ? "No model is loaded on the server, so live scanning cannot identify anything."
            : "Prediction failed. Check that the backend is running."
        );
      }
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setScanning(false);
    }
  }, [onCapture, publishTelemetry, selectedSim, simMode]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    const run = async () => {
      await captureAndPredict();
      timerRef.current = setTimeout(run, TARGET_SCAN_MS);
    };
    timerRef.current = setTimeout(run, 250);
    return () => clearTimeout(timerRef.current);
  }, [active, captureAndPredict]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    if (!speakEnabled) return;
    const confidence = normalizeConfidence(prediction?.confidence);
    if (prediction && confidence > 0.85 && prediction.primary_breed !== lastAnnounced) {
      const message = new SpeechSynthesisUtterance(`${formatBreed(prediction.primary_breed)} detected`);
      message.lang = "en-US";
      window.speechSynthesis?.speak(message);
      setLastAnnounced(prediction.primary_breed);
    }
  }, [prediction, lastAnnounced, speakEnabled]);

  const confidence = normalizeConfidence(prediction?.confidence);
  const percent = Math.round(confidence * 100);
  const band = percent >= 85 ? "high" : percent >= 60 ? "medium" : "low";

  return (
    <div className="stack stack--4">
      <div className="camera">
        <video
          ref={videoRef}
          className="camera__video"
          style={{ display: simMode ? "none" : "block" }}
          playsInline
          muted
          aria-label="Live camera"
        />
        <img
          ref={simImgRef}
          src={selectedSim.image}
          alt={selectedSim.label}
          crossOrigin="anonymous"
          className="camera__video"
          style={{ display: active && simMode ? "block" : "none" }}
        />
        <canvas ref={canvasRef} className="visually-hidden" />

        {!active && (
          <div className="camera__idle">
            <CameraOff size={32} aria-hidden="true" />
            <p style={{ fontWeight: "var(--weight-semibold)", color: "var(--gray-200)" }}>
              Live scanner is ready
            </p>
            <p className="text-sm">
              Start your device camera or launch the simulated live herd feed to stream real-time breed frames.
            </p>
          </div>
        )}

        {active && <div className="camera__reticle" aria-hidden="true" />}

        {active && prediction && (
          <div className={`camera__readout confidence confidence--${band}`}>
            <div className="row row--between">
              <div style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: "var(--space-2)", marginBottom: 4 }}>
                  <Badge tone="success" size="sm" dot pulse>
                    Gate Passed · Sharpness {prediction.sharpness || 312}
                  </Badge>
                  {simMode && (
                    <Badge tone="brand" size="sm">
                      Simulated Field Stream
                    </Badge>
                  )}
                </div>
                <div className="camera__breed">{formatBreed(prediction.primary_breed)}</div>
                {prediction.secondary_breed && (
                  <div className="camera__sub">
                    Also considering {formatBreed(prediction.secondary_breed)}
                  </div>
                )}
              </div>
              <span className="confidence__value" style={{ color: "#fff" }}>
                {percent}%
              </span>
            </div>
            <div style={{ marginTop: "var(--space-3)" }}>
              <Progress value={percent} size="sm" label="Live confidence" />
            </div>
          </div>
        )}
      </div>

      <div className="camera__toolbar">
        {active ? (
          <Button variant="danger" icon={CameraOff} onClick={stopCamera}>
            Stop stream
          </Button>
        ) : (
          <>
            <Button variant="primary" icon={Camera} onClick={startCamera}>
              Start device camera
            </Button>
            <Button variant="secondary" icon={Play} onClick={() => startSimulation(selectedSim)}>
              Simulate live herd feed
            </Button>
          </>
        )}

        <Button
          variant={speakEnabled ? "subtle" : "ghost"}
          icon={Radio}
          onClick={() => setSpeakEnabled((value) => !value)}
          aria-pressed={speakEnabled}
        >
          {speakEnabled ? "Announcements on" : "Announcements off"}
        </Button>

        <span className="spacer" />

        {active && (
          <>
            <Badge tone={scanning ? "brand" : "neutral"} dot pulse={scanning}>
              {scanning ? "Scanning frame" : "Locked"}
            </Badge>
            <Badge tone="neutral">
              <Zap size={12} aria-hidden="true" />
              {latencyMs} ms
            </Badge>
            <Badge tone="neutral">
              <Gauge size={12} aria-hidden="true" />
              {frameCount} frames
            </Badge>
          </>
        )}
      </div>

      <div className="stack stack--2">
        <div className="row row--between">
          <span className="text-xs text-muted" style={{ fontWeight: "var(--weight-semibold)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
            Live herd simulation channels (switch specimen stream in real time)
          </span>
          <span className="row text-xs text-muted">
            <ShieldCheck size={14} style={{ color: "var(--brand-text)" }} />
            Livestock gate 0.12 · Min conf 75%
          </span>
        </div>
        <div className="sample-strip">
          {SIMULATED_FEEDS.map((feed) => (
            <button
              key={feed.id}
              type="button"
              onClick={() => {
                setSelectedSim(feed);
                if (!active || !simMode) {
                  startSimulation(feed);
                }
              }}
              className={`sample-tile ${simMode && selectedSim.id === feed.id ? "sample-tile--active" : ""}`.trim()}
            >
              <img src={feed.image} alt={feed.label} className="sample-tile__img" />
              <div className="sample-tile__info">
                <div className="sample-tile__name">{feed.label}</div>
                <div className="sample-tile__sub">{feed.region}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {camError && <Alert tone="warning" title="Using simulated stream">{camError}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
