import styles from "./Toast.module.css";

export default function Toast({ msg, show }) {
  return (
    <div className={`${styles.toast} ${show ? styles.show : ""}`}>
      {msg}
    </div>
  );
}
