"use client";

import { useMemo, useState } from "react";

type ExtractedNode = {
  text: string;
  html: string;
};

type ScrapeResponse = {
  success: boolean;
  url: string;
  selector?: string;
  extracted: ExtractedNode[];
  metadata: {
    title?: string;
    description?: string;
    contentType?: string;
  };
  fetchedAt: string;
};

type ApiError = {
  message: string;
  details?: string;
};

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [selector, setSelector] = useState("body");
  const [result, setResult] = useState<ScrapeResponse | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const sanitizedUrl = useMemo(() => url.trim(), [url]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sanitizedUrl) {
      setError({ message: "Enter a URL to scrape" });
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: sanitizedUrl, selector }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as ApiError;
        throw new Error(payload.message || "Failed to scrape");
      }

      const payload = (await response.json()) as ScrapeResponse;
      setResult(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      setError({ message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="app-shell">
      <section className="panel">
        <header className="panel__header">
          <h1>Minimal Scraper</h1>
          <p>Fetch clean snippets of any public webpage using CSS selectors.</p>
        </header>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Target URL</span>
            <input
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
              autoFocus
            />
          </label>

          <label className="field">
            <span>CSS Selector</span>
            <input
              type="text"
              placeholder="body"
              value={selector}
              onChange={(event) => setSelector(event.target.value)}
            />
            <small>
              Use any valid CSS selector. Defaults to <code>body</code>.
            </small>
          </label>

          <button type="submit" disabled={isLoading}>
            {isLoading ? "Scraping…" : "Scrape"}
          </button>
        </form>

        {error ? (
          <div className="status status--error">{error.message}</div>
        ) : null}

        {result ? (
          <section className="result">
            <header className="result__meta">
              <div>
                <span className="label">Source</span>
                <a href={result.url} target="_blank" rel="noreferrer">
                  {result.url}
                </a>
              </div>
              {result.selector ? (
                <div>
                  <span className="label">Selector</span>
                  <code>{result.selector}</code>
                </div>
              ) : null}
              <div>
                <span className="label">Fetched</span>
                <time dateTime={result.fetchedAt}>
                  {new Date(result.fetchedAt).toLocaleString()}
                </time>
              </div>
            </header>

            <article className="result__content">
              <h2>Extracted Nodes ({result.extracted.length})</h2>
              {result.extracted.length === 0 ? (
                <p className="muted">No nodes matched the selector.</p>
              ) : (
                <ul className="snippets">
                  {result.extracted.map((node, index) => (
                    <li key={`${index}-${node.text.slice(0, 32)}`}>
                      <pre>{node.text}</pre>
                      <details>
                        <summary>View HTML</summary>
                        <code>{node.html}</code>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            <footer className="result__footer">
              <h3>Page Metadata</h3>
              <dl>
                <div>
                  <dt>Title</dt>
                  <dd>{result.metadata.title ?? "—"}</dd>
                </div>
                <div>
                  <dt>Description</dt>
                  <dd>{result.metadata.description ?? "—"}</dd>
                </div>
                <div>
                  <dt>Content-Type</dt>
                  <dd>{result.metadata.contentType ?? "—"}</dd>
                </div>
              </dl>
            </footer>
          </section>
        ) : null}
      </section>
    </main>
  );
}
