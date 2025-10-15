import { Home, Search, PlusSquare, Clapperboard, User, Bell, MessageCircle, Moon, Sun, Settings } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useThemeStore } from '@/store/useThemeStore';
import { ButtonVariant } from '@/components/ui/button-variants';

export const Navbar = () => {
  const location = useLocation();
  const { theme, toggleTheme } = useThemeStore();

  const navItems = [
    { icon: Home, path: '/', label: 'Home' },
    { icon: Search, path: '/explore', label: 'Explore' },
    { icon: PlusSquare, path: '/create', label: 'Create' },
    { icon: Clapperboard, path: '/reels', label: 'Reels' },
    { icon: User, path: '/profile', label: 'Profile' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* Top Header */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group">
              <motion.div
                whileHover={{ rotate: 180 }}
                transition={{ duration: 0.3 }}
                className="relative"
              >
                <Sparkles className="w-8 h-8 text-primary drop-shadow-lg" />
              </motion.div>
              <span className="text-2xl font-bold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent">
                Crazzy
              </span>
            </Link>

            {/* Right Side Actions */}
            <div className="flex items-center gap-2">
              <Link to="/notifications">
                <ButtonVariant
                  variant="ghost"
                  size="icon"
                  className={isActive('/notifications') ? 'text-primary' : ''}
                >
                  <Bell className={`w-5 h-5 ${isActive('/notifications') ? 'fill-primary' : ''}`} />
                </ButtonVariant>
              </Link>

              <Link to="/messages">
                <ButtonVariant
                  variant="ghost"
                  size="icon"
                  className={isActive('/messages') ? 'text-primary' : ''}
                >
                  <MessageCircle className={`w-5 h-5 ${isActive('/messages') ? 'fill-primary' : ''}`} />
                </ButtonVariant>
              </Link>

              <ButtonVariant
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </ButtonVariant>

              <Link to="/settings">
                <ButtonVariant
                  variant="ghost"
                  size="icon"
                  className={isActive('/settings') ? 'text-primary' : ''}
                >
                  <Settings className={`w-5 h-5 ${isActive('/settings') ? 'fill-primary' : ''}`} />
                </ButtonVariant>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Bottom Navigation - All Devices */}
      <div className="fixed bottom-0 left-0 right-0 glass-card border-t pb-safe z-50 shadow-2xl">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-around h-20 px-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link key={item.path} to={item.path} className="flex-1 max-w-[100px]">
                  <motion.div 
                    className="flex flex-col items-center gap-2"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <div className={`p-2 rounded-xl transition-all duration-300 ${
                      active 
                        ? 'bg-primary/20 shadow-lg' 
                        : 'hover:bg-accent'
                    }`}>
                      <Icon className={`w-6 h-6 transition-all ${
                        active 
                          ? 'fill-primary text-primary scale-110' 
                          : 'text-muted-foreground'
                      }`} />
                    </div>
                    <span className={`text-xs font-medium transition-all ${
                      active 
                        ? 'text-primary font-bold' 
                        : 'text-muted-foreground'
                    }`}>
                      {item.label}
                    </span>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
