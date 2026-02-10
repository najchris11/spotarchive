export interface LeanTrack {
  id: string;
  name: string;
  artists: { id: string; name: string }[];
  albumId: string;
  duration_ms: number;
  explicit: boolean;
  popularity: number;
  track_number: number;
  disc_number: number;
  added_at: string;
}

export interface LeanAlbum {
  id: string;
  name: string;
  artists: { id: string; name: string }[];
  image: string;
  release_date: string;
  total_tracks: number;
  savedTrackIds: string[];
  variants?: string[];
}

export interface LeanPlaylist {
  id: string;
  name: string;
  image: string | null;
  owner: string;
  trackCount: number;
  trackIds: string[];
}

export interface LeanArtist {
  id: string;
  name: string;
  image: string | null;
  trackCount: number;
  albumIds: string[];
}

export interface Profile {
  id: string;
  display_name: string;
  images: { url: string; height: number; width: number }[];
}

export interface AppData {
  tracks: Map<string, LeanTrack>;
  trackList: LeanTrack[];
  albums: Map<string, LeanAlbum>;
  albumList: LeanAlbum[];
  playlists: Map<string, LeanPlaylist>;
  playlistList: LeanPlaylist[];
  artists: Map<string, LeanArtist>;
  artistList: LeanArtist[];
  trackPlaylistMap: Map<string, string[]>;
  profile: Profile;
}
