import { useState } from "react";
import styles from "./RecommendationsList.module.css";

function normalizeTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map(String).filter(Boolean);
  if (typeof tags === "string") {
    return tags.split(/[,;|]/).map((t) => t.trim()).filter(Boolean);
  }
  return [];
}

function RecCard({ rec, rank }) {
  const [imgErr, setImgErr] = useState(false);
  const coverUrl = rec.coverId ? `/api/cover/${rec.coverId}?size=M` : null;
  const tags = normalizeTags(rec.tags);
  const title = rec.title != null ? String(rec.title) : "Unknown title";
  const author = rec.author != null ? String(rec.author) : "Unknown author";
  const reason = rec.reason != null ? String(rec.reason) : "";

  return (
    <div className={styles.card}>
      <div className={styles.rank}>
        {String(rank).padStart(2, "0")}
      </div>
      <div className={styles.coverWrap}>
        {coverUrl && !imgErr ? (
          <img
            src={coverUrl}
            alt={title}
            className={styles.cover}
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className={styles.coverFallback}>📖</div>
        )}
      </div>
      <div className={styles.info}>
        <p className={styles.title}>{title}</p>
        <p className={styles.author}>
          {author}
          {rec.year ? <span className={styles.year}> · {rec.year}</span> : null}
        </p>
        {reason ? <p className={styles.reason}>{reason}</p> : null}
        {tags.length > 0 && (
          <div className={styles.tags}>
            {tags.map((tag) => (
              <span key={`${rank}-${tag}`} className={styles.tag}>{tag}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function RecommendationsList({ recs, loading, error, onRefresh, hasLibrary }) {
  const safeRecs = Array.isArray(recs) ? recs : [];

  return (
    <div>
      <div className={styles.header}>
        <h2 className={styles.heading}>
          Books <em>chosen for you</em>
        </h2>
        <button
          className={styles.refreshBtn}
          onClick={onRefresh}
          disabled={loading || !hasLibrary}
        >
          {loading ? (
            <><span className={styles.spinner} /> Thinking…</>
          ) : (
            <>↻ Refresh</>
          )}
        </button>
      </div>

      {error && (
        <div className={styles.error}>
          ⚠ {error}
        </div>
      )}

      {loading && safeRecs.length === 0 && (
        <div className={styles.loadingState}>
          <div className={styles.bigSpinner} />
          <p>Analyzing your reading history…</p>
          <p className={styles.loadingSub}>This takes about 10 seconds</p>
        </div>
      )}

      {!loading && safeRecs.length === 0 && !error && (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>🤖</div>
          <p className={styles.emptyText}>No recommendations yet</p>
          <p className={styles.emptySub}>
            {hasLibrary
              ? 'Go to "My Library" and click "Get Recommendations"'
              : "Add books to your library first"}
          </p>
        </div>
      )}

      {safeRecs.length > 0 && (
        <div className={styles.list}>
          {safeRecs.map((rec, i) => (
            <RecCard key={`${rec.title}-${rec.author}-${i}`} rec={rec} rank={i + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
