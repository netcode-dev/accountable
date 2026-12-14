import { Search as SearchIcon } from "lucide-react";
import { useEffect, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { useSearch } from "../api/hooks";
import type { SearchResults } from "../api/types";

const GROUPS = [
  { key: "organizations", label: "Organizations" },
  { key: "contacts", label: "Contacts" },
  { key: "deals", label: "Deals" },
] as const;

// How long typing pauses before searching
const PAUSE_MS = 150;

const optionId = (path: string) => `search-result${path.replaceAll("/", "-")}`;

// Every result in the order shown, with the page it opens
const paths = (results: SearchResults) =>
  GROUPS.flatMap(({ key }) => results[key].map((match) => `/${key}/${match.id}`));

function usePaused(value: string) {
  const [paused, setPaused] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setPaused(value), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return paused;
}

export default function Search() {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>();
  const navigate = useNavigate();

  const typed = text.trim();
  const term = usePaused(typed);
  const query = useSearch(term);
  const results = typed && term ? query.data : undefined;
  const options = results ? paths(results) : [];
  const current = term === typed && !query.isPlaceholderData;
  const shown = open && typed !== "" && (results !== undefined || query.error !== null);

  const choose = (path: string) => {
    setText("");
    setOpen(false);
    setActive(undefined);
    void navigate(path);
  };

  const move = (step: 1 | -1) => {
    const from = active ? options.indexOf(active) : -1;
    const next = from === -1 && step === -1 ? options.length - 1 : from + step;
    setActive(options[(next + options.length) % options.length]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setOpen(false);
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && shown && active && options.includes(active)) {
      event.preventDefault();
      choose(active);
    }
  };

  return (
    <div className="relative w-96">
      <SearchIcon className="text-slate absolute top-2.5 left-3 size-4" aria-hidden />
      <input
        className="bg-panel placeholder:text-slate w-full rounded-lg py-2 pr-3 pl-9"
        role="combobox"
        aria-label="Search"
        aria-expanded={shown}
        aria-controls="search-results"
        aria-autocomplete="list"
        aria-activedescendant={shown && active ? optionId(active) : undefined}
        placeholder="Search organizations, contacts and deals"
        autoComplete="off"
        maxLength={200}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setActive(undefined);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {shown && (
        <Popup
          error={query.error}
          results={results}
          empty={current && options.length === 0}
          active={active}
          onChoose={choose}
          onHover={setActive}
        />
      )}
    </div>
  );
}

interface ListProps {
  active?: string;
  onChoose: (path: string) => void;
  onHover: (path: string) => void;
}

function Popup({
  error,
  results,
  empty,
  ...list
}: ListProps & { error: Error | null; results?: SearchResults; empty: boolean }) {
  return (
    <div className="bg-menu absolute top-full z-30 mt-1 w-full rounded-xl p-1.5 shadow-lg">
      {error && (
        <p role="alert" className="px-2.5 py-2 font-semibold">
          {error.message}
        </p>
      )}
      {results && <Results results={results} {...list} />}
      {results && empty && (
        <p role="status" className="hint px-2.5 py-2">
          No matches
        </p>
      )}
    </div>
  );
}

function Results({ results, active, onChoose, onHover }: ListProps & { results: SearchResults }) {
  return (
    <div id="search-results" role="listbox" aria-label="Search results">
      {GROUPS.filter(({ key }) => results[key].length > 0).map(({ key, label }) => (
        <div key={key} role="group" aria-labelledby={`search-${key}`}>
          <p id={`search-${key}`} className="hint px-2.5 pt-2 pb-1 font-bold">
            {label}
          </p>
          {results[key].map((match) => {
            const path = `/${key}/${match.id}`;
            return (
              // The keyboard works through the input, which keeps the focus
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <div
                key={match.id}
                id={optionId(path)}
                role="option"
                tabIndex={-1}
                aria-selected={path === active}
                className={`cursor-pointer truncate rounded-lg px-2.5 py-1.5 ${path === active ? "bg-menu-hover" : ""}`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => onHover(path)}
                onClick={() => onChoose(path)}
              >
                {match.name}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
