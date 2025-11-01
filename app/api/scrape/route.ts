import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

const MAX_NODES = 20;

type Payload = {
  url?: unknown;
  selector?: unknown;
};

const USER_AGENT =
  "MinimalScraper/0.1 (+https://agentic-9b7dae29.vercel.app; contact: support@example.com)";

export async function POST(request: Request) {
  let payload: Payload;

  try {
    payload = (await request.json()) as Payload;
  } catch {
    return NextResponse.json(
      { message: "Malformed JSON payload" },
      { status: 400 }
    );
  }

  const inputUrl = typeof payload.url === "string" ? payload.url.trim() : "";
  const selector =
    typeof payload.selector === "string" && payload.selector.trim()
      ? payload.selector.trim()
      : "body";

  let targetUrl: URL;

  try {
    targetUrl = new URL(inputUrl);
  } catch {
    return NextResponse.json(
      { message: "Provide a valid URL including the protocol." },
      { status: 400 }
    );
  }

  if (!/https?:/.test(targetUrl.protocol)) {
    return NextResponse.json(
      { message: "Only HTTP(S) schemes are supported." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(targetUrl.toString(), {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          message: `Target responded with status ${response.status}`,
        },
        { status: 502 }
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) {
      return NextResponse.json(
        { message: `Unsupported content type: ${contentType || "unknown"}` },
        { status: 415 }
      );
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const nodes: { text: string; html: string }[] = [];
    $(selector)
      .slice(0, MAX_NODES)
      .each((_, element) => {
        const text = $(element).text().trim();
        const snippet = $(element).clone().html()?.trim() ?? "";
        nodes.push({
          text: text.length === 0 ? "(empty text node)" : text,
          html: snippet,
        });
      });

    const metadata = {
      title: $("head > title").first().text().trim() || undefined,
      description:
        $('meta[name="description"]').attr("content")?.trim() || undefined,
      contentType: contentType.split(";")[0] || undefined,
    };

    return NextResponse.json({
      success: true,
      url: response.url || targetUrl.toString(),
      selector,
      extracted: nodes,
      metadata,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error while scraping";
    return NextResponse.json({ message }, { status: 500 });
  }
}
