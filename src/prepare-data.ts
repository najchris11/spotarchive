import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const OUT_DIR = path.join(process.cwd(), 'web', 'public', 'data');

interface LeanTrack {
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

interface LeanAlbum {
  id: string;
  name: string;
  artists: { id: string; name: string }[];
  image: string;
  release_date: string;
  total_tracks: number;
  savedTrackIds: string[];
  variants?: string[];
}

// Suffixes that indicate an album variant rather than a distinct album
const VARIANT_SUFFIX = /\s*(?:[\(\[]\s*(?:deluxe|expanded|remastered|bonus\s*track|special|complete|anniversary|super\s*deluxe|platinum|collector(?:'s)?|limited|explicit|clean|standard|international|target|walmart|japan|uk|us)(?:\s+(?:edition|version|audio))?[^\)\]]*[\)\]]|[-\s]+deluxe\s+edition\s*$|[-\s]+deluxe\s+version\s*$)/gi;

function normalizeAlbumName(name: string): string {
  return name.replace(VARIANT_SUFFIX, '').trim();
}

interface LeanPlaylist {
  id: string;
  name: string;
  image: string | null;
  owner: string;
  trackCount: number;
  trackIds: string[];
}

interface LeanArtist {
  id: string;
  name: string;
  image: string | null;
  trackCount: number;
  albumIds: string[];
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  // 1. Process saved tracks -> lean tracks + album index
  console.log('Processing saved tracks...');
  const rawTracks = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'saved_tracks.json'), 'utf-8'));

  const tracks: LeanTrack[] = [];
  const albumMap = new Map<string, LeanAlbum>();

  for (const item of rawTracks) {
    const t = item.track;
    if (!t || !t.id) continue;

    tracks.push({
      id: t.id,
      name: t.name,
      artists: t.artists.map((a: any) => ({ id: a.id, name: a.name })),
      albumId: t.album.id,
      duration_ms: t.duration_ms,
      explicit: t.explicit,
      popularity: t.popularity,
      track_number: t.track_number,
      disc_number: t.disc_number,
      added_at: item.added_at,
    });

    if (!albumMap.has(t.album.id)) {
      const images = t.album.images || [];
      const image = images.find((i: any) => i.height === 300)?.url
        || images[0]?.url
        || '';

      albumMap.set(t.album.id, {
        id: t.album.id,
        name: t.album.name,
        artists: t.album.artists.map((a: any) => ({ id: a.id, name: a.name })),
        image,
        release_date: t.album.release_date,
        total_tracks: t.album.total_tracks,
        savedTrackIds: [],
      });
    }
    albumMap.get(t.album.id)!.savedTrackIds.push(t.id);
  }

  console.log(`  ${tracks.length} tracks, ${albumMap.size} albums`);

  // 1b. Merge album variants (deluxe, remastered, etc.)
  console.log('Merging album variants...');
  const groupKey = (a: LeanAlbum) =>
    normalizeAlbumName(a.name).toLowerCase() + '|||' + (a.artists[0]?.id || '');

  const albumGroups = new Map<string, LeanAlbum[]>();
  for (const album of albumMap.values()) {
    const key = groupKey(album);
    if (!albumGroups.has(key)) albumGroups.set(key, []);
    albumGroups.get(key)!.push(album);
  }

  // albumIdRemap: old album ID -> canonical album ID (for updating track references)
  const albumIdRemap = new Map<string, string>();
  const mergedAlbumMap = new Map<string, LeanAlbum>();

  let mergeCount = 0;
  for (const group of albumGroups.values()) {
    if (group.length === 1) {
      // No merge needed - keep as-is
      mergedAlbumMap.set(group[0].id, group[0]);
      continue;
    }

    mergeCount++;

    // Pick the variant with the most total_tracks as canonical (usually the deluxe)
    group.sort((a, b) => b.total_tracks - a.total_tracks);
    const canonical = group[0];

    // Collect all variant names (deduplicated)
    const variantNames = [...new Set(group.map(a => a.name))];

    // Merge savedTrackIds from all variants (deduplicated)
    const allSavedIds = [...new Set(group.flatMap(a => a.savedTrackIds))];

    // Use normalized name as display name
    const baseName = normalizeAlbumName(canonical.name) || canonical.name;

    const merged: LeanAlbum = {
      ...canonical,
      name: baseName,
      savedTrackIds: allSavedIds,
      variants: variantNames.length > 1 ? variantNames : undefined,
    };

    mergedAlbumMap.set(canonical.id, merged);

    // Remap all variant album IDs to the canonical ID
    for (const variant of group) {
      if (variant.id !== canonical.id) {
        albumIdRemap.set(variant.id, canonical.id);
      }
    }
  }

  // Update track albumId references to point to canonical albums
  for (const track of tracks) {
    const remapped = albumIdRemap.get(track.albumId);
    if (remapped) track.albumId = remapped;
  }

  console.log(`  ${mergeCount} album groups merged (${albumMap.size} -> ${mergedAlbumMap.size} albums)`);

  // 1c. Aggregate artists from tracks
  console.log('Aggregating artists...');
  const artistMap = new Map<string, {
    name: string;
    trackCount: number;
    albumIdSet: Set<string>;
    firstAlbumId: string | null;
  }>();

  for (const track of tracks) {
    for (const artist of track.artists) {
      if (!artistMap.has(artist.id)) {
        artistMap.set(artist.id, {
          name: artist.name,
          trackCount: 0,
          albumIdSet: new Set(),
          firstAlbumId: null,
        });
      }
      const entry = artistMap.get(artist.id)!;
      entry.trackCount++;
      entry.albumIdSet.add(track.albumId);
      if (!entry.firstAlbumId) {
        entry.firstAlbumId = track.albumId;
      }
    }
  }

  // Convert to LeanArtist array with album images
  const artists: LeanArtist[] = [];
  for (const [id, entry] of artistMap) {
    // Use first album's image as artist image
    let image: string | null = null;
    if (entry.firstAlbumId) {
      const album = mergedAlbumMap.get(entry.firstAlbumId);
      if (album?.image) {
        image = album.image;
      }
    }

    artists.push({
      id,
      name: entry.name,
      image,
      trackCount: entry.trackCount,
      albumIds: [...entry.albumIdSet],
    });
  }

  // Sort artists by track count (descending) for default display
  artists.sort((a, b) => b.trackCount - a.trackCount);

  console.log(`  ${artists.length} artists aggregated`);

  // 2. Process playlists + build cross-reference
  console.log('Processing playlists...');
  const rawPlaylistsMeta = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'playlists_meta.json'), 'utf-8')
  );

