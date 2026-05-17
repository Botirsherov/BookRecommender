import styles from "./LibraryGrid.module.css";
import BookCard from "./BookCard.jsx";

export default function LibraryGrid({ library, onRate, onRemove, onGetRec, loading }) {
  return (
    <div>
      <div className={styles.toolbar}>
        <p className={styles.hint}>
          {library.length === 0
            ? "Search for books above to build your library"
            : `${library.length} book${library.length !== 1 ? "s" : ""} — rate them to improve recommendations`}
        </p>
        <button
          className={styles.recBtn}
          onClick={onGetRec}
          disabled={loading || library.length === 0}
        >
          {loading ? (
            <>
              <span className={styles.spinner} />
              Finding books…
            </>
          ) : (
            <>✨ Get Recommendations</>
          )}
        </button>
      </div>

      {library.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📚</div>
          <p className={styles.emptyText}>Your library is empty</p>
          <p className={styles.emptySub}>Search for books you've read and add them above</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {library.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onRate={(r) => onRate(book.id, r)}
              onRemove={() => onRemove(book.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
