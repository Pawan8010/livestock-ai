import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Droplets, HeartPulse, Inbox, Search, Sparkles, Sun, Upload as UploadIcon } from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PageHeader from "../components/layout/PageHeader";
import {
  getBreeds,
  getPredictionHistory,
  seedSamplePredictions,
  subscribeRealtimeStream,
} from "../services/api";
import { useLanguage } from "../context/LanguageContext";
import { formatBreed } from "../utils/helpers";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  Skeleton,
  Stat,
} from "../components/ui";

export default function MyHerd() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [history, setHistory] = useState([]);
  const [breedInfo, setBreedInfo] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [seeding, setSeeding] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadAll = () => {
      Promise.allSettled([getPredictionHistory({ limit: 100 }), getBreeds()])
        .then(([historyRequest, breedsRequest]) => {
          if (cancelled) return;
          if (historyRequest.status !== "fulfilled") {
            setError("Could not load your herd. Check that the LivestockAI API is running, then refresh this page.");
            return;
          }

          const historyData = historyRequest.value;
          const breedData = breedsRequest.status === "fulfilled" ? breedsRequest.value : null;
          setHistory(historyData.predictions || []);
          const table = {};
          (breedData?.breeds || []).forEach((breed) => {
            table[breed.name] = breed;
          });
          setBreedInfo(table);
          setError("");
        })
        .catch(() => !cancelled && setError("Could not load your herd. Check that the LivestockAI API is running, then refresh this page."))
        .finally(() => !cancelled && setLoading(false));
    };

    loadAll();
    const unsubscribe = subscribeRealtimeStream({
      onPrediction: (rec) => {
        if (!cancelled && rec) {
          setHistory((prev) => [rec, ...prev.filter((r) => r.id !== rec.id)]);
        }
      },
      onRealtimeScan: (rec) => {
        if (!cancelled && rec?.saved) {
          setHistory((prev) => [rec, ...prev.filter((r) => r.id !== rec.id)]);
        }
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const loadSampleData = async () => {
    setSeeding(true);
    setError("");
    try {
      const seeded = await seedSamplePredictions();
      const [historyData, breedData] = await Promise.all([
        getPredictionHistory({ limit: 100 }),
        getBreeds().catch(() => null),
      ]);
      setHistory(historyData.predictions || []);
      const table = {};
      (breedData?.breeds || []).forEach((breed) => {
        table[breed.name] = breed;
      });
      setBreedInfo(table);
      setNotice(
        seeded.created
          ? `${seeded.created} sample records loaded across ${seeded.total_supported_breeds} supported breeds. Each breed has ${seeded.records_per_breed} dated records, marked as sample in History.`
          : `Sample records are already loaded for all ${seeded.total_supported_breeds} supported breeds.`
      );
    } catch {
      setError("Could not load sample data. Confirm the local API is running, then try again.");
    } finally {
      setSeeding(false);
    }
  };

  const groups = useMemo(() => {
    const byBreed = new Map();

    history.forEach((row) => {
      const breed = row.primary_breed;
      if (!breed) return;

      const entry = byBreed.get(breed) ?? {
        breed,
        count: 0,
        confidenceSum: 0,
        lastSeen: null,
        latestRecord: row,
      };
      entry.count += 1;
      entry.confidenceSum += (row.confidence || 0) > 1 ? row.confidence : (row.confidence || 0) * 100;

      const seen = new Date(row.timestamp || row.created_at);
      if (!Number.isNaN(seen.getTime()) && (!entry.lastSeen || seen > entry.lastSeen)) {
        entry.lastSeen = seen;
        entry.latestRecord = row;
      }

      byBreed.set(breed, entry);
    });

    return [...byBreed.values()]
      .map((entry) => ({ ...entry, avgConfidence: Math.round(entry.confidenceSum / entry.count) }))
      .sort((a, b) => b.count - a.count);
  }, [history]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return groups;
    return groups.filter((group) => formatBreed(group.breed).toLowerCase().includes(needle));
  }, [groups, query]);

  return (
    <AppShell title={t("my_herd")}>
      <PageHeader
        eyebrow="Your animals"
        title={t("my_herd") || "My herd"}
        subtitle="Breeds you have identified, grouped from your scan history."
        actions={
          <>
            <Button variant="secondary" icon={Sparkles} loading={seeding} onClick={loadSampleData}>
              Load sample data
            </Button>
            <Button to="/upload" variant="primary" icon={UploadIcon}>
              Identify an animal
            </Button>
          </>
        }
      />

      <div className="stack stack--6">
        {error && <Alert tone="danger">{error}</Alert>}
        {notice && <Alert tone="info">{notice}</Alert>}

        <div className="grid grid--3">
          <Stat label="Distinct breeds" count={groups.length} loading={loading} />
          <Stat label="Total identifications" count={history.length} loading={loading} />
          <Stat
            label="Average confidence"
            count={
              groups.length
                ? Math.round(groups.reduce((sum, g) => sum + g.avgConfidence, 0) / groups.length)
                : 0
            }
            suffix="%"
            loading={loading}
          />
        </div>

        <Input
          icon={Search}
          placeholder={t("search_breed") || "Search breeds"}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search your herd"
        />

        {loading ? (
          <div className="grid grid--3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} height="11rem" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <Card>
            <CardBody>
              <EmptyState
                icon={Inbox}
                title={query ? "No breeds match that search" : "Your herd is empty"}
                action={
                  query ? (
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  ) : (
                    <div className="row row--wrap">
                      <Button variant="secondary" icon={Sparkles} loading={seeding} onClick={loadSampleData}>
                        Load sample data
                      </Button>
                      <Button to="/upload" variant="primary" icon={UploadIcon}>
                        Identify your first animal
                      </Button>
                    </div>
                  )
                }
              >
                {query
                  ? "Try a different breed name."
                  : "Every animal you identify is grouped here by breed, with its care guidance."}
              </EmptyState>
            </CardBody>
          </Card>
        ) : (
          <div className="grid grid--3">
            {visible.map((group) => {
              const info = breedInfo[group.breed] || {};
              return (
                <Card key={group.breed} interactive>
                  <CardHeader>
                    <div style={{ minWidth: 0 }}>
                      <h3 className="card__title">{formatBreed(group.breed)}</h3>
                      <p className="card__subtitle">
                        {group.count} {group.count === 1 ? "sighting" : "sightings"}
                        {group.lastSeen && ` · last ${group.lastSeen.toLocaleDateString()}`}
                      </p>
                    </div>
                    <Badge tone={group.avgConfidence >= 85 ? "success" : "neutral"}>
                      {group.avgConfidence}%
                    </Badge>
                  </CardHeader>

                  <CardBody>
                    <div className="stack stack--3">
                      {info.milk_yield && (
                        <div className="row text-sm">
                          <Droplets size={15} style={{ color: "var(--brand-text)" }} aria-hidden="true" />
                          <span className="text-muted">Milk</span>
                          <span className="spacer" />
                          <span>{info.milk_yield}</span>
                        </div>
                      )}
                      {info.climate && (
                        <div className="row text-sm">
                          <Sun size={15} style={{ color: "var(--brand-text)" }} aria-hidden="true" />
                          <span className="text-muted">Climate</span>
                          <span className="spacer" />
                          <span className="text-truncate" style={{ maxWidth: "16ch" }}>{info.climate}</span>
                        </div>
                      )}
                      {info.avg_weight_kg && (
                        <div className="row text-sm">
                          <Activity size={15} style={{ color: "var(--brand-text)" }} aria-hidden="true" />
                          <span className="text-muted">Avg weight</span>
                          <span className="spacer" />
                          <span>{info.avg_weight_kg} kg</span>
                        </div>
                      )}
                      {!info.milk_yield && !info.climate && (
                        <p className="text-sm text-muted">No care guidance recorded for this breed.</p>
                      )}
                      <div className="row row--wrap" style={{ gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
                        {group.latestRecord && (
                          <Button
                            size="sm"
                            variant="secondary"
                            iconRight={ArrowRight}
                            onClick={() =>
                              navigate("/result", {
                                state: {
                                  result: group.latestRecord,
                                  previewUrl: group.latestRecord.image_url,
                                },
                              })
                            }
                          >
                            Latest report
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={HeartPulse}
                          onClick={() => navigate("/clinic", { state: { breed: group.breed } })}
                        >
                          Ask AI Clinic
                        </Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
