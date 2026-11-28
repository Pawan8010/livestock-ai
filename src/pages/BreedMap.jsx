import React, { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapPin, RefreshCw } from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PageHeader from "../components/layout/PageHeader";
import { getPredictionHistory, subscribeRealtimeStream } from "../services/api";
import { formatBreed } from "../utils/helpers";
import { useLanguage } from "../context/LanguageContext";
import { Alert, Badge, Button, Card, CardBody, CardHeader, EmptyState, Stat } from "../components/ui";

// Leaflet's default icon URLs break under a bundler; point them at the CDN.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function LeafletHomeTractsMap({ points }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [22.5, 78.9],
      zoom: 5,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    points.forEach((point) => {
      const marker = L.marker(point.coords);
      marker.bindPopup(
        `<strong>${formatBreed(point.breed)}</strong><br/>${point.region}<br/>${point.count} ${
          point.count === 1 ? "scan" : "scans"
        }`
      );
      marker.addTo(layer);
    });
  }, [points]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%", minHeight: "24rem" }} />;
}

/**
 * Home tract of each breed the model can predict, keyed by class name.
 *
 * These are the breeds actually in the model — an earlier version plotted
 * Holstein in the Netherlands and Jersey in the Channel Islands, neither
 * of which this classifier has ever seen.
 */
