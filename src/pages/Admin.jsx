import React, { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Activity, BarChart2, Database, Inbox, Search, ShieldAlert, Users } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import AppShell from "../components/layout/AppShell";
import PageHeader from "../components/layout/PageHeader";
import { useAuth } from "../context/AuthContext";
import {
  getAdminStats,
  getAdminUsers,
  getDatasetSummary,
  subscribeRealtimeStream,
} from "../services/api";
import { formatBreed } from "../utils/helpers";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  Skeleton,
  Stat,
  Table,
} from "../components/ui";

const SERIES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

const TOOLTIP_STYLE = {
  background: "var(--surface-raised)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  color: "var(--text)",
  fontSize: "var(--text-sm)",
  boxShadow: "var(--shadow-lg)",
};

export default function Admin() {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [dataset, setDataset] = useState(null);
  const [breedQuery, setBreedQuery] = useState("");
  const [speciesTab, setSpeciesTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadAdminData = () => {
      Promise.all([getAdminStats(), getAdminUsers(), getDatasetSummary().catch(() => null)])
        .then(([statsData, usersData, datasetData]) => {
          if (cancelled) return;
          setStats(statsData);
          setUsers(Array.isArray(usersData) ? usersData : []);
          if (datasetData) setDataset(datasetData);
        })
        .catch((err) => {
          if (!cancelled && err?.response?.status === 403) setDenied(true);
        })
        .finally(() => !cancelled && setLoading(false));
    };

    loadAdminData();
    const unsubscribe = subscribeRealtimeStream({
      onPrediction: () => loadAdminData(),
      onRealtimeScan: (rec) => {
        if (rec?.saved) loadAdminData();
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const filteredDatasetBreeds = useMemo(() => {
    const list = dataset?.breeds || [];
    const needle = breedQuery.trim().toLowerCase();
    return list.filter((row) => {
      if (speciesTab !== "All" && row.species !== speciesTab) return false;
      if (!needle) return true;
      return (
        row.breed_name.toLowerCase().includes(needle) ||
        row.class_name.toLowerCase().includes(needle) ||
        (row.origin || "").toLowerCase().includes(needle)
      );
    });
  }, [dataset, breedQuery, speciesTab]);

  if (!currentUser) return <Navigate to="/login" replace />;

  const pieData = Object.entries(stats?.breed_distribution || {})
    .map(([name, value]) => ({ name: formatBreed(name), value }))
    .slice(0, 8);

  const columns = [
    {
      key: "email",
      header: "User",
      render: (row) => (
        <div className="row">
          <Avatar name={row.display_name || row.email} size="sm" />
          <div style={{ minWidth: 0 }}>
            <strong>{row.display_name || row.email?.split("@")[0]}</strong>
            <div className="text-xs text-muted text-truncate">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (row) => (
        <Badge tone={row.role === "admin" ? "brand" : "neutral"}>{row.role || "user"}</Badge>
      ),
    },
    {
      key: "created_at",
      header: "Joined",
      render: (row) => {
        const date = row.created_at ? new Date(row.created_at) : null;
        return (
          <span className="text-sm text-muted">
            {date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : "—"}
          </span>
        );
      },
    },
  ];

  const datasetColumns = [
    {
      key: "index",
      header: "#",
      width: "3.5rem",
      render: (row) => <span className="text-xs text-mono text-muted">{row.index + 1}</span>,
    },
    {
      key: "breed_name",
      header: "Breed & Class ID",
      render: (row) => (
        <div>
          <strong>{row.breed_name}</strong>
          <div className="text-xs text-mono text-muted">{row.class_name}</div>
        </div>
      ),
    },
    {
      key: "species",
      header: "Species",
      render: (row) => (
        <Badge tone={row.species === "Buffalo" ? "info" : "brand"}>{row.species}</Badge>
      ),
    },
    {
      key: "origin",
      header: "Native Origin",
      render: (row) => <span className="text-sm">{row.origin}</span>,
    },
    {
      key: "source_folder",
      header: "Dataset Folder",
      render: (row) => <span className="text-xs text-mono text-muted">{row.source_folder}</span>,
    },
    {
      key: "splits",
      header: "Train / Val / Test",
      render: (row) => (
        <span className="text-xs text-mono">
          {row.train_images} / {row.val_images} / {row.test_images}
        </span>
      ),
    },
    {
      key: "total_images",
      header: "Total Images",
      render: (row) => <Badge tone="success">{row.total_images}</Badge>,
    },
  ];

  return (
    <AppShell title="Admin">
      <PageHeader
        eyebrow="Administration"
        title="System & Training Dataset Overview"
        subtitle="Usage across accounts plus the 84-breed PyTorch & Vision training dataset manifest (mr-rxa/Cattle-Buffalo-Datatset)."
      />

      {denied ? (
        <Alert tone="danger" icon={ShieldAlert} title="Administrator access required">
          Your account does not have the admin role. Add your email to <code>ADMIN_EMAILS</code> in
          the backend environment and sign in again.
        </Alert>
      ) : (
        <div className="stack stack--6">
          <div className="grid grid--4">
            <Stat label="Registered users" count={stats?.total_users ?? 0} icon={Users} loading={loading} />
            <Stat label="Total predictions" count={stats?.total_predictions ?? 0} icon={BarChart2} loading={loading} />
            <Stat label="Trained breed classes" count={dataset?.total_breeds ?? 84} icon={Activity} loading={loading} />
            <Stat
              label="Dataset images"
              count={dataset?.totals?.total ?? 7596}
              icon={Database}
              loading={loading}
              deltaLabel="mr-rxa/Cattle-Buffalo-Datatset"
            />
          </div>

          <div className="grid grid--2">
            <Card>
              <CardHeader title="Breed distribution" subtitle="Across all accounts" />
              <CardBody>
                {loading ? (
                  <Skeleton height="16rem" />
                ) : pieData.length === 0 ? (
                  <EmptyState icon={Inbox} title="No predictions recorded yet" />
                ) : (
                  <div style={{ width: "100%", height: "16rem" }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={88}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={entry.name} fill={SERIES[index % SERIES.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: "var(--text)" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Most identified" subtitle="Top breeds by count" />
              <CardBody>
                {loading ? (
                  <Skeleton height="16rem" />
                ) : pieData.length === 0 ? (
                  <EmptyState icon={Inbox} title="Nothing to rank yet" />
                ) : (
                  <div className="stack stack--3">
                    {pieData.map((entry, index) => (
                      <div key={entry.name} className="row row--between">
                        <span className="row text-sm">
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 3,
                              background: SERIES[index % SERIES.length],
                            }}
                            aria-hidden="true"
                          />
                          {entry.name}
                        </span>
                        <Badge tone="neutral">{entry.value}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          {dataset && (
            <Card>
              <CardHeader
                title={`Training Dataset & 84-Breed Manifest (${dataset.dataset_repo_id})`}
                subtitle={`Source: ${dataset.dataset_url} · Total: ${dataset.totals?.total?.toLocaleString()} deduplicated images (${dataset.totals?.train?.toLocaleString()} train / ${dataset.totals?.val?.toLocaleString()} val / ${dataset.totals?.test?.toLocaleString()} test) · Core 17-class checkpoint manifest: ${dataset.core_17_breed_checkpoint_manifest?.total} images`}
              />
              <CardBody>
                <div className="stack stack--4">
                  <div className="row row--between row--wrap" style={{ gap: "var(--space-3)" }}>
                    <div className="row" style={{ gap: "var(--space-2)" }}>
                      {["All", "Buffalo", "Cattle"].map((tab) => (
                        <Button
                          key={tab}
                          size="sm"
                          variant={speciesTab === tab ? "primary" : "secondary"}
                          onClick={() => setSpeciesTab(tab)}
                        >
                          {tab} (
                          {tab === "All"
                            ? dataset.total_breeds
                            : tab === "Buffalo"
                              ? dataset.buffalo_breeds_count
                              : dataset.cattle_breeds_count}
                          )
                        </Button>
                      ))}
                    </div>
                    <div style={{ minWidth: "18rem" }}>
                      <Input
                        icon={Search}
                        placeholder="Search breed or state in dataset…"
                        value={breedQuery}
                        onChange={(e) => setBreedQuery(e.target.value)}
                        aria-label="Search dataset breeds"
                      />
                    </div>
                  </div>

                  <Table
                    columns={datasetColumns}
                    rows={filteredDatasetBreeds}
                    keyField="class_name"
                    empty={<EmptyState icon={Database} title="No matching breeds in dataset" />}
                  />
                </div>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Users" subtitle={`${users.length} accounts`} />
            <CardBody tight>
              {loading ? (
                <div className="stack stack--3">
                  {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} height="2.75rem" />
                  ))}
                </div>
              ) : (
                <Table
                  columns={columns}
                  rows={users}
                  keyField="email"
                  empty={<EmptyState icon={Users} title="No users yet" />}
                />
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

