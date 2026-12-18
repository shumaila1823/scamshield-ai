import { useState } from 'react';
import { CheckSquare, ShieldCheck, Square } from 'lucide-react';
import { EDUCATION_TOPICS } from '../data/samples.ts';

interface EducationViewProps {
  onOpenAnalyzer: () => void;
}

export function EducationView({ onOpenAnalyzer }: EducationViewProps) {
  const [selectedId, setSelectedId] = useState(EDUCATION_TOPICS[0].id);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const topic =
    EDUCATION_TOPICS.find((t) => t.id === selectedId) ?? EDUCATION_TOPICS[0];

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            Security Education Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Practical guides, red-flag examples, and safety checklists across eight
            common fraud categories.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAnalyzer}
          className="rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
        >
          Practice in Analyzer
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Topic Selector List */}
        <nav
          aria-label="Security education topics"
          className="rounded-xl border border-slate-800 bg-[#0D1526] p-3 lg:col-span-4"
        >
          <div className="space-y-1">
            {EDUCATION_TOPICS.map((item) => {
              const active = item.id === topic.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex w-full flex-col rounded-lg px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    active
                      ? 'bg-cyan-500/12 text-cyan-200'
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <span className="text-sm font-medium">{item.title}</span>
                  <span className="mt-0.5 text-xs text-slate-400">
                    {item.category} · {item.readTime}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Selected Topic Detail */}
        <article className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526] lg:col-span-8">
          {topic.image && !failedImages[topic.id] && (
            <div className="relative h-52 overflow-hidden border-b border-slate-800">
              <img
                src={topic.image}
                alt={topic.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [topic.id]: true }))
                }
                className="h-full w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1526] via-transparent to-transparent"
                aria-hidden="true"
              />
            </div>
          )}

          <div className="space-y-6 p-6 md:p-8">
            <div>
              <p className="text-xs text-cyan-400">
                {topic.category} · {topic.readTime}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-slate-50">
                {topic.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {topic.summary}
              </p>
            </div>

            {/* Red Flags */}
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Common warning signs
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                {topic.redFlags.map((flag) => (
                  <li key={flag} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                      aria-hidden="true"
                    />
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Example */}
            <div className="rounded-lg border border-slate-800 bg-[#070D19] p-4">
              <p className="text-xs font-medium text-slate-400">
                {topic.exampleLabel}
              </p>
              <p className="mt-2 font-mono text-xs leading-relaxed text-slate-200">
                {topic.exampleText}
              </p>
            </div>

            {/* Interactive Safety Checklist */}
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Practical safety checklist
              </h3>
              <div className="mt-3 divide-y divide-slate-800/80 border-y border-slate-800/80">
                {topic.checklist.map((step, idx) => {
                  const key = `${topic.id}-${idx}`;
                  const checked = !!checkedItems[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleCheck(key)}
                      className="flex w-full items-start gap-3 py-3 text-left text-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      {checked ? (
                        <CheckSquare
                          className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                      <span className={checked ? 'text-slate-400 line-through' : 'text-slate-200'}>
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
