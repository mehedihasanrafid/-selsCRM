import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Modal } from '../../shared/ui/Modal';
import { LoadState, useResource } from './resource';

type Match = { id: string; name?: string; title?: string };
function Matches({ query, close }: { query: string; close: () => void }) {
  const { result, error } = useResource<Record<string, Match[]>>(
    '/search?q=' + encodeURIComponent(query),
  );
  if (!result) return <LoadState error={error} />;
  const groups = Object.entries(result.data).filter(
    ([, items]) => items.length,
  );
  return groups.length ? (
    <>
      {groups.map(([kind, items]) => (
        <section key={kind}>
          <h2>{kind[0].toUpperCase() + kind.slice(1)}</h2>
          <ul className="rows">
            {items.map((m) => (
              <li key={m.id}>
                <Link onClick={close} to={'/' + kind + '/' + m.id}>
                  {m.name || m.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  ) : (
    <p>No matching records in your scope.</p>
  );
}
export default function CommandSearch() {
  const [open, show] = useState(false);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        show((v) => !v);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim()), 250);
    return () => clearTimeout(t);
  }, [input]);
  function close() {
    show(false);
    setInput('');
    setQuery('');
  }
  return (
    <>
      <button
        onClick={() => show(true)}
        aria-label="Search records (Control or Command K)"
      >
        <Search size={16} />
      </button>
      <Modal isOpen={open} onClose={close} title="Search workspace">
        <div className="live palette">
          <label>
            Search records
            <input
              autoFocus
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          {input.trim() ? (
            query === input.trim() ? (
              <Matches query={query} close={close} />
            ) : (
              <p role="status">Searching…</p>
            )
          ) : (
            <ul className="rows">
              <li>
                <Link to="/leads/new" onClick={close}>
                  Create lead
                </Link>
              </li>
              <li>
                <Link to="/my-day" onClick={close}>
                  Open My Day
                </Link>
              </li>
            </ul>
          )}
        </div>
      </Modal>
    </>
  );
}
