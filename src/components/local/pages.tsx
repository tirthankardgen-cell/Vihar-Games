import Link from "next/link";
import { getGame } from "@/lib/catalog/registry";
import { editions, type EditionId } from "@/lib/catalog/editions";
import rules from "@/games/local/rules.json";
import { Frame, Plate, titleOf } from "./frame";
import { RuleCards } from "./rule-cards";
import styles from "./edition.module.css";
export function Overview({ id }: { id: EditionId }) {
  const game = getGame(id)!;
  return (
    <Frame id={id}>
      <section className={styles.spread}>
        <div className={styles.copy}>
          <p className={styles.kicker}>
            {game.category} · {game.playersLabel}
          </p>
          <h1>{game.name}</h1>
          <p className={styles.lead}>{game.description}</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={`/${id}/play`}>
              Play {game.name} →
            </Link>
            <Link className={styles.link} href={`/${id}/how-to-play`}>
              How to play
            </Link>
          </div>
        </div>
        <Plate id={id} />
      </section>
    </Frame>
  );
}
export function Rules({ id }: { id: EditionId }) {
  return (
    <Frame id={id}>
      <section className={styles.spread}>
        <div className={styles.rulesIntro}>
          <p className={styles.kicker}>{editions[id].theme}</p>
          <h1>How to play</h1>
          <Plate id={id} />
        </div>
        <RuleCards items={rules[id]} id={id} title={titleOf(id)} />
      </section>
    </Frame>
  );
}