  const playlistDir = path.join(DATA_DIR, 'playlists');
  let playlistFiles: string[] = [];
  try {
    playlistFiles = await fs.readdir(playlistDir);
  } catch {
    console.log('  No playlists directory found, skipping.');
  }

  const playlists: LeanPlaylist[] = [];
  const trackPlaylistMap: Record<string, string[]> = {};

  for (const meta of rawPlaylistsMeta) {
    const matchingFile = playlistFiles.find(f => f.endsWith(`_${meta.id}.json`));
    if (!matchingFile) continue;

    let items: any[];
    try {
      items = JSON.parse(await fs.readFile(path.join(playlistDir, matchingFile), 'utf-8'));
    } catch {
      continue;
    }

    const trackIds: string[] = [];
    for (const item of items) {
      if (item.track?.id) {
        trackIds.push(item.track.id);
        if (!trackPlaylistMap[item.track.id]) {
          trackPlaylistMap[item.track.id] = [];
        }
        trackPlaylistMap[item.track.id].push(meta.id);
      }
    }

    const images = meta.images || [];
    playlists.push({
      id: meta.id,
      name: meta.name,
      image: images[0]?.url || null,
      owner: meta.owner?.display_name || 'Unknown',
      trackCount: trackIds.length,
      trackIds,
    });
  }

  console.log(`  ${playlists.length} playlists processed`);
  console.log(`  ${Object.keys(trackPlaylistMap).length} tracks appear in at least one playlist`);

  // 3. Copy profile
  let profile = {};
  try {
    profile = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'profile.json'), 'utf-8'));
  } catch {
    console.log('  No profile.json found.');
  }

  // 4. Write outputs
  console.log('Writing preprocessed data...');
  const tracksJson = JSON.stringify(tracks);
  const albumsJson = JSON.stringify([...mergedAlbumMap.values()]);
  const playlistsJson = JSON.stringify(playlists);
  const mapJson = JSON.stringify(trackPlaylistMap);
  const profileJson = JSON.stringify(profile);
  const artistsJson = JSON.stringify(artists);

  await Promise.all([
    fs.writeFile(path.join(OUT_DIR, 'tracks.json'), tracksJson),
    fs.writeFile(path.join(OUT_DIR, 'albums.json'), albumsJson),
    fs.writeFile(path.join(OUT_DIR, 'playlists.json'), playlistsJson),
    fs.writeFile(path.join(OUT_DIR, 'track-playlist-map.json'), mapJson),
    fs.writeFile(path.join(OUT_DIR, 'profile.json'), profileJson),
    fs.writeFile(path.join(OUT_DIR, 'artists.json'), artistsJson),
  ]);

  const sizes = [
    ['tracks.json', tracksJson.length],
    ['albums.json', albumsJson.length],
    ['playlists.json', playlistsJson.length],
    ['track-playlist-map.json', mapJson.length],
    ['profile.json', profileJson.length],
    ['artists.json', artistsJson.length],
  ] as const;

  console.log('\nOutput sizes:');
  let total = 0;
  for (const [name, size] of sizes) {
    console.log(`  ${name}: ${(size / 1024 / 1024).toFixed(2)} MB`);
    total += size;
  }
  console.log(`  TOTAL: ${(total / 1024 / 1024).toFixed(2)} MB`);
  console.log('\nDone!');
}

main().catch(console.error);
