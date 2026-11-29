import Link from "next/link";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { editions, type EditionId } from "@/lib/catalog/editions";
import styles from "./edition.module.css";

export const titleOf = (id: EditionId) =>
  id
    .split("-")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ")
    .replace("And", "and");
export function Plate({ id }: { id: EditionId }) {
  return (
    <figure className={styles.plate}>
      <Image
        src={`/editions/${id}.svg`}
        alt=""
        width={420}
        height={290}
        unoptimized
        priority
      />
    </figure>
  );
}
export function Frame({
  id,
  children,
  actions,
  embedded = false,
}: {
  id: EditionId;
  children: ReactNode;
  actions?: ReactNode;
  embedded?: boolean;
}) {
  const { palette, theme } = editions[id];
  const imprint = <>
    <span className={styles.seal} aria-hidden="true">वि</span>
    <span>{titleOf(id)}<small>{theme}</small></span>
  </>;
  return (
    <main
      id="main-content"
      className={styles.shell}
      data-edition={id}
      data-vihar-embedded={embedded || undefined}
      style={
        {
          "--sheet": palette[0],
          "--pen": palette[1],
          "--paint": palette[2],
          "--trim": palette[3],
        } as CSSProperties
      }
    >
      <header className={styles.nav}>
        {embedded ? <span className={styles.imprint}>{imprint}</span> : <Link href={`/${id}`} className={styles.imprint}>{imprint}</Link>}
        <nav>
          {actions}
          {!embedded && <Link
            className={styles.home}
            href="/#collection"
            aria-label="Game collection"
          >
            Collection ↗
          </Link>}
        </nav>
      </header>
      {children}
    </main>
  );
}
