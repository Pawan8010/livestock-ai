import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  CloudOff,
  Gauge,
  HeartPulse,
  Layers,
  MapPin,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload as UploadIcon,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CountUp from "../components/CountUp";
import useScrollReveal from "../hooks/useScrollReveal";
import { getBreeds, getHealth } from "../services/api";
import { Badge, Button, Card, CardBody } from "../components/ui";

const HERO_SHOWCASE = [
  {
    name: "Murrah Buffalo",
    code: "Buffalo_Murrah",
    origin: "Rohtak & Hisar, Haryana",
    yield: "10–16 L / day",
    confidence: "94% avg",
    image: "/src/assets/images/murrah_buffalo_sample_1795837631921.jpg",
  },
  {
    name: "Gir Cattle",
    code: "Cattle_Gir",
    origin: "Gir Forest, Gujarat",
    yield: "10–15 L / day",
    confidence: "92% avg",
    image: "/src/assets/images/gir_cattle_sample_1795837633052.jpg",
  },
  {
    name: "Kankrej Cattle",
    code: "Cattle_Kankrej",
    origin: "Banaskantha, Gujarat",
    yield: "6–10 L / day",
    confidence: "90% avg",
    image: "/src/assets/images/kankrej_cattle_sample_1795837632895.jpg",
  },
  {
    name: "Sahiwal Cattle",
    code: "Cattle_Sahiwal",
    origin: "Punjab & Rajasthan Border",
    yield: "8–12 L / day",
    confidence: "91% avg",
    image: "/src/assets/images/sahiwal_cattle_sample_1795837634178.jpg",
  },
];

const FEATURES = [
  {
    icon: ScanLine,
    title: "Photo identification",
    body: "Upload a picture and get the breed, its confidence, sharpness verification (≥ 250.0), and the runners-up the model considered.",
  },
  {
    icon: Camera,
    title: "Live camera & herd simulation",
    body: "Point a device camera at an animal or stream live field frames to read the breed, livestock gate status, and latency in real time.",
  },
  {
    icon: HeartPulse,
    title: "Husbandry guidance",
    body: "Milk yield, climate fit, feed ration, and disease risk profiles tailored for Indian cattle and buffalo conditions.",
  },
  {
    icon: Layers,
    title: "Crossbreed reading",
    body: "When the top two predictions are close, the genetic percentage split is shown instead of forcing a single label.",
  },
  {
    icon: MapPin,
    title: "Home tract breed map",
    body: "See where your identifications happened and explore the indigenous home tracts across Gujarat, Haryana, Punjab, and Tamil Nadu.",
  },
  {
    icon: Gauge,
    title: "Calibrated livestock gate",
    body: "Enforces a 75% minimum prediction confidence and 0.12 livestock gate threshold so weak guesses are never dressed up as facts.",
  },
];

const STEPS = [
  { title: "Capture", body: "Take a side-on photo in daylight, pick a verified sample, or open the live scanner." },
  { title: "Identify", body: "The vision pipeline checks sharpness and returns the breed with confidence and alternatives." },
  { title: "Act", body: "Read the care guide for that breed, consult the AI Vet Clinic, or list in the verified marketplace." },
];

function Section({ id, children, className = "" }) {
  const [ref, visible] = useScrollReveal();
  return (
    <section id={id} ref={ref} className={`section reveal-section ${visible ? "reveal-visible" : ""} ${className}`.trim()}>
      {children}
    </section>
  );
}

