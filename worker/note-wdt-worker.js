// note-wdt-worker.js
// Cloudflare Worker: NoteのRSSを中継して、記事一覧をJSONで返す
// 使い方: https://<your-worker>.workers.dev/?user=<noteのユーザー名>

// 呼び出しを許可するページ（自分のGitHub Pagesとローカル確認用）に書き換える
const ALLOWED_ORIGINS = [
  "https://YOUR-NAME.github.io",
  "http://localhost:8000",
];

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      "Vary": "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: { ...cors, "Access-Control-Allow-Methods": "GET" } });
    }
    if (request.method !== "GET") {
      return json({ error: "method not allowed" }, 405, cors);
    }

    // ユーザー名だけを受け付ける（任意URLを中継する「踏み台」にしないため）
    const user = new URL(request.url).searchParams.get("user") || "";
    if (!/^[A-Za-z0-9_]{1,40}$/.test(user)) {
      return json({ error: "invalid user" }, 400, cors);
    }

    const res = await fetch(`https://note.com/${user}/rss`, {
      cf: { cacheTtl: 900, cacheEverything: true }, // 15分キャッシュしてNoteへの負荷を抑える
    });
    if (!res.ok) {
      return json({ error: "rss not found" }, res.status === 404 ? 404 : 502, cors);
    }

    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
      const d = new Date(pick(m[1], "pubDate"));
      return {
        title: pick(m[1], "title"),
        link: pick(m[1], "link"),
        pubDate: isNaN(d) ? null : d.toISOString(),
      };
    });

    return json({ user, fetchedAt: new Date().toISOString(), items }, 200, cors);
  },
};

// <tag>…</tag> の中身を取り出す（CDATAにも対応）
function pick(s, tag) {
  const re = new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`);
  const m = s.match(re);
  return m ? m[1].trim() : "";
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
