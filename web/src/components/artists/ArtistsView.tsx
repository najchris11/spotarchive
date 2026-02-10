import { useMemo, useState, useCallback } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { SearchBar } from '../shared/SearchBar';
import { usePersistedState, useScrollRestoreCallback } from '../../hooks/useViewState';

type SortKey = 'name' | 'tracks' | 'albums';

const CARD_WIDTH = 180;
const CARD_HEIGHT = 240;
const GAP = 16;

export function ArtistsView() {
  const { artistList } = useData();
  const [search, setSearch] = usePersistedState('artists:search', '');
  const [sortKey, setSortKey] = usePersistedState<SortKey>('artists:sortKey', 'tracks');
  const [containerWidth, setContainerWidth] = useState(1000);

  const handleMount = useCallback((node: HTMLDivElement) => {
    const observer = new ResizeObserver(entries => {
      setContainerWidth(entries[0].contentRect.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { ref: scrollRef, nodeRef } = useScrollRestoreCallback('artists:scroll', handleMount);

  const columns = Math.max(1, Math.floor((containerWidth + GAP) / (CARD_WIDTH + GAP)));

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let result = artistList;

    if (q) {
      result = result.filter(a => a.name.toLowerCase().includes(q));
    }

    result = [...result].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'tracks':
          return b.trackCount - a.trackCount;
        case 'albums':
          return b.albumIds.length - a.albumIds.length;
        default:
          return 0;
      }
    });

    return result;
  }, [artistList, search, sortKey]);

  const rowCount = Math.ceil(filtered.length / columns);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => nodeRef.current,
    estimateSize: () => CARD_HEIGHT + GAP,
    overscan: 5,
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-semibold">Artists</h1>
          <p className="text-sm text-zinc-500">{filtered.length.toLocaleString()} artists</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sortKey}
            onChange={e => setSortKey(e.target.value as SortKey)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none cursor-pointer"
          >
            <option value="tracks">Sort: Track Count</option>
            <option value="name">Sort: Name</option>
            <option value="albums">Sort: Album Count</option>
          </select>
          <SearchBar value={search} onChange={setSearch} placeholder="Search artists..." />
        </div>
      </div>

      {/* Grid */}
      <div ref={scrollRef} className="flex-1 overflow-auto px-6 pt-4">
        <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
          {virtualizer.getVirtualItems().map(virtualRow => {
            const startIdx = virtualRow.index * columns;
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
                className="flex gap-4"
              >
                {Array.from({ length: columns }, (_, colIdx) => {
                  const artist = filtered[startIdx + colIdx];
                  if (!artist) return <div key={colIdx} style={{ width: CARD_WIDTH }} />;
                  return (
                    <Link
                      key={artist.id}
                      to={`/artists/${artist.id}`}
                      style={{ width: CARD_WIDTH }}
                      className="group shrink-0"
                    >
                      <div className="aspect-square bg-zinc-800 rounded-full overflow-hidden mb-2">
                        {artist.image ? (
                          <img
                            src={artist.image}
                            alt={artist.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-600 text-3xl">
                            {'\u266A'}
                          </div>
                        )}
                      </div>
                      <p className="text-sm font-medium truncate text-center group-hover:text-white transition-colors">
                        {artist.name}
                      </p>
                      <p className="text-xs text-zinc-500 text-center">
                        {artist.trackCount} {artist.trackCount === 1 ? 'track' : 'tracks'}
                      </p>
                      <p className="text-xs text-zinc-600 text-center">
                        {artist.albumIds.length} {artist.albumIds.length === 1 ? 'album' : 'albums'}
                      </p>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
