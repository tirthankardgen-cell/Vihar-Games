"use client";
import Link from "next/link";
import { useState } from "react";
import styles from "./edition.module.css";
export function RuleCards({
  items,
  id,
  title,
}: {
  items: string[];
  id: string;
  title: string;
}) {
  const [page, setPage] = useState(0);
  return (
    <article className={styles.rulebook}>
      <header>
        <span>{title}</span>
        <Link href={`/${id}/play`}>Play →</Link>
      </header>
      <section aria-live="polite">
        <h2>How to play</h2>
        <p>{items[page]}</p>
      </section>
      <footer>
        <button disabled={!page} onClick={() => setPage(page - 1)}>
          ← Previous
        </button>
        <span>
          {page + 1} / {items.length}
        </span>
        <button
          disabled={page + 1 === items.length}
          onClick={() => setPage(page + 1)}
        >
          Next →
        </button>
      </footer>
    </article>
  );
}
