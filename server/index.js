require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";
const DIST_DIR = path.join(__dirname, "../client/dist");
const INDEX_HTML = path.join(DIST_DIR, "index.html");
const hasBuiltClient = fs.existsSync(INDEX_HTML);

app.use(cors());
app.use(express.json());
if (hasBuiltClient) {
  app.use(express.static(DIST_DIR));
}

// Search books via Open Library
app.get("/api/search", async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) return res.json({ books: [] });
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&fields=key,title,author_name,first_publish_year,cover_i,subject&limit=10`;
    const response = await fetch(url);
    const data = await response.json();
    const books = (data.docs || []).map((d) => ({
      id: d.key,
      title: d.title,
      author: (d.author_name || []).slice(0, 2).join(", ") || "Unknown",
      year: d.first_publish_year || null,
      coverId: d.cover_i || null,
      subjects: (d.subject || []).slice(0, 6),
    }));
    res.json({ books });
  } catch (err) {
    console.error("Search error:", err.message);
    res.status(500).json({ error: "Search failed", books: [] });
  }
});

// Proxy book covers
app.get("/api/cover/:coverId", async (req, res) => {
  const { coverId } = req.params;
  const { size = "M" } = req.query;
  try {
    const imgRes = await fetch(`https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`);
    if (!imgRes.ok) return res.status(404).send("No cover");
    res.set("Content-Type", "image/jpeg");
    res.set("Cache-Control", "public, max-age=86400");
    imgRes.body.pipe(res);
  } catch {
    res.status(500).send("Cover fetch failed");
  }
});

function pickField(obj, ...keys) {
  for (const key of keys) {
    if (obj[key] != null && obj[key] !== "") return obj[key];
    const match = Object.keys(obj).find((k) => k.toLowerCase() === key.toLowerCase());
    if (match && obj[match] != null && obj[match] !== "") return obj[match];
  }
  return null;
}

function normalizeTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map(String).map((t) => t.trim()).filter(Boolean);
  if (typeof tags === "string") {
    return tags.split(/[,;|]/).map((t) => t.trim()).filter(Boolean);
  }
  return [];
}

function normalizeRec(raw) {
  if (!raw || typeof raw !== "object") return null;
  const src = raw.book || raw.book_details || raw.details || raw;
  let title = pickField(src, "title", "book_title", "bookTitle", "name", "book");
  let author = pickField(src, "author", "authors", "author_name", "writer", "by");
  if (Array.isArray(author)) author = author.join(", ");
  if (typeof title === "object") title = pickField(title, "title", "name") || String(title);
  if (typeof author === "object") author = pickField(author, "author", "name") || String(author);
  title = title != null ? String(title).trim() : "";
  author = author != null ? String(author).trim() : "";
  if (!title || !author) return null;

  const yearRaw = pickField(src, "year", "publish_year", "publication_year", "published");
  const year = yearRaw != null && !Number.isNaN(Number(yearRaw)) ? Number(yearRaw) : null;
  let reason = pickField(src, "reason", "explanation", "why", "description", "summary");
  if (reason != null) reason = String(reason).trim();

  const searchQuery =
    pickField(src, "searchQuery", "search_query", "query") || `${title} ${author}`;

  return {
    title,
    author,
    year,
    reason: reason || "",
    tags: normalizeTags(pickField(src, "tags", "genres", "genre", "categories")),
    searchQuery: String(searchQuery).trim(),
  };
}

function isBookLike(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const src = item.book || item.book_details || item.details || item;
  return Boolean(
    pickField(src, "title", "book_title", "bookTitle", "name", "book") &&
    pickField(src, "author", "authors", "author_name", "writer", "by")
  );
}

function extractRecs(parsed) {
  if (Array.isArray(parsed)) {
    return parsed.filter(isBookLike);
  }
  if (!parsed || typeof parsed !== "object") return [];

  // Single book object (common when Ollama returns one book instead of an array)
  if (isBookLike(parsed)) return [parsed];

  // Wrapper: {"recommendations": [...]} — only use arrays whose items look like books
  for (const val of Object.values(parsed)) {
    if (Array.isArray(val) && val.length > 0 && val.every(isBookLike)) {
      return val;
    }
  }

  // Map of books: {"0": {...}, "1": {...}}
  const values = Object.values(parsed);
  if (values.length > 0 && values.every(isBookLike)) {
    return values;
  }

  return [];
}

// AI Recommendations via local Ollama
app.post("/api/recommend", async (req, res) => {
  const { library } = req.body;
  if (!library || library.length === 0) {
    return res.status(400).json({ error: "Library is empty" });
  }

  const readTitles = library.map(b => `"${b.title}"`).join(", ");

  const bookList = library
    .map((b) =>
      `- "${b.title}" by ${b.author}${b.rating ? ` (rated ${b.rating}/5 stars)` : ""}${
        b.subjects?.length ? ` [themes: ${b.subjects.slice(0, 3).join(", ")}]` : ""
      }`
    )
    .join("\n");

  const prompt = `You are a book recommendation expert. A reader has already read these books:
