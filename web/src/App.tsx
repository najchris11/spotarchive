import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import { AppShell } from './components/layout/AppShell';
import { LibraryView } from './components/library/LibraryView';
import { AlbumsView } from './components/albums/AlbumsView';
import { AlbumDetailView } from './components/albums/AlbumDetailView';
import { PlaylistsView } from './components/playlists/PlaylistsView';
import { PlaylistDetailView } from './components/playlists/PlaylistDetailView';

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/library" replace />} />
            <Route path="/library" element={<LibraryView />} />
            <Route path="/albums" element={<AlbumsView />} />
            <Route path="/albums/:albumId" element={<AlbumDetailView />} />
            <Route path="/playlists" element={<PlaylistsView />} />
            <Route path="/playlists/:playlistId" element={<PlaylistDetailView />} />
          </Routes>
        </AppShell>
      </DataProvider>
    </BrowserRouter>
  );
}
