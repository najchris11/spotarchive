import { useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { formatDuration } from '../../utils/format';
import { useScrollRestore } from '../../hooks/useViewState';

export function AlbumDetailView() {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const { albums, tracks, trackPlaylistMap, playlists } = useData();
  const scrollRef = useScrollRestore(`album:${albumId}:scroll`);

  const album = albumId ? albums.get(albumId) : undefined;

  const albumTracks = useMemo(() => {
    if (!album) return [];
    return album.savedTrackIds
      .map(id => tracks.get(id))
      .filter(Boolean)
      .sort((a, b) => {
        if (a!.disc_number !== b!.disc_number) return a!.disc_number - b!.disc_number;
        return a!.track_number - b!.track_number;
      }) as NonNullable<ReturnType<typeof tracks.get>>[];
  }, [album, tracks]);

  if (!album) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-zinc-500">Album not found.</p>
      </div>
    );
  }

  const totalDuration = albumTracks.reduce((sum, t) => sum + t.duration_ms, 0);

  return (
    <div ref={scrollRef} className="flex flex-col h-full overflow-auto">
      {/* Album header */}
      <div className="px-6 pt-6 pb-4 flex gap-6 shrink-0">
        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-62 text-zinc-500 hover:text-white transition-colors text-sm cursor-pointer"
        >
          {'\u2190'} Back
        </button>
        <div className="w-48 h-48 bg-zinc-800 rounded-lg overflow-hidden shrink-0 mt-6">
          {album.image ? (
            <img src={album.image} alt={album.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600 text-5xl">
              {'\u266B'}
            </div>
          )}
        </div>
        <div className="flex flex-col justify-end mt-6">
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Album</p>
          <h1 className="text-3xl font-bold mb-2">{album.name}</h1>
          <p className="text-sm text-zinc-400">
            {album.artists.map(a => a.name).join(', ')}
          </p>
          <p className="text-xs text-zinc-500 mt-2">
            {album.release_date} &middot; {album.savedTrackIds.length} of {album.total_tracks} songs saved &middot; {formatDuration(totalDuration)}
          </p>
          {album.variants && album.variants.length > 0 && (
            <p className="text-xs text-zinc-600 mt-1.5">
              Combined from: {album.variants.join(', ')}
            </p>
          )}
        </div>
      </div>

      {/* Track list */}
      <div className="px-6 pb-6 flex-1">
        {/* Column header */}
        <div className="grid grid-cols-[2.5rem_1fr_5rem] gap-2 px-3 py-2 text-xs text-zinc-500 border-b border-zinc-800">
          <span>#</span>
          <span>Title</span>
          <span className="text-right">Time</span>
        </div>

        {albumTracks.map(track => {
          const playlistIds = trackPlaylistMap.get(track.id) || [];
          const trackPlaylists = playlistIds
            .map(pid => playlists.get(pid))
            .filter(Boolean);

          return (
            <div
              key={track.id}
              className="grid grid-cols-[2.5rem_1fr_5rem] gap-2 px-3 py-2.5 items-start hover:bg-zinc-800/50 rounded-md transition-colors group"
            >
              <span className="text-zinc-600 text-sm tabular-nums pt-0.5">
                {track.track_number}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm text-white">{track.name}</span>
                  {track.explicit && (
                    <span className="text-[10px] bg-zinc-700 text-zinc-300 px-1 rounded">E</span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {track.artists.map(a => a.name).join(', ')}
                </p>
                {/* Playlist badges */}
                {trackPlaylists.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {trackPlaylists.map(pl => (
                      <Link
                        key={pl!.id}
                        to={`/playlists/${pl!.id}`}
                        className="text-[10px] bg-green-900/40 text-green-400 px-1.5 py-0.5 rounded-full hover:bg-green-900/60 transition-colors"
                      >
                        {pl!.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-zinc-500 text-right text-xs tabular-nums pt-0.5">
                {formatDuration(track.duration_ms)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
