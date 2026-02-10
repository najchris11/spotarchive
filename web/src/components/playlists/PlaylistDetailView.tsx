import { useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useData } from '../../context/DataContext';
import { formatDuration } from '../../utils/format';
import { useScrollRestore } from '../../hooks/useViewState';

export function PlaylistDetailView() {
  const { playlistId } = useParams<{ playlistId: string }>();
  const navigate = useNavigate();
  const { playlists, tracks, albums } = useData();
  const parentRef = useScrollRestore(`playlist:${playlistId}:scroll`);

  const playlist = playlistId ? playlists.get(playlistId) : undefined;

  const playlistTracks = useMemo(() => {
    if (!playlist) return [];
    return playlist.trackIds
      .map(id => tracks.get(id))
      .filter(Boolean) as NonNullable<ReturnType<typeof tracks.get>>[];
  }, [playlist, tracks]);

  const virtualizer = useVirtualizer({
    count: playlistTracks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44,
    overscan: 20,
  });

  if (!playlist) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-zinc-500">Playlist not found.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 flex gap-6 border-b border-zinc-800 shrink-0">
        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-62 text-zinc-500 hover:text-white transition-colors text-sm cursor-pointer"
        >
          {'\u2190'} Back
        </button>
        <div className="w-32 h-32 bg-zinc-800 rounded-lg overflow-hidden shrink-0 mt-6">
          {playlist.image ? (
            <img src={playlist.image} alt={playlist.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600 text-3xl">{'\u2630'}</div>
          )}
        </div>
        <div className="flex flex-col justify-end mt-6">
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Playlist</p>
          <h1 className="text-2xl font-bold mb-1">{playlist.name}</h1>
          <p className="text-sm text-zinc-400">{playlist.owner}</p>
          <p className="text-xs text-zinc-500 mt-1">{playlist.trackCount} tracks</p>
        </div>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[3rem_1fr_1fr_1fr_5rem] gap-2 px-6 py-2 text-xs text-zinc-500 border-b border-zinc-800 shrink-0">
        <span>#</span>
        <span>Title</span>
        <span>Artist</span>
        <span>Album</span>
        <span className="text-right">Time</span>
      </div>

      {/* Track list */}
      <div ref={parentRef} className="flex-1 overflow-auto">
        <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
          {virtualizer.getVirtualItems().map(virtualRow => {
            const track = playlistTracks[virtualRow.index];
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
                className="grid grid-cols-[3rem_1fr_1fr_1fr_5rem] gap-2 px-6 items-center text-sm hover:bg-zinc-800/50 transition-colors"
              >
                <span className="text-zinc-600 text-xs tabular-nums">{virtualRow.index + 1}</span>
                <div className="truncate">
                  <span className="text-white">{track.name}</span>
                  {track.explicit && (
                    <span className="ml-1.5 text-[10px] bg-zinc-700 text-zinc-300 px-1 rounded">E</span>
                  )}
                </div>
                <span className="text-zinc-400 truncate">{track.artists.map(a => a.name).join(', ')}</span>
                <Link to={`/albums/${track.albumId}`} className="text-zinc-400 truncate hover:text-white hover:underline transition-colors">
                  {album?.name}
                </Link>
                <span className="text-zinc-500 text-right tabular-nums text-xs">{formatDuration(track.duration_ms)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
