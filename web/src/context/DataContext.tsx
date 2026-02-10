import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppData, LeanTrack, LeanAlbum, LeanPlaylist, LeanArtist, Profile } from '../types';

const DataContext = createContext<AppData | null>(null);

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchJson<LeanTrack[]>('/data/tracks.json'),
      fetchJson<LeanAlbum[]>('/data/albums.json'),
      fetchJson<LeanPlaylist[]>('/data/playlists.json'),
      fetchJson<LeanArtist[]>('/data/artists.json'),
      fetchJson<Record<string, string[]>>('/data/track-playlist-map.json'),
      fetchJson<Profile>('/data/profile.json'),
    ])
      .then(([trackList, albumList, playlistList, artistList, rawMap, profile]) => {
        const tracks = new Map(trackList.map(t => [t.id, t]));
        const albums = new Map(albumList.map(a => [a.id, a]));
        const playlists = new Map(playlistList.map(p => [p.id, p]));
        const artists = new Map(artistList.map(a => [a.id, a]));
        const trackPlaylistMap = new Map(Object.entries(rawMap));

        setData({
          tracks,
          trackList,
          albums,
          albumList,
          playlists,
          playlistList,
          artists,
          artistList,
          trackPlaylistMap,
          profile,
        });
      })
      .catch(err => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-2">Failed to load data</p>
          <p className="text-zinc-500 text-sm">{error}</p>
          <p className="text-zinc-600 text-sm mt-4">
            Run <code className="text-zinc-400">npm run prepare-data</code> first.
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-zinc-700 border-t-green-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-500">Loading your library...</p>
        </div>
      </div>
    );
  }

  return <DataContext.Provider value={data}>{children}</DataContext.Provider>;
}

export function useData(): AppData {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
