import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, UserPlus, Repeat } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const mockNotifications: any[] = [];

const getIcon = (type: string) => {
  switch (type) {
    case 'like':
      return <Heart className="w-5 h-5 text-primary fill-primary" />;
    case 'follow':
      return <UserPlus className="w-5 h-5 text-primary" />;
    case 'comment':
      return <MessageCircle className="w-5 h-5 text-primary" />;
    case 'remix':
      return <Repeat className="w-5 h-5 text-primary" />;
    default:
      return null;
  }
};

export default function Notifications() {
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <Navbar />
      
      <main className="max-w-2xl mx-auto pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <h1 className="text-3xl font-bold mb-6">Notifications</h1>

          <div className="glass-card rounded-2xl overflow-hidden">
            {mockNotifications.map((notification, index) => (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors border-b last:border-b-0"
              >
                <Avatar>
                  <AvatarImage src={notification.avatarUrl} alt={notification.username} />
                  <AvatarFallback>{notification.username[0].toUpperCase()}</AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <p className="text-sm">
                    <span className="font-semibold">{notification.username}</span>{' '}
                    {notification.message}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{notification.time}</p>
                </div>

                {getIcon(notification.type)}
              </motion.div>
            ))}
          </div>

          {mockNotifications.length === 0 && (
            <div className="text-center py-16">
              <p className="text-muted-foreground">No notifications yet</p>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
