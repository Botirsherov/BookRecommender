import { useState, useEffect, useRef, useCallback } from "react";
import styles from "./SearchBar.module.css";

function ResultCover({ coverId }) {
  const [imgErr, setImgErr] = useState(false);
  if (!coverId || imgErr) {
    return <div className={styles.resultCoverFallback} style={{ display: "flex" }}>📖</div>;
  }
  return (
    <img
      src={`/api/cover/${coverId}?size=S`}
      alt=""
      onError={() => setImgErr(true)}
    />
  );
}

export default function SearchBar({ onAdd }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDrop, setShowDrop] = useState(false);
  const debounceRef = useRef(null);
  const wrapRef = useRef(null);
  const searchAbortRef = useRef(null);

  const search = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      searchAbortRef.current?.abort();
      setResults([]);
      setShowDrop(false);
      setSearching(false);
      return;
    }
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setSearching(true);
    setShowDrop(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      const data = await res.json();
      if (!controller.signal.aborted) setResults(data.books || []);
    } catch (err) {
      if (err.name !== "AbortError") setResults([]);
    }
    if (!controller.signal.aborted) setSearching(false);
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 380);
    return () => clearTimeout(debounceRef.current);
  }, [query, search]);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowDrop(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => () => searchAbortRef.current?.abort(), []);

  const handleAdd = (book) => {
    onAdd(book);
    setQuery("");
    setShowDrop(false);
    setResults([]);
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <div className={styles.inputWrap}>
        <svg className={styles.icon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          className={styles.input}
          placeholder='Search for a book you have read - e.g. "1984", "Dune", "Harry Potter"...'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowDrop(true)}
        />
        {query && (
          <button className={styles.clear} onClick={() => { setQuery(""); setShowDrop(false); }}>✕</button>
        )}
      </div>

      {showDrop && (
        <div className={styles.dropdown}>
          {searching && (
            <div className={styles.status}>
              <span className={styles.spinner} /> Searching Open Library…
            </div>
          )}
          {!searching && results.length === 0 && (
            <div className={styles.status}>No books found for "{query}"</div>
          )}
          {results.map((book) => (
            <button key={book.id} className={styles.resultItem} onClick={() => handleAdd(book)}>
              <div className={styles.resultCover}>
                <ResultCover coverId={book.coverId} />
              </div>
              <div className={styles.resultInfo}>
                <div className={styles.resultTitle}>{book.title}</div>
                <div className={styles.resultMeta}>
                  {book.author}{book.year ? ` · ${book.year}` : ""}
                </div>
              </div>
              <span className={styles.addLabel}>+ Add</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
