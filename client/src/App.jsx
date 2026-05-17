import { useState, useEffect } from "react";
import styles from "./App.module.css";
import SearchBar from "./components/SearchBar.jsx";
import LibraryGrid from "./components/LibraryGrid.jsx";
import RecommendationsList from "./components/RecommendationsList.jsx";
import Toast from "./components/Toast.jsx";

export default function App() {
  const [library, setLibrary] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bookrec_library") || "[]"); }
    catch { return []; }
  });
  const [tab, setTab] = useState("library");
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRec, setLoadingRec] = useState(false);
  const [toast, setToast] = useState({ msg: "", show: false });
  const [recError, setRecError] = useState("");

  useEffect(() => {
    localStorage.setItem("bookrec_library", JSON.stringify(library));
  }, [library]);

  const showToast = (msg) => {
    setToast({ msg, show: true });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 2800);
  };

  const addBook = (book) => {
    if (library.find((b) => b.id === book.id)) {
      showToast("Already in your library");
      return;
    }
    setLibrary((prev) => [{ ...book, rating: 0, addedAt: Date.now() }, ...prev]);
    showToast(`"${book.title}" added to library`);
    setTab("library");
  };

  const setRating = (id, rating) =>
    setLibrary((prev) => prev.map((b) => (b.id === id ? { ...b, rating } : b)));

  const removeBook = (id) => setLibrary((prev) => prev.filter((b) => b.id !== id));

  const getRecommendations = async () => {
    if (library.length === 0) { showToast("Add some books first!"); return; }
    setLoadingRec(true);
    setRecError("");
    setRecommendations([]);
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ library }),
      });
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Server returned an invalid response");
      }
      if (!res.ok) throw new Error(data.error || "Request failed");
      const recs = Array.isArray(data.recommendations) ? data.recommendations : [];
      if (recs.length === 0) {
        throw new Error("No recommendations returned. Try again or add more rated books.");
      }
      setRecommendations(recs);
      setTab("recommendations");
    } catch (err) {
      setRecError(err.message);
      showToast("Failed to get recommendations");
    }
    setLoadingRec(false);
  };

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>AI-Powered Book Discovery</p>
        <h1 className={styles.headline}>
          Your next great read<br />is <em>waiting</em> for you
        </h1>
        <p className={styles.sub}>
          Search books you've read, rate them, and get personalized AI recommendations.
        </p>
      </header>

      <SearchBar onAdd={addBook} />

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === "library" ? styles.tabActive : ""}`}
          onClick={() => setTab("library")}
        >
          My Library
          {library.length > 0 && <span className={styles.badge}>{library.length}</span>}
        </button>
        <button
          className={`${styles.tab} ${tab === "recommendations" ? styles.tabActive : ""}`}
          onClick={() => setTab("recommendations")}
        >
          Recommendations
          {recommendations.length > 0 && <span className={styles.badge}>{recommendations.length}</span>}
        </button>
      </div>

      {tab === "library" && (
        <LibraryGrid
          library={library}
          onRate={setRating}
          onRemove={removeBook}
          onGetRec={getRecommendations}
          loading={loadingRec}
        />
      )}

      {tab === "recommendations" && (
        <RecommendationsList
          recs={recommendations}
          loading={loadingRec}
          error={recError}
          onRefresh={getRecommendations}
          hasLibrary={library.length > 0}
        />
      )}

      <Toast msg={toast.msg} show={toast.show} />
    </div>
  );
}
