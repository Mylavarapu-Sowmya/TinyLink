"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

type Link = {
  id: string;
  code: string;
  targetUrl: string;
  totalClicks: number;
  lastClickedAt: string | null;
  createdAt: string;
  expiresAt: string | null;
  maxClicks: number | null;
  passwordHash?: string | null;
};

type AnalyticsPoint = {
  date: string;
  count: number;
};

export default function CodeStatsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = params?.code as string;

  const [link, setLink] = useState<Link | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qr, setQr] = useState<string>("");
  const [analytics, setAnalytics] = useState<AnalyticsPoint[]>([]);
  const [analyticsRange, setAnalyticsRange] = useState<7 | 30>(7);
  const [pwdInput, setPwdInput] = useState("");
  const [pwdStatus, setPwdStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    const fetchLink = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/links/${code}`);
        if (res.status === 404) {
          setError("Short code not found.");
          return;
        }
        if (!res.ok) throw new Error("Failed to load stats");
        const data = await res.json();
        setLink(data);
      } catch (e: any) {
        setError(e.message || "Failed to load stats.");
      } finally {
        setLoading(false);
      }
    };
    fetchLink();
  }, [code]);

  useEffect(() => {
    if (!code) return;
    const fetchQr = async () => {
      try {
        const res = await fetch(`/api/qrcode/${code}`);
        if (!res.ok) return;
        const data = await res.json();
        setQr(data.qr);
      } catch {
        // ignore
      }
    };
    fetchQr();
  }, [code]);

  useEffect(() => {
    if (!code) return;
    const fetchAnalytics = async () => {
      try {
        const res = await fetch(
          `/api/links/${code}/analytics?range=${analyticsRange}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setAnalytics(data.data || []);
      } catch {
        // ignore
      }
    };
    fetchAnalytics();
  }, [code, analyticsRange]);

  useEffect(() => {
    const need = searchParams?.get("needPassword");
    if (need === "1") {
      setPwdStatus("This link is password-protected.");
    }
  }, [searchParams]);

  function formatDate(d: string | null) {
    if (!d) return "—";
    return new Date(d).toLocaleString();
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://example.com";
  const shortUrl = `${origin}/${code}`;

  const isExpired = link
    ? (link.expiresAt && new Date() > new Date(link.expiresAt)) ||
      (link.maxClicks != null && link.totalClicks >= link.maxClicks)
    : false;

  async function handleTestRedirect() {
    if (!link) return;
    const pwdPart =
      link.passwordHash && pwdInput
        ? `?pwd=${encodeURIComponent(pwdInput)}`
        : "";
    const url = `/${code}${pwdPart}`;
    window.open(url, "_blank");
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => router.push("/")}
        className="text-xs text-sky-400 hover:underline"
      >
        ← Back to Dashboard
      </button>

      <h2 className="font-semibold text-sm">Stats for: {code}</h2>

      {loading && <p className="text-xs text-slate-400">Loading…</p>}
      {error && <p className="text-xs text-red-400">Error: {error}</p>}

      {!loading && !error && link && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="text-xs">
            <div className="flex items-center gap-2 mb-1">
              <div className="font-mono text-sm break-all">{shortUrl}</div>
              {isExpired && (
                <span className="text-[10px] text-red-400 border border-red-500/60 px-1 rounded">
                  expired
                </span>
              )}
              {link.passwordHash && (
                <span className="text-[10px] text-amber-300 border border-amber-400/60 px-1 rounded">
                  password protected
                </span>
              )}
            </div>
            <button
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shortUrl);
                  alert("Copied: " + shortUrl);
                } catch {
                  alert(shortUrl);
                }
              }}
            >
              Copy short URL
            </button>
          </div>

          <div className="text-xs">
            <div className="text-slate-400 mb-1">Target URL</div>
            <a
              href={link.targetUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 hover:underline break-all"
            >
              {link.targetUrl}
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
            <div>
              <div className="text-slate-400">Total clicks</div>
              <div className="text-lg font-semibold">{link.totalClicks}</div>
            </div>
            <div>
              <div className="text-slate-400">Last clicked</div>
              <div>{formatDate(link.lastClickedAt)}</div>
            </div>
            <div>
              <div className="text-slate-400">Created at</div>
              <div>{formatDate(link.createdAt)}</div>
            </div>
            <div>
              <div className="text-slate-400">Expires at</div>
              <div>{formatDate(link.expiresAt)}</div>
            </div>
            <div>
              <div className="text-slate-400">Max clicks</div>
              <div>{link.maxClicks ?? "—"}</div>
            </div>
          </div>

          {link.passwordHash && (
            <div className="border border-slate-700 rounded-lg p-3 text-xs space-y-2">
              <div className="font-semibold text-slate-200">
                Password-protected link
              </div>
              <p className="text-slate-400">
                To test the redirect, enter the password used during creation and
                click &quot;Open in new tab&quot;. The backend expects the password
                in the <code>?pwd=</code> query parameter.
              </p>
              <input
                type="password"
                className="bg-slate-950 border border-slate-700 rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500 w-full md:w-64"
                placeholder="Enter password…"
                value={pwdInput}
                onChange={(e) => setPwdInput(e.target.value)}
              />
              {pwdStatus && (
                <p className="text-[11px] text-amber-300">{pwdStatus}</p>
              )}
              <button
                type="button"
                onClick={handleTestRedirect}
                className="mt-1 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs"
              >
                Open redirect in new tab
              </button>
            </div>
          )}

          {qr && (
            <div className="mt-2">
              <div className="text-xs mb-1 text-slate-400">QR Code</div>
              <img
                src={qr}
                alt="QR Code"
                className="w-40 h-40 bg-white p-2 rounded"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Clicks over time</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setAnalyticsRange(7)}
                  className={`px-2 py-1 rounded border text-[11px] ${
                    analyticsRange === 7
                      ? "bg-sky-600 border-sky-500"
                      : "bg-slate-900 border-slate-700"
                  }`}
                >
                  Last 7 days
                </button>
                <button
                  type="button"
                  onClick={() => setAnalyticsRange(30)}
                  className={`px-2 py-1 rounded border text-[11px] ${
                    analyticsRange === 30
                      ? "bg-sky-600 border-sky-500"
                      : "bg-slate-900 border-slate-700"
                  }`}
                >
                  Last 30 days
                </button>
              </div>
            </div>

            <div className="h-64 bg-slate-950 border border-slate-800 rounded-lg px-2 py-2">
              {analytics.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No clicks recorded for this range yet.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10 }}
                      angle={-45}
                      textAnchor="end"
                      height={40}
                    />
                    <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#020617",
                        borderColor: "#1f2937",
                        fontSize: 11,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dot={{ r: 2 }}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="text-xs text-slate-400">
            Redirect endpoint:{" "}
            <code className="font-mono">{`GET /${link.code}`}</code>
          </div>
        </div>
      )}
    </div>
  );
}
