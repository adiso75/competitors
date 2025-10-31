import React from 'react';
import { Newspaper, Layers, Menu, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCompetitors } from '../../context/CompetitorContext';

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, active, onClick }) => {
  return (
    <li className="mb-2">
      <button
        onClick={onClick}
        className={`flex items-center w-full px-4 py-3 rounded-lg transition-all duration-200 ${
          active
            ? 'bg-emerald-600 text-white font-medium'
            : 'text-gray-600 hover:bg-gray-100'
        }`}
      >
        <span className="mr-3">{icon}</span>
        <span>{label}</span>
      </button>
    </li>
  );
};

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedCompetitor, selectCompetitor } = useCompetitors();
  const [isMobileNavOpen, setIsMobileNavOpen] = React.useState(false);

  const isActive = (path: string) => location.pathname === path;

  const navigateTo = (path: string) => {
    navigate(path);
    setIsMobileNavOpen(false);
    // Reset selected competitor when navigating to the main dashboard
    if (path === '/') {
      selectCompetitor(null);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile Navigation Toggle */}
      <button
        className="fixed z-20 top-4 right-4 p-2 rounded-full bg-white shadow-md lg:hidden"
        onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
      >
        {isMobileNavOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-10 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-screen ${
          isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 border-b">
            <h1 className="text-xl font-semibold text-gray-800">CompTracker</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 overflow-y-auto">
            <ul>
              <NavItem
                icon={<Newspaper size={20} />}
                label="News"
                active={isActive('/')}
                onClick={() => navigateTo('/')}
              />
              <NavItem
                icon={<Layers size={20} />}
                label="Competitors"
                active={isActive('/competitors') || location.pathname.includes('/competitor/')}
                onClick={() => navigateTo('/competitors')}
              />
            </ul>
          </nav>

          {/* User Info */}
          <div className="p-4 border-t">
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white font-medium">
                PM
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-800">Product Manager</p>
                <p className="text-xs text-gray-500">product@example.com</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden overflow-y-auto">
        {/* Page Header */}
        <header className="bg-white shadow-sm">
          <div className="px-6 py-4">
            <h1 className="text-2xl font-semibold text-gray-800">
              {selectedCompetitor ? selectedCompetitor.name : location.pathname === '/' ? 'News' : 'Competitors'}
            </h1>
            {selectedCompetitor && (
              <p className="text-sm text-gray-500 mt-1">
                {selectedCompetitor.industry} • {selectedCompetitor.website}
              </p>
            )}
          </div>
        </header>

        {/* Page Content */}
        <div className="px-6 py-8">{children}</div>
      </main>
    </div>
  );
};

export default AppLayout;