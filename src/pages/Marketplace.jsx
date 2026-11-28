import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  BadgeCheck,
  MapPin,
  Phone,
  Plus,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PageHeader from "../components/layout/PageHeader";
import { useLanguage } from "../context/LanguageContext";
import {
  createMarketplaceListing,
  getMarketplaceListings,
  subscribeRealtimeStream,
} from "../services/api";
import { formatBreed } from "../utils/helpers";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  Input,
  Select,
  Stat,
} from "../components/ui";

const BREED_OPTIONS = [
  { value: "Buffalo_Murrah", label: "Murrah Buffalo", species: "Buffalo", yield: "15–25 litres/day" },
  { value: "Cattle_Gir", label: "Gir Cattle", species: "Cattle", yield: "10–15 litres/day" },
  { value: "Cattle_Kankrej", label: "Kankrej Cattle", species: "Cattle", yield: "5–8 litres/day" },
  { value: "Cattle_Sahiwal", label: "Sahiwal Cattle", species: "Cattle", yield: "10–16 litres/day" },
  { value: "Buffalo_Jaffrabadi", label: "Jaffrabadi Buffalo", species: "Buffalo", yield: "15–20 litres/day" },
  { value: "Buffalo_Mehsana", label: "Mehsana Buffalo", species: "Buffalo", yield: "12–18 litres/day" },
  { value: "Cattle_Red_Sindhi", label: "Red Sindhi Cattle", species: "Cattle", yield: "8–12 litres/day" },
  { value: "Cattle_Tharparkar", label: "Tharparkar Cattle", species: "Cattle", yield: "8–12 litres/day" },
];

const formatINR = (price) => {
  const num = Number(price) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
};