export default function Home() {
  const [breedCount, setBreedCount] = useState(null);
  const [modelLoaded, setModelLoaded] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getBreeds()
      .then((data) => !cancelled && data?.count && setBreedCount(data.count))
      .catch(() => {});

    getHealth()
      .then((data) => !cancelled && setModelLoaded(Boolean(data?.model_loaded)))
      .catch(() => !cancelled && setModelLoaded(false));

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="marketing">
      <Navbar />

      <section className="hero">
        <div className="container">
          <span className="hero__badge">
            <Sparkles size={15} aria-hidden="true" />
            Indian cattle &amp; buffalo breed recognition
          </span>

          <h1 className="text-display">
            Know the breed.
            <br />
            <span className="text-gradient">Know the care.</span>
          </h1>

          <p className="hero__lede">
            Identify Indian cattle and buffalo from a photo or a live camera feed, then get
            husbandry guidance written for the breed in front of you — milk yield, climate fit,
            feed and disease risk.
          </p>

          <div className="hero__cta">
            <Button to="/upload" variant="primary" size="xl" icon={UploadIcon}>
              Identify a breed now
            </Button>
            <Button to="/camera" variant="secondary" size="xl" icon={Camera}>
              Try the live scanner
            </Button>
            <Button to="/dashboard" variant="ghost" size="xl" iconRight={ArrowRight}>
              Open dashboard
            </Button>
          </div>

          <div className="row row--wrap" style={{ justifyContent: "center", marginTop: "var(--space-8)" }}>
            {breedCount && (
              <Badge tone="brand" size="lg">
                <CountUp value={breedCount} /> breeds recognised
              </Badge>
            )}
            {modelLoaded !== null && (
              <Badge tone={modelLoaded ? "success" : "warning"} size="lg" dot pulse={modelLoaded}>
                {modelLoaded ? "Model online · Gate active" : "Model not loaded"}
              </Badge>
            )}
            <Badge tone="neutral" size="lg">
              Min confidence 75% · Blur gate 250.0
            </Badge>
          </div>

          <div className="hero-showcase" aria-label="Featured Indian livestock breeds">
            {HERO_SHOWCASE.map((item) => (
              <Link
                key={item.code}
                to="/upload"
                className="showcase-card"
                style={{ textDecoration: "none" }}
              >
                <div className="showcase-card__media">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="showcase-card__img"
                    loading="eager"
                  />
                  <span className="showcase-card__tag">{item.confidence}</span>
                </div>
                <div className="showcase-card__body">
                  <div className="showcase-card__title">{item.name}</div>
                  <div className="showcase-card__meta">
                    <span>{item.origin}</span>
                    <Badge tone="brand" size="sm">{item.yield}</Badge>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Section id="features">
        <div className="container">
          <div className="section__head">
            <h2 className="section__title">Everything you need to work a mixed herd</h2>
            <p className="section__lede">
              Built around one thing: telling you what animal you are looking at, and what it needs.
            </p>
          </div>

          <div className="grid grid--3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <Card key={title} className="feature-card" interactive>
                <CardBody>
                  <span className="feature-card__icon">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className="feature-card__title">{title}</h3>
                  <p className="feature-card__body">{body}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </Section>

      <Section id="how">
        <div className="container">
          <div className="section__head">
            <h2 className="section__title">Three steps, start to answer</h2>
          </div>

          <div className="grid grid--3 steps">
            {STEPS.map((step, index) => (
              <Card key={step.title}>
                <CardBody>
                  <span className="step__num">{index + 1}</span>
                  <h3 className="feature-card__title">{step.title}</h3>
                  <p className="feature-card__body">{step.body}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </Section>

      <Section id="accuracy">
        <div className="container container--narrow">
          <div className="section__head">
            <h2 className="section__title">Where it is honest about its limits</h2>
          </div>

          <div className="stack stack--4">
            <Card>
              <CardBody>
                <div className="row row--start">
                  <span className="feature-card__icon" style={{ marginBottom: 0 }}>
                    <ShieldCheck size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="feature-card__title">Calibrated livestock &amp; blur gates</h3>
                    <p className="feature-card__body">
                      Every upload and real-time frame is checked against the 250.0 sharpness threshold
                      and 0.12 livestock gate before breed inference runs.
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <div className="row row--start">
                  <span className="feature-card__icon" style={{ marginBottom: 0 }}>
                    <Gauge size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="feature-card__title">Hard pairs stay transparent</h3>
                    <p className="feature-card__body">
                      Closely related breeds like Sahiwal and Red Sindhi, or Murrah and Mehsana,
                      report top-3 probabilities and crossbreed percentages so you can inspect the margin.
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <div className="row row--start">
                  <span className="feature-card__icon" style={{ marginBottom: 0 }}>
                    <CloudOff size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="feature-card__title">Hybrid Gemini Vision + deterministic engine</h3>
                    <p className="feature-card__body">
                      Combines multimodal Gemini 2.5 Flash vision analysis with a deterministic
                      44-breed classifier and full Indian husbandry knowledge base.
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      </Section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <h2 className="cta-band__title">Start identifying in under a minute</h2>
            <p className="cta-band__lede">
              Upload a photo, test a verified Indian breed sample, or stream the real-time camera scanner.
            </p>
            <div className="row" style={{ justifyContent: "center" }}>
              <Button to="/upload" variant="primary" size="lg" iconRight={ArrowRight}>
                Open breed analyser
              </Button>
              <Button to="/marketplace" variant="secondary" size="lg">
                Browse verified marketplace
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
