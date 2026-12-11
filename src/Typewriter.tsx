import { useEffect, useState } from "react";
import { reducedMotion } from "./effects";

export default function Typewriter({ words }: { words: string[] }) {
  const list = words.map((w) => w.trim()).filter(Boolean);
  const items = list.length ? list : ["beautiful websites"];
  const [idx, setIdx] = useState(0);
  const [sub, setSub] = useState(() => (reducedMotion() ? items[0].length : 0));
  const [del, setDel] = useState(false);

  const key = items.join("|");

  useEffect(() => {
    if (reducedMotion()) {
      setIdx(0);
      setSub(items[0].length);
      return;
    }
    const word = items[idx % items.length] ?? items[0];
    let t: number;

    if (!del && sub < word.length) {
      t = window.setTimeout(() => setSub((s) => s + 1), 75);
    } else if (!del && sub === word.length) {
      t = window.setTimeout(() => setDel(true), 1700);
    } else if (del && sub > 0) {
      t = window.setTimeout(() => setSub((s) => s - 1), 38);
    } else {
      setDel(false);
      setIdx((i) => (i + 1) % items.length);
      return;
    }

    return () => window.clearTimeout(t);
  }, [sub, del, idx, key]);

  const current = items[idx % items.length] ?? items[0];

  return <span className="tw-word">{current.slice(0, sub)}</span>;
}
