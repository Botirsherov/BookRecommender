import { useState } from "react";
import styles from "./BookCard.module.css";

function Stars({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className={styles.stars}>
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          className={`${styles.star} ${s <= (hover || value) ? styles.starFilled : ""}`}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(s)}
          title={`Rate ${s} star${s > 1 ? "s" : ""}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function BookCard({ book, onRate, onRemove }) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className={styles.card}>
      <div className={styles.coverWrap}>
        {book.coverId && !imgErr ? (
          <img
            src={`/api/cover/${book.coverId}?size=M`}
            alt={book.title}
            className={styles.coverImg}
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className={styles.coverFallback}>
            <span className={styles.coverEmoji}>📚</span>
            <span className={styles.coverTitleSm}>{book.title}</span>
          </div>
        )}
      </div>
      <div className={styles.body}>
        <p className={styles.title}>{book.title}</p>
        <p className={styles.author}>{book.author}</p>
        <div className={styles.ratingRow}>
          <Stars value={book.rating} onChange={onRate} />
          <span className={styles.ratingLabel}>
            {book.rating ? `${book.rating}/5` : "Rate it"}
          </span>
        </div>
        <button className={styles.remove} onClick={onRemove}>
          Remove
        </button>
      </div>
    </div>
  );
}
