import { useCallback, useEffect, useRef, useState } from "react";
import { getWordOfTheDay, getWords, type Word, type WordOfTheDay } from "@/lib/api";
import { formatWordDate, splitSenses } from "@/lib/words";

const isWide = () => window.matchMedia("(min-width: 768px)").matches;

function WordBody({ word }: { word: Word }) {
  return (
    <>
      <div className="flex flex-col gap-3 text-gray-900">
        {splitSenses(word.definition).map((sense) => (
          <p key={sense}>{sense}</p>
        ))}
      </div>
      {word.note && <p className="mt-6 border-l-4 border-gray-400 pl-4 text-gray-700">{word.note}</p>}
      {word.source && (
        <a
          href={word.source}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block text-gray-700 underline underline-offset-4 hover:text-gray-900"
        >
          πηγή
        </a>
      )}
    </>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <p role="alert" className="py-6 text-center" lang="en">
      The words could not be loaded.{" "}
      <button type="button" onClick={onRetry} className="font-bold underline underline-offset-4">
        Try again
      </button>
    </p>
  );
}

const Loading = () => (
  <p role="status" className="py-6 text-center text-gray-600" lang="en">
    Loading..
  </p>
);

function PastWords({ todayId }: { todayId: number }) {
  const [words, setWords] = useState<Word[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [failed, setFailed] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const nextPage = useRef(1);
  const loading = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const loadNext = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    try {
      const { items, hasMore } = await getWords(nextPage.current);
      nextPage.current += 1;
      // A word published while the page is open shifts the pages, so the next one can repeat a word.
      setWords((prev) => {
        const known = new Set(prev.map((w) => w.id));
        return [...prev, ...items.filter((w) => !known.has(w.id))];
      });
      setHasMore(hasMore);
    } catch {
      setFailed(true);
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    void loadNext();
  }, [loadNext]);

  // Observing again after every page reports the sentinel even if it never left the screen.
  useEffect(() => {
    if (!sentinel.current || !hasMore || failed) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && void loadNext(), {
      rootMargin: "600px",
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [words, hasMore, failed, loadNext]);

  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [activeId]);

  const past = words.filter((w) => w.id !== todayId);
  const active = past.find((w) => w.id === activeId);
  if (past.length === 0 && !hasMore) return null;

  return (
    <section className="mt-16">
      <h2 className="border-b border-gray-400 pb-2 text-xl font-bold">Παρελθοντικές</h2>
      <div className="md:grid md:grid-cols-2 md:gap-12">
        <div className="py-4">
          <ul>
            {past.map((word) => (
              <li key={word.id}>
                <button
                  type="button"
                  aria-expanded={word.id === activeId}
                  onPointerEnter={(e) => e.pointerType === "mouse" && isWide() && setActiveId(word.id)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && isWide() && setActiveId(word.id)}
                  onClick={() => setActiveId((id) => (id === word.id && !isWide() ? null : word.id))}
                  className={`flex w-full items-baseline justify-between gap-4 rounded-lg px-3 py-2 text-left ${
                    word.id === activeId ? "bg-gray-300" : ""
                  }`}
                >
                  <span className="min-w-0 break-words font-serif text-lg">{word.word}</span>
                  <time lang="en" dateTime={word.publishedOn} className="shrink-0 text-sm text-gray-500">
                    {formatWordDate(word.publishedOn)}
                  </time>
                </button>
                {word.id === activeId && (
                  <div className="px-3 pb-6 pt-3 md:hidden">
                    <WordBody word={word} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          {failed && <LoadError onRetry={loadNext} />}
          {hasMore && !failed && <Loading />}
          <div ref={sentinel} />
        </div>
        <div className="hidden md:block">
          <div ref={panel} className="sticky top-12 max-h-[calc(100vh-3rem)] overflow-y-auto py-6">
            {active && (
              <>
                <h3 className="mb-4 font-serif text-2xl font-bold">{active.word}</h3>
                <WordBody word={active} />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Words() {
  const [today, setToday] = useState<WordOfTheDay | null>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setToday(await getWordOfTheDay());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) return <LoadError onRetry={load} />;
  if (today === undefined) return <Loading />;
  if (today === null) return <p className="pb-6 text-center">No words, yet 🤓</p>;

  return (
    <div lang="el">
      <article className="mx-auto w-full max-w-3xl text-lg">
        <p className="text-sm text-gray-600" lang="en">
          <time dateTime={today.date}>{formatWordDate(today.date)}</time>
        </p>
        <h2 className="mb-6 mt-2 break-words font-serif text-4xl font-bold md:text-5xl">{today.word.word}</h2>
        <WordBody word={today.word} />
      </article>
      <PastWords todayId={today.word.id} />
    </div>
  );
}
