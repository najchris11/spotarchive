import { useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { SearchBar } from '../shared/SearchBar';
import { usePersistedState, useScrollRestore } from '../../hooks/useViewState';

export function PlaylistsView() {
  const { playlistList } = useData();
  const [search, setSearch] = usePersistedState('playlists:search', '');
  const parentRef = useScrollRestore('playlists:scroll');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return playlistList;
    return playlistList.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.owner.toLowerCase().includes(q)
    );
  }, [playlistList, search]);

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 64,
    overscan: 20,
  });

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-semibold">Playlists</h1>
          <p className="text-sm text-zinc-500">{filtered.length.toLocaleString()} playlists</p>
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search playlists..." />
      </div>

      <div ref={parentRef} className="flex-1 overflow-auto">
        <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
          {virtualizer.getVirtualItems().map(virtualRow => {
            const playlist = filtered[virtualRow.index];
            return (
              <Link
                key={virtualRow.key}
                to={`/playlists/${playlist.id}`}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="flex items-center gap-4 px-6 hover:bg-zinc-800/50 transition-colors"
              >
                <div className="w-10 h-10 bg-zinc-800 rounded overflow-hidden shrink-0">
                  {playlist.image ? (
                    <img src={playlist.image} alt={playlist.name} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600 text-sm">{'\u2630'}</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{playlist.name}</p>
                  <p className="text-xs text-zinc-500">{playlist.owner} &middot; {playlist.trackCount} tracks</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