${bookList}

Recommend 5 DIFFERENT books that are NOT in the list above. Do NOT recommend ${readTitles} or any book already listed.
Choose well-known books from different authors that match the reader's taste.

Respond with ONLY a JSON array. No markdown, no explanation, just raw JSON.
The array must have exactly 5 objects. Each object must have:
- "title": book title (string)
- "author": author name (string)  
- "year": year as number or null
- "reason": why this reader would enjoy it based on what they read (2 sentences)
- "tags": 3 genre tags (array of strings)
- "searchQuery": title and author for searching (string)

Start your response with [ and end with ]`;

  try {
    console.log(`\nAsking Ollama (${OLLAMA_MODEL}) for recommendations...`);
    console.log(`Books already read: ${readTitles}`);

    const ollamaRes = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 4096,
        },
      }),
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      throw new Error(`Ollama error ${ollamaRes.status}: ${errText}`);
    }

    const ollamaData = await ollamaRes.json();
    let text = ollamaData.response || "";
    console.log("Raw response preview:", text.slice(0, 300));

    // Clean up the response
    text = text.replace(/```json|```/g, "").trim();

    // Parse JSON - handle both array and object responses
    let rawRecs;
    try {
      rawRecs = extractRecs(JSON.parse(text));
    } catch {
      const arrayMatch = text.match(/\[[\s\S]*\]/);
      const objectMatch = text.match(/\{[\s\S]*\}/);
      if (arrayMatch) {
        rawRecs = extractRecs(JSON.parse(arrayMatch[0]));
      } else if (objectMatch) {
        rawRecs = extractRecs(JSON.parse(objectMatch[0]));
      } else {
        throw new Error("Could not parse recommendations from AI response");
      }
    }

    const readTitlesLower = library.map((b) => b.title.toLowerCase());
    let recs = rawRecs
      .map(normalizeRec)
      .filter(Boolean)
      .filter((r) => !readTitlesLower.includes(r.title.toLowerCase()))
      .slice(0, 5);

    console.log(`Got ${recs.length} valid recommendations:`, recs.map(r => r.title));

    // Fetch covers from Open Library
    const recsWithCovers = await Promise.all(
      recs.map(async (rec) => {
        try {
          const q = encodeURIComponent(rec.searchQuery || `${rec.title} ${rec.author}`);
          const searchRes = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=1&fields=cover_i,title,author_name`);
          const searchData = await searchRes.json();
          const found = searchData.docs?.[0];
          return { ...rec, coverId: found?.cover_i || null };
        } catch {
          return { ...rec, coverId: null };
        }
      })
    );

    res.json({ recommendations: recsWithCovers });

  } catch (err) {
    console.error("Recommendation error:", err.message);
    if (err.message.includes("ECONNREFUSED") || err.message.includes("fetch failed")) {
      res.status(503).json({ error: "Ollama is not running. Open the Ollama app and try again." });
    } else if (err.message.includes("not found")) {
      res.status(503).json({ error: `Model '${OLLAMA_MODEL}' not found. Run: ollama pull ${OLLAMA_MODEL}` });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

app.get("*", (req, res) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({ error: "Not found" });
  }
  if (!hasBuiltClient) {
    return res.status(503).send(
      "Frontend not built. Run `npm run build`, or use `npm run dev` and open http://localhost:5173"
    );
  }
  res.sendFile(INDEX_HTML);
});

app.listen(PORT, () => {
  console.log(`\n📚 BookRec server running at http://localhost:${PORT}`);
  console.log(`   AI: Ollama (${OLLAMA_MODEL}) at ${OLLAMA_URL}\n`);
});
