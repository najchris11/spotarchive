import { useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { SearchBar } from '../shared/SearchBar';
import { formatDuration, formatDate } from '../../utils/format';
import { usePersistedState, useScrollRestore } from '../../hooks/useViewState';

type SortKey = 'added_at' | 'name' | 'artist' | 'album' | 'duration_ms';
type SortDir = 'asc' | 'desc';

export function LibraryView() {
  const { trackList, albums } = useData();
  const [search, setSearch] = usePersistedState('library:search', '');
  const [sortKey, setSortKey] = usePersistedState<SortKey>('library:sortKey', 'added_at');
  const [sortDir, setSortDir] = usePersistedState<SortDir>('library:sortDir', 'desc');
  const parentRef = useScrollRestore('library:scroll');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let result = trackList;

    if (q) {
      result = result.filter(t => {
        const album = albums.get(t.albumId);
        return (
          t.name.toLowerCase().includes(q) ||
          t.artists.some(a => a.name.toLowerCase().includes(q)) ||
          album?.name.toLowerCase().includes(q)
        );
      });
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'added_at':
          cmp = a.added_at.localeCompare(b.added_at);
          break;
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        case 'artist':
          cmp = (a.artists[0]?.name || '').localeCompare(b.artists[0]?.name || '');
          break;
        case 'album': {
          const aa = albums.get(a.albumId)?.name || '';
          const ba = albums.get(b.albumId)?.name || '';
          cmp = aa.localeCompare(ba);
          break;
        }
        case 'duration_ms':
          cmp = a.duration_ms - b.duration_ms;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [trackList, albums, search, sortKey, sortDir]);

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44,
    overscan: 20,
  });

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'artist' || key === 'album' ? 'asc' : 'desc');
    }
  }

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (sortDir === 'asc' ? ' \u25B2' : ' \u25BC') : '';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-semibold">Library</h1>
          <p className="text-sm text-zinc-500">{filtered.length.toLocaleString()} songs</p>
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search songs..." />
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[3rem_1fr_1fr_1fr_5rem_6.5rem] gap-2 px-6 py-2 text-xs text-zinc-500 border-b border-zinc-800 shrink-0">
        <span>#</span>
        <button onClick={() => handleSort('name')} className="text-left hover:text-white transition-colors cursor-pointer">
          Title{sortIndicator('name')}
        </button>
        <button onClick={() => handleSort('artist')} className="text-left hover:text-white transition-colors cursor-pointer">
          Artist{sortIndicator('artist')}
        </button>
        <button onClick={() => handleSort('album')} className="text-left hover:text-white transition-colors cursor-pointer">
          Album{sortIndicator('album')}
        </button>
        <button onClick={() => handleSort('duration_ms')} className="text-right hover:text-white transition-colors cursor-pointer">
          Time{sortIndicator('duration_ms')}
        </button>
        <button onClick={() => handleSort('added_at')} className="text-right hover:text-white transition-colors cursor-pointer">
          Added{sortIndicator('added_at')}
        </button>
      </div>

      {/* Virtual list */}
      <div ref={parentRef} className="flex-1 overflow-auto">
        <div
          style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}
        >
          {virtualizer.getVirtualItems().map(virtualRow => {
            const track = filtered[virtualRow.index];
            const album = albums.get(track.albumId);
            return (
              <div
                key={virtualRow.key}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="grid grid-cols-[3rem_1fr_1fr_1fr_5rem_6.5rem] gap-2 px-6 items-center text-sm hover:bg-zinc-800/50 transition-colors group"
              >
                <span className="text-zinc-600 text-xs tabular-nums">
                  {virtualRow.index + 1}
                </span>
                <div className="truncate">
                  <span className="text-white">{track.name}</span>
                  {track.explicit && (
                    <span className="ml-1.5 text-[10px] bg-zinc-700 text-zinc-300 px-1 rounded">
                      E
                    </span>
                  )}
                </div>
                <span className="text-zinc-400 truncate">
                  {track.artists.map(a => a.name).join(', ')}
                </span>
                <Link
                  to={`/albums/${track.albumId}`}
                  className="text-zinc-400 truncate hover:text-white hover:underline transition-colors"
                >
                  {album?.name}
                </Link>
                <span className="text-zinc-500 text-right tabular-nums text-xs">
                  {formatDuration(track.duration_ms)}
                </span>
                <span className="text-zinc-600 text-right text-xs">
                  {formatDate(track.added_at)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
