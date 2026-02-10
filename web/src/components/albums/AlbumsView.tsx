import { useMemo, useState, useCallback } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { SearchBar } from '../shared/SearchBar';
import { usePersistedState, useScrollRestoreCallback } from '../../hooks/useViewState';

type SortKey = 'artist' | 'name' | 'saved' | 'release_date';

const CARD_WIDTH = 180;
const CARD_HEIGHT = 240;
const GAP = 16;

export function AlbumsView() {
  const { albumList } = useData();
  const [search, setSearch] = usePersistedState('albums:search', '');
  const [sortKey, setSortKey] = usePersistedState<SortKey>('albums:sortKey', 'artist');
  const [containerWidth, setContainerWidth] = useState(1000);

  // Callback for ResizeObserver setup - runs when ref attaches to node
  const handleMount = useCallback((node: HTMLDivElement) => {
    const observer = new ResizeObserver(entries => {
      setContainerWidth(entries[0].contentRect.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { ref: scrollRef, nodeRef } = useScrollRestoreCallback('albums:scroll', handleMount);

  const columns = Math.max(1, Math.floor((containerWidth + GAP) / (CARD_WIDTH + GAP)));

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let result = albumList;

    if (q) {
      result = result.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.artists.some(ar => ar.name.toLowerCase().includes(q))
      );
    }

    result = [...result].sort((a, b) => {
      switch (sortKey) {
        case 'artist':
          return (a.artists[0]?.name || '').localeCompare(b.artists[0]?.name || '');
        case 'name':
          return a.name.localeCompare(b.name);
        case 'saved':
          return b.savedTrackIds.length - a.savedTrackIds.length;
        case 'release_date':
          return b.release_date.localeCompare(a.release_date);
        default:
          return 0;
      }
    });

    return result;
  }, [albumList, search, sortKey]);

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
          <h1 className="text-xl font-semibold">Albums</h1>
          <p className="text-sm text-zinc-500">{filtered.length.toLocaleString()} albums</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sortKey}
            onChange={e => setSortKey(e.target.value as SortKey)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none cursor-pointer"
          >
            <option value="artist">Sort: Artist</option>
            <option value="name">Sort: Album Name</option>
            <option value="saved">Sort: Saved Tracks</option>
            <option value="release_date">Sort: Release Date</option>
          </select>
          <SearchBar value={search} onChange={setSearch} placeholder="Search albums..." />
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
                  const album = filtered[startIdx + colIdx];
                  if (!album) return <div key={colIdx} style={{ width: CARD_WIDTH }} />;
                  return (
                    <Link
                      key={album.id}
                      to={`/albums/${album.id}`}
                      style={{ width: CARD_WIDTH }}
                      className="group shrink-0"
                    >
                      <div className="aspect-square bg-zinc-800 rounded-md overflow-hidden mb-2">
                        {album.image ? (
                          <img
                            src={album.image}
                            alt={album.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-600 text-3xl">
                            {'\u266B'}
                          </div>
                        )}
                      </div>
                      <p className="text-sm font-medium truncate group-hover:text-white transition-colors">
                        {album.name}
                      </p>
                      <p className="text-xs text-zinc-500 truncate">
                        {album.artists.map(a => a.name).join(', ')}
                      </p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {album.savedTrackIds.length}/{album.total_tracks} saved
                        {album.variants && (
                          <span className="ml-1 text-amber-600">{'\u2726'} {album.variants.length} editions</span>
                        )}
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
