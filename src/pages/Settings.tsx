import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { LogOut, User, Moon, Sun, Bell, Lock, Palette } from 'lucide-react';
import { ButtonVariant } from '@/components/ui/button-variants';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';

export default function Settings() {
  const { user } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
      navigate('/auth');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  if (!user) {
    navigate('/auth');
    return null;
  }

  const settingSections = [
    {
      title: 'Account',
      icon: User,
      items: [
        { label: 'Email', value: user.email || 'Not set', action: null },
        { label: 'Username', value: user.displayName || 'Not set', action: null },
      ]
    },
    {
      title: 'Appearance',
      icon: Palette,
      items: [
        { 
          label: 'Theme', 
          value: theme === 'dark' ? 'Dark Mode' : 'Light Mode',
          action: toggleTheme,
          icon: theme === 'dark' ? Moon : Sun
        },
      ]
    },
    {
      title: 'Notifications',
      icon: Bell,
      items: [
        { label: 'Push Notifications', value: 'Enabled', action: null },
        { label: 'Email Notifications', value: 'Enabled', action: null },
      ]
    },
  ];

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <Navbar />
      
      <main className="max-w-2xl mx-auto pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Header */}
          <div className="glass-card rounded-2xl p-6">
            <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Account Settings
            </h1>
            <p className="text-muted-foreground">
              Manage your account preferences and settings
            </p>
          </div>

          {/* Settings Sections */}
          {settingSections.map((section, idx) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="glass-card rounded-2xl p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-primary/10">
                  <section.icon className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-semibold">{section.title}</h2>
              </div>
              
              <div className="space-y-4">
                {section.items.map((item, itemIdx) => (
                  <div key={itemIdx}>
                    <div className="flex items-center justify-between py-3">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.label}</p>
                        <p className="text-sm text-muted-foreground mt-1">{item.value}</p>
                      </div>
                      {item.action && item.icon && (
                        <ButtonVariant
                          variant="ghost"
                          size="icon"
                          onClick={item.action}
                          className="ml-4"
                        >
                          <item.icon className="w-5 h-5" />
                        </ButtonVariant>
                      )}
                    </div>
                    {itemIdx < section.items.length - 1 && <Separator />}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

          {/* Logout Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card rounded-2xl p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-red-500/10">
                <Lock className="w-5 h-5 text-red-500" />
              </div>
              <h2 className="text-xl font-semibold">Security</h2>
            </div>
            
            <ButtonVariant
              variant="outline"
              className="w-full border-red-500/50 text-red-500 hover:bg-red-500/10 hover:border-red-500"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout from Account
            </ButtonVariant>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
