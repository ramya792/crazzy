import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { Search, TrendingUp, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavigate } from 'react-router-dom';

export default function Explore() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch posts
        const postsQ = query(
          collection(db, 'posts'),
          orderBy('createdAt', 'desc'),
          limit(20)
        );
        const postsSnap = await getDocs(postsQ);
        const fetchedPosts = postsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setPosts(fetchedPosts);

        // Fetch users
        const usersQ = query(collection(db, 'users'), limit(50));
        const usersSnap = await getDocs(usersQ);
        const fetchedUsers = usersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setUsers(fetchedUsers);
      } catch (e) {
        console.error('Failed to load data', e);
      }
    };
    fetchData();
  }, []);

  const filteredPosts = posts.filter((post) =>
    post.caption?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter((user) =>
    user.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <Navbar />
      
      <main className="max-w-6xl mx-auto pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Search */}
          <div className="glass-card rounded-2xl p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search users, tags, or posts..."
                className="pl-10 h-12"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Tabs for Posts and Accounts */}
          <Tabs defaultValue="posts" className="w-full">
            <TabsList className="w-full grid grid-cols-2 glass-card">
              <TabsTrigger value="posts" className="gap-2">
                <TrendingUp className="w-4 h-4" />
                Posts
              </TabsTrigger>
              <TabsTrigger value="accounts" className="gap-2">
                <User className="w-4 h-4" />
                Accounts
              </TabsTrigger>
            </TabsList>

            <TabsContent value="posts" className="mt-6">
              {filteredPosts.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  {searchQuery ? 'No posts found' : 'No posts yet'}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1">
                  {filteredPosts.map((post, index) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="aspect-square bg-muted rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                    >
                      {post.imageUrl && (
                        post.imageUrl.match(/\.(mp4|webm|ogg)$/i) || post.imageUrl.includes('/video/upload/') ? (
                          <video
                            src={post.imageUrl}
                            className="w-full h-full object-cover"
                            muted
                            loop
                            playsInline
                          />
                        ) : (
                          <img
                            src={post.imageUrl}
                            alt={post.caption || `Post ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="accounts" className="mt-6">
              {filteredUsers.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  {searchQuery ? 'No accounts found' : 'No accounts yet'}
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((account, index) => (
                    <motion.div
                      key={account.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="glass-card p-4 rounded-xl cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => navigate('/profile')}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12 border-2 border-primary/20">
                          <AvatarImage src={account.avatarURL} />
                          <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-white">
                            {account.username?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{account.username || 'User'}</p>
                          {account.bio && (
                            <p className="text-sm text-muted-foreground truncate">{account.bio}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </motion.div>
      </main>
    </div>
  );
}
