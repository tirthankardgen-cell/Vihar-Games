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
}: {
  id: EditionId;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const { palette, theme } = editions[id];
  return (
    <main
      id="main-content"
      className={styles.shell}
      data-edition={id}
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
        <Link href={`/${id}`} className={styles.imprint}>
          <span className={styles.seal} aria-hidden="true">
            वि
          </span>
          <span>
            {titleOf(id)}
            <small>{theme}</small>
          </span>
        </Link>
        <nav>
          {actions}
          <Link
            className={styles.home}
            href="/#collection"
            aria-label="Game collection"
          >
            Collection ↗
          </Link>
        </nav>
      </header>
      {children}
    </main>
  );
}