const BREED_ORIGINS = {
  Buffalo_Banni: { coords: [23.75, 69.8], region: "Kutch, Gujarat" },
  Buffalo_Bhadawari: { coords: [26.75, 78.9], region: "Bhadawar, UP / MP" },
  Buffalo_Chilika: { coords: [19.72, 85.32], region: "Chilika lake, Odisha" },
  Buffalo_Jaffrabadi: { coords: [21.0, 70.8], region: "Gir forest, Gujarat" },
  Buffalo_Kalahandi: { coords: [19.91, 83.16], region: "Kalahandi, Odisha" },
  Buffalo_Manda: { coords: [18.81, 82.71], region: "Koraput, Odisha" },
  Buffalo_Marathwadi: { coords: [19.84, 75.88], region: "Marathwada, Maharashtra" },
  Buffalo_Mehsana: { coords: [23.6, 72.4], region: "Mehsana, Gujarat" },
  Buffalo_Murrah: { coords: [28.9, 76.6], region: "Rohtak, Haryana" },
  Buffalo_Nagpuri: { coords: [21.15, 79.09], region: "Nagpur, Maharashtra" },
  Buffalo_Nili_Ravi: { coords: [31.3, 74.9], region: "Sutlej–Ravi, Punjab" },
  Buffalo_Surti: { coords: [21.17, 72.83], region: "Surat, Gujarat" },
  Buffalo_Toda: { coords: [11.4, 76.7], region: "Nilgiris, Tamil Nadu" },
  Buffalo_Pandharpuri: { coords: [17.68, 75.33], region: "Solapur, Maharashtra" },
  Cattle_Alambadi: { coords: [12.14, 78.16], region: "Dharmapuri, Tamil Nadu" },
  Cattle_Amritmahal: { coords: [13.93, 75.56], region: "Hassan & Chikmagalur, Karnataka" },
  Cattle_Bachaur: { coords: [26.6, 85.5], region: "Sitamarhi, Bihar" },
  Cattle_Badri: { coords: [30.32, 78.03], region: "Uttarakhand hills" },
  Cattle_Bargur: { coords: [11.6, 77.4], region: "Bargur hills, Tamil Nadu" },
  Cattle_Belahi: { coords: [30.75, 76.8], region: "Shivalik foothills, Haryana" },
  Cattle_Binjharpuri: { coords: [20.85, 86.34], region: "Jajpur, Odisha" },
  Cattle_Dangi: { coords: [20.75, 73.7], region: "Dang, Maharashtra" },
  Cattle_Deoni: { coords: [18.4, 76.56], region: "Latur, Maharashtra" },
  Cattle_Gir: { coords: [21.12, 70.82], region: "Gir forest & Saurashtra, Gujarat" },
  Cattle_Hallikar: { coords: [12.6, 76.9], region: "Mysore, Karnataka" },
  Cattle_Hariana: { coords: [29.15, 76.3], region: "Rohtak–Hisar, Haryana" },
  Cattle_Kangayam: { coords: [11.0, 77.56], region: "Tiruppur, Tamil Nadu" },
  Cattle_Kankrej: { coords: [24.2, 71.8], region: "Banaskantha, Gujarat" },
  Cattle_Kasargod: { coords: [12.5, 75.0], region: "Kasaragod, Kerala" },
  Cattle_Kenkatha: { coords: [25.2, 79.6], region: "Bundelkhand, UP / MP" },
  Cattle_Khillari: { coords: [17.5, 75.3], region: "Solapur, Maharashtra" },
  Cattle_Krishna_Valley: { coords: [16.5, 75.0], region: "Krishna basin, Karnataka" },
  Cattle_Malnad_Gidda: { coords: [13.9, 75.3], region: "Malnad, Karnataka" },
  Cattle_Nagori: { coords: [27.2, 73.7], region: "Nagaur, Rajasthan" },
  Cattle_Nimari: { coords: [21.8, 75.6], region: "Nimar, Madhya Pradesh" },
  Cattle_Ongole: { coords: [15.5, 80.04], region: "Prakasam & Guntur, Andhra Pradesh" },
  Cattle_Rathi: { coords: [28.02, 73.31], region: "Bikaner, Rajasthan" },
  Cattle_Red_Sindhi: { coords: [25.4, 68.3], region: "Sindh / Western India" },
  Cattle_Sahiwal: { coords: [30.4, 74.0], region: "Punjab & Rajasthan border" },
  Cattle_Tharparkar: { coords: [26.9, 70.9], region: "Jaisalmer & Jodhpur, Rajasthan" },
  Cattle_Vechur: { coords: [9.67, 76.4], region: "Kottayam, Kerala" },
  Buffalo_Jaffarabadi: { coords: [21.0, 70.8], region: "Gir forest, Gujarat" },
  Buffalo_Godavari: { coords: [16.98, 81.78], region: "Godavari delta, Andhra Pradesh" },
  Cattle_Punganur: { coords: [13.37, 78.58], region: "Chittoor, Andhra Pradesh" },
  Cattle_Gaolao: { coords: [20.74, 78.6], region: "Wardha, Maharashtra" },
  Cattle_Gangatiri: { coords: [25.32, 83.01], region: "Varanasi–Ghazipur, Uttar Pradesh" },
  Cattle_Mewati: { coords: [27.56, 76.6], region: "Alwar & Mewat, Rajasthan / Haryana" },
  Cattle_Siri: { coords: [27.33, 88.61], region: "Sikkim & Darjeeling hills" },
  Cattle_Holstein: { coords: [28.61, 77.21], region: "Northern India Dairy Belt" },
  Cattle_Holstein_Friesian: { coords: [28.61, 77.21], region: "Northern India Dairy Belt" },
  Cattle_Jersey: { coords: [31.1, 77.17], region: "Hill & Crossbred Dairy Belt" },
};

const STATE_FALLBACK_COORDS = [
  [/gujarat|kutch|saurashtra|kathiawar/i, [22.3, 70.8], "Gujarat"],
  [/haryana|rohtak|hisar/i, [29.06, 76.08], "Haryana"],
  [/punjab/i, [30.9, 75.85], "Punjab"],
  [/rajasthan|bikaner|jodhpur|nagaur/i, [26.91, 73.85], "Rajasthan"],
  [/maharashtra|marathwada|vidarbha|solapur|latur/i, [19.07, 75.3], "Maharashtra"],
  [/karnataka|mysore|malnad|hassan/i, [13.34, 75.77], "Karnataka"],
  [/tamil nadu|nilgiris|tiruppur|dharmapuri/i, [11.13, 77.6], "Tamil Nadu"],
  [/kerala|kasaragod|kottayam/i, [10.52, 76.21], "Kerala"],
  [/andhra|telangana|ongole|chittoor|godavari/i, [15.91, 79.74], "Andhra Pradesh"],
  [/odisha|chilika|koraput|kalahandi/i, [20.29, 84.8], "Odisha"],
  [/uttar pradesh|bundelkhand|varanasi/i, [26.84, 80.94], "Uttar Pradesh"],
  [/madhya pradesh|nimar|malwa/i, [22.97, 77.6], "Madhya Pradesh"],
  [/bihar|sitamarhi|purnea/i, [25.6, 85.13], "Bihar"],
  [/uttarakhand|himachal|ladakh|kashmir/i, [30.31, 78.03], "Himalayan Region"],
  [/assam|manipur|sikkim|meghalaya/i, [26.14, 91.73], "North-East India"],
];

