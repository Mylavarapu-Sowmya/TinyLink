"use client";

import { useEffect, useMemo, useState } from "react";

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

type SortKey = keyof Pick<
  Link,
  "createdAt" | "totalClicks" | "lastClickedAt" | "expiresAt" | "code"
>;

type Toast = {
  type: "success" | "error";
  message: string;
};

export default function DashboardPage() {
  const [links, setLinks] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxClicks, setMaxClicks] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const [origin, setOrigin] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("theme", theme);
    }
  }, [theme]);

  useEffect(() => {
    const fetchLinks = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/links");
        const data = await res.json();
        setLinks(data);
      } catch {
        setError("Failed to load links");
      } finally {
        setLoading(false);
      }
    };
    fetchLinks();
  }, []);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  };

  const filteredLinks = useMemo(() => {
    if (!search.trim()) return links;
    const s = search.toLowerCase();
    return links.filter(
      (l) =>
        l.code.toLowerCase().includes(s) ||
        l.targetUrl.toLowerCase().includes(s)
    );
  }, [links, search]);

  const sortedLinks = useMemo(() => {
    const copy = [...filteredLinks];
    copy.sort((a, b) => {
      let x: any = a[sortKey];
      let y: any = b[sortKey];

      if (["createdAt", "lastClickedAt", "expiresAt"].includes(sortKey)) {
        x = x ? new Date(x).getTime() : 0;
        y = y ? new Date(y).getTime() : 0;
      }

      if (sortKey === "totalClicks") {
        x = x ?? 0;
        y = y ?? 0;
      }

      if (typeof x === "string" && typeof y === "string") {
        return sortDir === "asc" ? x.localeCompare(y) : y.localeCompare(x);
      }

      return sortDir === "asc" ? x - y : y - x;
    });

    return copy;
  }, [filteredLinks, sortKey, sortDir]);

  const incrementMaxClicks = () => {
    if (maxClicks.trim() === "") {
      setMaxClicks("1");
    } else {
      const num = Number(maxClicks);
      if (!isNaN(num)) setMaxClicks(String(num + 1));
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!url.trim()) {
      showToast("Please enter a URL", "error");
      return;
    }

    setFormLoading(true);
    try {
      const body: any = {
        url: url.trim(),
        code: code.trim() || undefined,
        expiresAt: expiresAt.trim() || undefined,
        maxClicks: maxClicks.trim() ? Number(maxClicks.trim()) : undefined,
        password: password.trim() || undefined,
      };

      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data?.message || "Failed to create link", "error");
        return;
      }

      setLinks((prev) => [data, ...prev]);
      showToast("Link created", "success");

      setUrl("");
      setCode("");
      setExpiresAt("");
      setMaxClicks("");
      setPassword("");
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete(code: string) {
    if (!confirm(`Delete ${code}?`)) return;

    try {
      await fetch(`/api/links/${code}`, { method: "DELETE" });
      setLinks((prev) => prev.filter((l) => l.code !== code));
      showToast("Link deleted", "success");
    } catch {
      showToast("Delete failed", "error");
    }
  }

  async function handleCopy(shortCode: string) {
    const shortUrl = `${origin}/${shortCode}`;
    try {
      await navigator.clipboard.writeText(shortUrl);
      showToast("Copied!", "success");
    } catch {
      showToast(shortUrl, "error");
    }
  }

  function formatDate(d: string | null) {
    if (!d) return "—";
    return new Date(d).toLocaleString();
  }

  function isExpired(link: Link) {
    const t = link.expiresAt && new Date() > new Date(link.expiresAt);
    const c =
      link.maxClicks !== null && link.totalClicks >= link.maxClicks;
    return t || c;
  }

  return (
    <div
      className={
        theme === "dark"
          ? "min-h-screen bg-slate-900 text-slate-100 transition-colors duration-300"
          : "min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300"
      }
    >
      <div className="max-w-5xl mx-auto py-6 space-y-6">
        {/* HEADER */}
        <header className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-lg font-semibold">TinyLink Dashboard</h1>
            <p className="text-xs opacity-70">
              Manage and track your short URLs.
            </p>
          </div>

          {/* THEME TOGGLE */}
          {/* <button
            onClick={() =>
              setTheme((t) => (t === "dark" ? "light" : "dark"))
            }
            className="px-3 py-1.5 rounded-full border border-slate-500 text-sm hover:bg-slate-800 transition"
          >
            {theme === "dark" ? "☀ Light" : "🌙 Dark"}
          </button> */}
        </header>

        {/* CREATE FORM */}
        <section className="rounded-xl p-4 shadow bg-slate-100/5 border border-slate-700">
          <h2 className="font-semibold mb-3 text-sm">Create Short Link</h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* URL */}
            <div>
              <label className="text-xs opacity-75">Target URL *</label>
              <input
                type="url"
                required
                placeholder="https://example.com/page"
                className="w-full bg-slate-950 border border-sky-600 rounded-md px-3 py-2 text-sm text-sky-300"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            {/* CODE */}
            <div>
              <label className="text-xs opacity-75">Custom code</label>
              <div className="flex gap-2 items-center">
                <span className="text-xs opacity-50">{origin}/</span>
                <input
                  type="text"
                  placeholder="blog, login, profile"
                  className="flex-1 bg-slate-950 border border-sky-600 rounded-md px-3 py-2 text-sm text-sky-300"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
            </div>

            {/* Expiration, max clicks, password */}
            <div className="grid md:grid-cols-3 gap-3">
              {/* EXPIRATION */}
              <div>
                <label className="text-xs opacity-75">Expiration</label>
                <div className="relative">
                  <input
                    type="datetime-local"
                    className="w-full bg-slate-950 border border-sky-600 rounded-md px-3 py-2 text-sm text-sky-300 pr-10"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </div>
              </div>

              {/* MAX CLICKS */}
              <div>
                <label className="text-xs opacity-75">Max clicks</label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    className="w-full bg-slate-950 border border-sky-600 rounded-md px-3 py-2 text-sm text-sky-300 pr-10"
                    value={maxClicks}
                    onChange={(e) => setMaxClicks(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={incrementMaxClicks}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-sky-400 text-xl"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="text-xs opacity-75">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="w-full bg-slate-950 border border-sky-600 rounded-md px-3 py-2 text-sm text-sky-300 pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />

                  {/* EYE ICON */}
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-lg text-slate-300"
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 rounded-md bg-sky-600 hover:bg-sky-500 text-sm"
            >
              {formLoading ? "Creating…" : "Create Short Link"}
            </button>
          </form>
        </section>

        {/* LINKS TABLE */}
        <section className="rounded-xl p-4 shadow bg-slate-100/5 border border-slate-700">
          <h2 className="font-semibold mb-3 text-sm">Links</h2>

          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="Search..."
              className="bg-slate-950 border border-sky-600 rounded-md px-3 py-1.5 text-xs text-sky-300"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading && <p className="text-xs">Loading…</p>}
          {error && <p className="text-xs text-red-400">{error}</p>}

          {!loading && !error && sortedLinks.length === 0 && (
            <p className="text-xs opacity-70">No links yet.</p>
          )}

          {!loading && !error && sortedLinks.length > 0 && (
           <table className="w-full text-sm border-collapse">
  <thead className="bg-slate-800 dark:bg-slate-900 text-slate-300 uppercase tracking-wider text-xs">
    <tr>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-left font-medium">Code</th>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-left font-medium">URL</th>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-center font-medium">Clicks</th>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-left font-medium">Last Click</th>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-left font-medium">Expires</th>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-center font-medium">Pwd</th>
      <th className="border border-slate-700 dark:border-slate-600 px-4 py-3 text-center font-medium">Actions</th>
    </tr>
  </thead>

  <tbody className="divide-y divide-slate-700 dark:divide-slate-700">
    {sortedLinks.map((l) => (
      <tr
        key={l.id}
        className="hover:bg-slate-800/50 dark:hover:bg-slate-800/70 transition-all duration-200"
      >
        {/* Code */}
        <td className="px-4 py-4 font-mono">
          <a
            href={`/${l.code}`}
            target="_blank"
            className="text-sky-400 hover:text-sky-300 hover:underline transition"
          >
            {l.code}
          </a>
        </td>

        {/* Target URL */}
        <td className="px-4 py-4 max-w-xs truncate text-slate-300" title={l.targetUrl}>
          {l.targetUrl}
        </td>

        {/* Clicks */}
        <td className="px-4 py-4 text-center font-medium text-sky-400">
          {l.totalClicks}
        </td>

        {/* Last Clicked */}
        <td className="px-4 py-4 text-slate-400">
          {formatDate(l.lastClickedAt)}
        </td>

        {/* Expires At */}
        <td className="px-4 py-4 text-slate-400">
          {formatDate(l.expiresAt)}
        </td>

        {/* Password Protected */}
        <td className="px-4 py-4 text-center">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              l.passwordHash
                ? "bg-emerald-900/50 text-emerald-300"
                : "bg-slate-700/50 text-slate-400"
            }`}
          >
            {l.passwordHash ? "Yes" : "No"}
          </span>
        </td>

        {/* Actions */}
        <td className="px-4 py-4">
          <div className="flex justify-center gap-2">
            <button
              onClick={() => handleCopy(l.code)}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs rounded-md transition shadow-sm"
            >
              Copy
            </button>

            <a
              href={`/code/${l.code}`}
              className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs rounded-md transition shadow-sm"
            >
              Stats
            </a>

            <button
              onClick={() => handleDelete(l.code)}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs rounded-md transition shadow-sm"
            >
              Delete
            </button>
          </div>
        </td>
      </tr>
    ))}
  </tbody>
</table>
          )}
        </section>

        {/* TOAST */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 px-4 py-2 rounded shadow-lg text-sm ${
              toast.type === "success"
                ? "bg-emerald-600"
                : "bg-red-600"
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
