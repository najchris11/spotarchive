import { useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useScrollRestore } from '../../hooks/useViewState';

export function ArtistDetailView() {
  const { artistId } = useParams<{ artistId: string }>();
  const navigate = useNavigate();
  const { artists, albums } = useData();
  const scrollRef = useScrollRestore(`artist:${artistId}:scroll`);

  const artist = artistId ? artists.get(artistId) : undefined;

  const artistAlbums = useMemo(() => {
    if (!artist) return [];
    return artist.albumIds
      .map(id => albums.get(id))
      .filter(Boolean)
      .sort((a, b) => b!.release_date.localeCompare(a!.release_date)) as NonNullable<ReturnType<typeof albums.get>>[];
  }, [artist, albums]);

  if (!artist) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-zinc-500">Artist not found.</p>
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="flex flex-col h-full overflow-auto">
      {/* Artist header */}
      <div className="px-6 pt-6 pb-4 flex gap-6 shrink-0">
        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-62 text-zinc-500 hover:text-white transition-colors text-sm cursor-pointer"
        >
          {'\u2190'} Back
        </button>
        <div className="w-48 h-48 bg-zinc-800 rounded-full overflow-hidden shrink-0 mt-6">
          {artist.image ? (
            <img src={artist.image} alt={artist.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600 text-5xl">
              {'\u266A'}
            </div>
          )}
        </div>
        <div className="flex flex-col justify-end mt-6">
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Artist</p>
          <h1 className="text-3xl font-bold mb-2">{artist.name}</h1>
          <p className="text-sm text-zinc-400">
            {artist.trackCount} saved {artist.trackCount === 1 ? 'track' : 'tracks'} across {artistAlbums.length} {artistAlbums.length === 1 ? 'album' : 'albums'}
          </p>
        </div>
      </div>

      {/* Albums grid */}
      <div className="px-6 pb-6 flex-1">
        <h2 className="text-lg font-semibold mb-4">Albums</h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
          {artistAlbums.map(album => (
            <Link
              key={album.id}
              to={`/albums/${album.id}`}
              className="group"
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
                {album.release_date.slice(0, 4)}
              </p>
              <p className="text-xs text-zinc-600 mt-0.5">
                {album.savedTrackIds.length}/{album.total_tracks} saved
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
