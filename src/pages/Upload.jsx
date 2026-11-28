import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Cpu,
  ImageUp,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  SunMedium,
  Target,
  X,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PageHeader from "../components/layout/PageHeader";
import { getBreeds, predictBreed } from "../services/api";
import { useLanguage } from "../context/LanguageContext";
import { formatBreed } from "../utils/helpers";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Progress,
  SkeletonText,
} from "../components/ui";

const MAX_BYTES = 10 * 1024 * 1024;

const VERIFIED_SAMPLES = [
  {
    id: "murrah",
    label: "Murrah Buffalo",
    sub: "Haryana · 10–16 L/day",
    fileName: "murrah_buffalo_sample.jpg",
    url: "/src/assets/images/murrah_buffalo_sample_1795837631921.jpg",
  },
  {
    id: "gir",
    label: "Gir Cattle",
    sub: "Gujarat · 10–15 L/day",
    fileName: "gir_cattle_sample.jpg",
    url: "/src/assets/images/gir_cattle_sample_1795837633052.jpg",
  },
  {
    id: "kankrej",
    label: "Kankrej Cattle",
    sub: "Banaskantha · 6–10 L/day",
    fileName: "kankrej_cattle_sample.jpg",
    url: "/src/assets/images/kankrej_cattle_sample_1795837632895.jpg",
  },
  {
    id: "sahiwal",
    label: "Sahiwal Cattle",
    sub: "Punjab · 8–12 L/day",
    fileName: "sahiwal_cattle_sample.jpg",
    url: "/src/assets/images/sahiwal_cattle_sample_1795837634178.jpg",
  },
];

const PHOTO_TIPS = [
  { icon: SunMedium, title: "Bright, even light", text: "Daylight works best. Avoid deep shade and strong backlight." },
  { icon: Target, title: "Only livestock in frame", text: "Use a clear cow, bull, calf, or buffalo photo. Other images are rejected." },
  { icon: ShieldCheck, title: "Hold steady (Blur gate ≥ 250.0)", text: "Motion blur is checked automatically before breed classification." },
];

/** Breeds the loaded model can actually predict. */
function BreedList() {
  const [breeds, setBreeds] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getBreeds()
      .then((data) => !cancelled && setBreeds(data?.breeds ?? []))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return <p className="text-sm text-muted">Could not reach the backend.</p>;
  if (!breeds) return <SkeletonText lines={4} />;
  if (!breeds.length) return <p className="text-sm text-muted">No model loaded yet.</p>;

  return (
    <div className="stack stack--3">
      {breeds.slice(0, 10).map((breed) => (
        <div key={breed.name} className="row row--between">
          <div style={{ minWidth: 0 }}>
            <div className="text-sm" style={{ fontWeight: "var(--weight-medium)" }}>
              {formatBreed(breed.name)}
            </div>
            {breed.origin && <div className="text-xs text-muted text-truncate">{breed.origin}</div>}
          </div>
          {breed.milk_yield && <Badge tone="neutral">{breed.milk_yield}</Badge>}
        </div>
      ))}
      {breeds.length > 10 && (
        <p className="text-xs text-muted">+ {breeds.length - 10} more Indian cattle &amp; buffalo breeds</p>
      )}
    </div>
  );
}