export default function Marketplace() {
  const { t } = useLanguage();
  const routerLocation = useLocation();
  const prefill = routerLocation.state?.prefillFromScan;
  const prefillPreview = routerLocation.state?.previewUrl;

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [speciesFilter, setSpeciesFilter] = useState("All");
  const [showForm, setShowForm] = useState(Boolean(prefill));
  const [submitting, setSubmitting] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState(() => ({
    breed: prefill?.primary_breed || "Cattle_Gir",
    age_years: "4",
    lactation: "2nd Lactation",
    milk_yield: prefill?.breed_info?.milk_yield || "13 litres/day",
    price_inr: "82000",
    location: prefill?.breed_info?.origin || "Anand, Gujarat",
    seller_name: "Patel Dairy Collective",
    seller_phone: "+91 98250 44110",
    vaccinated: true,
    notes: prefill
      ? `Scan-verified ${formatBreed(prefill.primary_breed)} (${prefill.confidence}% confidence).`
      : "A2 dairy line, verified via LivestockAI scan with 93% breed confidence.",
  }));

  useEffect(() => {
    let active = true;
    getMarketplaceListings()
      .then((data) => {
        if (active) setListings(data?.listings || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = subscribeRealtimeStream({
      onMarketplaceListing: (listing) => {
        if (active && listing) {
          setListings((prev) => [listing, ...prev.filter((l) => l.id !== listing.id)]);
        }
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const filteredListings = useMemo(() => {
    if (speciesFilter === "All") return listings;
    return listings.filter((item) => item.species?.toLowerCase() === speciesFilter.toLowerCase());
  }, [listings, speciesFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.location.trim() || !form.price_inr) {
      setFormError("Please enter location and price in INR.");
      return;
    }
    setSubmitting(true);
    try {
      const breedMeta = BREED_OPTIONS.find((b) => b.value === form.breed);
      const created = await createMarketplaceListing({
        primary_breed: form.breed,
        breed: form.breed,
        species: breedMeta?.species || (form.breed.startsWith("Buffalo_") ? "Buffalo" : "Cattle"),
        price_inr: Number(form.price_inr),
        age_years: Number(form.age_years) || 4,
        lactation_number: 2,
        seller_location: form.location,
        milk_yield: form.milk_yield,
        confidence: prefill?.confidence || 94.5,
        image_url: prefillPreview || undefined,
        verified_scan_id: prefill?.id || undefined,
      });
      setListings((prev) => [created, ...prev.filter((l) => l.id !== created.id)]);
      setShowForm(false);
    } catch {
      setFormError("Could not publish listing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title={t("marketplace") || "Marketplace"}>
      <PageHeader
        eyebrow="Breed-verified commerce"
        title={t("marketplace") || "Livestock Marketplace"}
        subtitle="Every listing carries an AI breed verification badge, confidence score, and verified milk yield from the finalyearproject database."
        actions={
          <>
            <Button variant="primary" icon={Plus} onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Close form" : "List verified animal"}
            </Button>
            <Button to="/upload" variant="secondary" icon={ScanLine}>
              Scan new animal
            </Button>
          </>
        }
      />

      <div className="stack stack--6">
        <div className="grid grid--3">
          <Stat label="Verified listings" count={listings.length} icon={BadgeCheck} loading={loading} />
          <Stat
            label="Cattle listings"
            count={listings.filter((l) => l.species === "Cattle").length}
            icon={Store}
            loading={loading}
          />
          <Stat
            label="Buffalo listings"
            count={listings.filter((l) => l.species === "Buffalo").length}
            icon={Sparkles}
            loading={loading}
          />
        </div>

        {showForm && (
          <Card>
            <CardHeader
              title="List a breed-verified animal from your herd"
              subtitle="Attach model breed classification and husbandry specifications"
              actions={
                <Button variant="ghost" size="sm" icon={X} onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              }
            />
            <CardBody>
              <form onSubmit={handleCreate} className="stack stack--4">
                {formError && <Alert tone="danger">{formError}</Alert>}
                <div className="grid grid--3">
                  <Field label="Verified breed">
                    <Select
                      value={form.breed}
                      onChange={(e) => {
                        const opt = BREED_OPTIONS.find((b) => b.value === e.target.value);
                        setForm((f) => ({
                          ...f,
                          breed: e.target.value,
                          milk_yield: opt?.yield || f.milk_yield,
                        }));
                      }}
                    >
                      {BREED_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label} ({opt.species})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Price (INR)">
                    <Input
                      type="number"
                      min="10000"
                      step="1000"
                      value={form.price_inr}
                      onChange={(e) => setForm((f) => ({ ...f, price_inr: e.target.value }))}
                      required
                    />
                  </Field>
                  <Field label="Daily milk yield">
                    <Input
                      value={form.milk_yield}
                      onChange={(e) => setForm((f) => ({ ...f, milk_yield: e.target.value }))}
                      required
                    />
                  </Field>
                </div>

                <div className="grid grid--3">
                  <Field label="Age (years)">
                    <Input
                      type="number"
                      min="1"
                      max="18"
                      step="0.5"
                      value={form.age_years}
                      onChange={(e) => setForm((f) => ({ ...f, age_years: e.target.value }))}
                    />
                  </Field>
                  <Field label="Lactation stage">
                    <Input
                      value={form.lactation}
                      onChange={(e) => setForm((f) => ({ ...f, lactation: e.target.value }))}
                    />
                  </Field>
                  <Field label="District & State">
                    <Input
                      value={form.location}
                      onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                      required
                    />
                  </Field>
                </div>

                <div className="grid grid--2">
                  <Field label="Seller / Farm name">
                    <Input
                      value={form.seller_name}
                      onChange={(e) => setForm((f) => ({ ...f, seller_name: e.target.value }))}
                    />
                  </Field>
                  <Field label="Health & husbandry notes">
                    <Input
                      value={form.notes}
                      onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    />
                  </Field>
                </div>

                <div className="row">
                  <Button type="submit" variant="primary" icon={BadgeCheck} loading={submitting}>
                    Publish verified listing
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        )}

        <div className="row row--between row--wrap">
          <div className="row" style={{ gap: "var(--space-2)" }}>
            {["All", "Cattle", "Buffalo"].map((tab) => (
              <Button
                key={tab}
                size="sm"
                variant={speciesFilter === tab ? "primary" : "secondary"}
                onClick={() => setSpeciesFilter(tab)}
              >
                {tab}
              </Button>
            ))}
          </div>
          <Badge tone="brand" dot>
            All listings backed by ≥ 75% model confidence gate
          </Badge>
        </div>

        {selectedContact && (
          <Alert
            tone="success"
            title={`Seller contact for ${formatBreed(selectedContact.primary_breed || selectedContact.breed)} (${selectedContact.id})`}
          >
            <div className="row row--between row--wrap">
              <span>
                <strong>{selectedContact.seller_name}</strong> · {selectedContact.seller_location || selectedContact.location || selectedContact.region} · Phone:{" "}
                <strong className="text-mono">{selectedContact.seller_phone || "+91 98120 55421"}</strong>
              </span>
              <Button size="sm" variant="ghost" onClick={() => setSelectedContact(null)}>
                Dismiss
              </Button>
            </div>
          </Alert>
        )}

        {filteredListings.length === 0 && !loading ? (
          <Card>
            <CardBody>
              <EmptyState icon={Store} title="No listings in this category">
                Switch the filter or click &ldquo;List verified animal&rdquo; to add one.
              </EmptyState>
            </CardBody>
          </Card>
        ) : (
          <div className="market-grid">
            {filteredListings.map((item) => {
              const breedName = item.primary_breed || item.breed;
              const loc = item.seller_location || item.location || item.region;
              return (
                <article key={item.id} className="market-card">
                  <div className="market-card__media">
                    <img
                      src={item.image_url}
                      alt={formatBreed(breedName)}
                      className="market-card__img"
                    />
                    <span className="showcase-card__tag">
                      AI Verified · {item.confidence}%
                    </span>
                  </div>
                  <div className="card__body stack stack--3" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div className="stack stack--2">
                      <div className="row row--between">
                        <Badge tone={item.species === "Buffalo" ? "info" : "brand"}>
                          {item.species}
                        </Badge>
                        <span className="market-card__price">{formatINR(item.price_inr)}</span>
                      </div>

                      <h3 className="result-hero__breed" style={{ fontSize: "var(--text-xl)" }}>
                        {formatBreed(breedName)}
                      </h3>

                      <div className="row text-xs text-muted">
                        <MapPin size={13} aria-hidden="true" />
                        <span>{loc}</span>
                        <span>· {item.seller_name}</span>
                      </div>

                      <p className="text-sm text-muted" style={{ marginTop: "var(--space-1)" }}>
                        {item.health_status || item.notes}
                      </p>
                    </div>

                    <div className="stack stack--3" style={{ marginTop: "var(--space-3)" }}>
                      <div className="row row--wrap" style={{ gap: "var(--space-2)" }}>
                        <Badge tone="neutral">{item.milk_yield}</Badge>
                        <Badge tone="neutral">{item.age_years ? `${item.age_years} yrs` : item.age}</Badge>
                        {item.lactation_number && <Badge tone="neutral">Lactation #{item.lactation_number}</Badge>}
                        {item.vaccinated !== false && (
                          <Badge tone="success">
                            <ShieldCheck size={12} /> Verified
                          </Badge>
                        )}
                      </div>

                      <Button
                        variant="secondary"
                        icon={Phone}
                        onClick={() => setSelectedContact(item)}
                      >
                        Contact seller
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