function resolveBreedOrigin(breed, breedInfo) {
  if (!breed) return null;
  if (BREED_ORIGINS[breed]) return BREED_ORIGINS[breed];
  const originText = breedInfo?.origin || "";
  for (const [pattern, coords, defaultRegion] of STATE_FALLBACK_COORDS) {
    if (pattern.test(originText) || pattern.test(breed)) {
      return { coords, region: originText || defaultRegion };
    }
  }
  return { coords: [23.25, 77.41], region: originText || "Central India" };
}

export default function BreedMap() {
  const { t } = useLanguage();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const data = await getPredictionHistory({ limit: 100 });
      setHistory(data.predictions || []);
      setError("");
    } catch {
      setError("Could not load your scans. Breed home tracts are still shown.");
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory(true);
    const interval = setInterval(() => loadHistory(false), 15000);
    const unsubscribe = subscribeRealtimeStream({
      onPrediction: () => loadHistory(false),
      onRealtimeScan: (rec) => {
        if (rec?.saved) loadHistory(false);
      },
    });
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  // Plot all breeds the user has identified.
  const points = useMemo(() => {
    const counts = new Map();

    history.forEach((row) => {
      const breed = row.primary_breed;
      const originMeta = resolveBreedOrigin(breed, row.breed_info);
      if (!breed || !originMeta) return;

      const entry = counts.get(breed) ?? { breed, count: 0, latest: null, originMeta };
      entry.count += 1;

      const seen = new Date(row.timestamp || row.created_at);
      if (!Number.isNaN(seen.getTime()) && (!entry.latest || seen > entry.latest)) {
        entry.latest = seen;
      }
      counts.set(breed, entry);
    });

    return [...counts.values()]
      .map((entry) => ({ ...entry, ...entry.originMeta }))
      .sort((a, b) => b.count - a.count);
  }, [history]);

  return (
    <AppShell title={t("breed_map")}>
      <PageHeader
        eyebrow="Geography"
        title="Breed map"
        subtitle="Where the breeds you have identified come from — each marker is a breed's home tract, sized by how often you have seen it."
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={() => loadHistory(true)}>
            Refresh
          </Button>
        }
      />

      <div className="stack stack--6">
        {error && <Alert tone="warning">{error}</Alert>}

        <div className="grid grid--3">
          <Stat label="Breeds identified" count={points.length} loading={loading} />
          <Stat label="Total scans" count={history.length} loading={loading} />
          <Stat
            label="Most seen"
            value={points[0] ? formatBreed(points[0].breed) : "—"}
            loading={loading}
          />
        </div>

        <Card>
          <CardHeader title="Home tracts" subtitle="Origin region of each breed you have scanned" />
          <CardBody tight>
            {points.length === 0 && !loading ? (
              <EmptyState icon={MapPin} title="Nothing to map yet">
                Identify an animal and its breed's home region appears here.
              </EmptyState>
            ) : (
              <div className="map-frame">
                <LeafletHomeTractsMap points={points} />
              </div>
            )}
          </CardBody>
        </Card>

        {points.length > 0 && (
          <Card>
            <CardHeader title="Breeds you have seen" />
            <CardBody>
              <div className="stack stack--3">
                {points.map((point) => (
                  <div key={point.breed} className="row row--between">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: "var(--weight-medium)" }}>
                        {formatBreed(point.breed)}
                      </div>
                      <div className="text-xs text-muted">{point.region}</div>
                    </div>
                    <Badge tone="neutral">{point.count}</Badge>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
