import { NavLink } from 'react-router-dom';
import type { Profile } from '../../types';
import { useData } from '../../context/DataContext';

const navItems = [
  { to: '/library', label: 'Library', icon: '\u266B' },
  { to: '/albums', label: 'Albums', icon: '\u25E7' },
  { to: '/artists', label: 'Artists', icon: '\u266A' },
  { to: '/playlists', label: 'Playlists', icon: '\u2630' },
];

export function Sidebar({ profile }: { profile: Profile }) {
  const { trackList, albumList, artistList, playlistList } = useData();
  const counts: Record<string, number> = {
    '/library': trackList.length,
    '/albums': albumList.length,
    '/artists': artistList.length,
    '/playlists': playlistList.length,
  };

  const profileImage = profile.images?.[0]?.url;

  return (
    <aside className="w-56 bg-zinc-950 border-r border-zinc-800 flex flex-col shrink-0">
      <div className="p-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          {profileImage ? (
            <img
              src={profileImage}
              alt={profile.display_name}
              className="w-9 h-9 rounded-full"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-zinc-700" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{profile.display_name}</p>
            <p className="text-xs text-zinc-500">SpotArchive</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-2">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`
            }
          >
            <span className="text-base">{item.icon}</span>
            <span className="flex-1">{item.label}</span>
            <span className="text-xs text-zinc-600">{counts[item.to]?.toLocaleString()}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