export default function UploadPage() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { t } = useLanguage();

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [samplePreviewUrl, setSamplePreviewUrl] = useState(null);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorKind, setErrorKind] = useState("error");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);

  const acceptFile = useCallback(
    (selected, sampleId = null, staticUrl = null) => {
      if (!selected || !selected.type.startsWith("image/")) {
        setError("Please select a valid image file: JPG, PNG or WEBP.");
        return;
      }
      if (selected.size > MAX_BYTES) {
        setError("Image must be smaller than 10 MB.");
        return;
      }

      setPreview((old) => {
        if (old && old.startsWith("blob:")) URL.revokeObjectURL(old);
        return staticUrl || URL.createObjectURL(selected);
      });
      setSamplePreviewUrl(staticUrl);
      setActiveSampleId(sampleId);
      setError("");
      setErrorKind("error");
      setFile(selected);
    },
    []
  );

  const selectSample = async (sample) => {
    try {
      setError("");
      setActiveSampleId(sample.id);
      const response = await fetch(sample.url);
      const blob = await response.blob();
      const sampleFile = new File([blob], sample.fileName, { type: blob.type || "image/jpeg" });
      acceptFile(sampleFile, sample.id, sample.url);
    } catch {
      setError("Could not load sample image.");
    }
  };

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      setDragging(false);
      acceptFile(event.dataTransfer.files[0]);
    },
    [acceptFile]
  );

  const reset = () => {
    setPreview((old) => {
      if (old && old.startsWith("blob:")) URL.revokeObjectURL(old);
      return null;
    });
    setFile(null);
    setActiveSampleId(null);
    setError("");
    setErrorKind("error");
    setProgress(0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      setError("Please select an image first.");
      setErrorKind("error");
      return;
    }

    setLoading(true);
    setError("");
    setErrorKind("error");
    setProgress(12);

    const timer = setInterval(() => setProgress((v) => (v >= 88 ? v : v + 8)), 180);

    try {
      const result = await predictBreed(file);
      clearInterval(timer);
      setProgress(100);
      navigate("/result", { state: { result, previewUrl: samplePreviewUrl || preview } });
    } catch (err) {
      clearInterval(timer);
      setProgress(0);
      const detail = err?.response?.data?.detail;
      if (detail?.error === "image_too_blurry") {
        setErrorKind("blurry");
        setError("That image is too blurry to classify. Try better light or a steadier shot.");
      } else if (detail?.error === "unsupported_breed") {
        setErrorKind("uncertain");
        setError(
          "Livestock was detected, but the breed could not be confirmed reliably. " +
          "This photo was not saved as a breed result."
        );
      } else if (detail?.error === "not_livestock") {
        setErrorKind("error");
        setError(detail.message || "Please upload an image that clearly contains a cow, bull, calf, or buffalo.");
      } else if (err?.response?.status === 503) {
        setErrorKind("error");
        setError("No model is loaded on the server yet, so no breed can be predicted.");
      } else {
        setErrorKind("error");
        setError(typeof detail === "string" ? detail : "Prediction failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title={t("upload")}>
      <PageHeader
        eyebrow="Breed analysis"
        title="Identify a breed from a photo"
        subtitle="Upload a clear cow or buffalo image, or click a verified field sample below. The model enforces the 250.0 blur gate and 75% confidence threshold."
        actions={
          <>
            <Button to="/camera" variant="secondary" icon={Camera}>
              Live scanner
            </Button>
            <Button to="/history" variant="ghost" icon={ClipboardList}>
              {t("history")}
            </Button>
          </>
        }
      />

      <form onSubmit={handleSubmit} className="upload-grid">
        <div className="stack stack--4">
          <div
            className={[
              "dropzone",
              dragging && "dropzone--active",
              preview && "dropzone--has-file",
            ]
              .filter(Boolean)
              .join(" ")}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => !preview && inputRef.current?.click()}
            onKeyDown={(e) => {
              if (!preview && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            role={preview ? undefined : "button"}
            tabIndex={preview ? undefined : 0}
            aria-label={preview ? undefined : "Choose an image to analyse"}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="visually-hidden"
              onChange={(event) => acceptFile(event.target.files[0])}
            />

            {preview ? (
              <img src={preview} alt="Selected livestock" className="dropzone__preview" />
            ) : (
              <>
                <span className="dropzone__icon">
                  <ImageUp size={28} aria-hidden="true" />
                </span>
                <p className="dropzone__title">Drop a cow or buffalo photo here</p>
                <p className="dropzone__hint">or click to browse — JPG, PNG or WEBP, up to 10 MB</p>
              </>
            )}
          </div>

          {file && (
            <div className="row row--between">
              <span className="row text-sm text-muted">
                <CheckCircle2 size={15} style={{ color: "var(--success)" }} aria-hidden="true" />
                <span className="text-truncate" style={{ maxWidth: "28ch" }}>{file.name}</span>
                <span>· {(file.size / (1024 * 1024)).toFixed(2)} MB</span>
              </span>
              <Badge tone="brand">Gate Ready · Blur ≥ 250.0</Badge>
            </div>
          )}

          <div className="row row--wrap">
            {preview ? (
              <>
                <Button type="submit" variant="primary" icon={Search} loading={loading}>
                  Analyse breed
                </Button>
                <Button variant="secondary" icon={RefreshCw} onClick={() => inputRef.current?.click()}>
                  Change
                </Button>
                <Button variant="ghost" icon={X} onClick={reset}>
                  Remove
                </Button>
              </>
            ) : (
              <Button variant="primary" icon={ImageUp} onClick={() => inputRef.current?.click()}>
                Browse image
              </Button>
            )}
          </div>

          {loading && (
            <div className="stack stack--2">
              <div className="row row--between text-sm text-muted">
                <span>Running livestock gate, sharpness check, and breed classifier…</span>
                <strong className="text-mono">{progress}%</strong>
              </div>
              <Progress value={progress} label="Analysis progress" />
            </div>
          )}

          {error && (
            <Alert
              tone={errorKind === "uncertain" ? "warning" : "danger"}
              title={
                errorKind === "uncertain"
                  ? "Livestock detected, breed not confirmed"
                  : errorKind === "blurry"
                    ? "Image rejected: too blurry"
                    : "Could not analyse that image"
              }
            >
              {error}
            </Alert>
          )}

          <Card>
            <CardHeader
              title="Try a verified Indian breed sample"
              subtitle="Click any specimen to load it into the analyser and inspect its full breed prediction & husbandry report"
              actions={<Sparkles size={16} style={{ color: "var(--brand-text)" }} aria-hidden="true" />}
            />
            <CardBody>
              <div className="sample-strip">
                {VERIFIED_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => selectSample(sample)}
                    className={`sample-tile ${activeSampleId === sample.id ? "sample-tile--active" : ""}`.trim()}
                  >
                    <img src={sample.url} alt={sample.label} className="sample-tile__img" />
                    <div className="sample-tile__info">
                      <div className="sample-tile__name">{sample.label}</div>
                      <div className="sample-tile__sub">{sample.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        <aside className="stack stack--4">
          <Card>
            <CardHeader title="Photo checklist" subtitle="What makes a photo classifiable" />
            <CardBody>
              <div className="stack stack--4">
                {PHOTO_TIPS.map(({ icon: Icon, title, text }) => (
                  <div key={title} className="fact">
                    <span className="fact__icon">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <div>
                      <div className="fact__value" style={{ marginTop: 0 }}>{title}</div>
                      <p className="text-sm text-muted">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Breeds this model knows"
              subtitle="84 indigenous cattle & buffalo classes loaded with care profiles"
              actions={<Cpu size={16} style={{ color: "var(--text-muted)" }} aria-hidden="true" />}
            />
            <CardBody>
              <BreedList />
            </CardBody>
          </Card>
        </aside>
      </form>
    </AppShell>
  );
}
