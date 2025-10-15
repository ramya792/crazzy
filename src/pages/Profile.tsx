import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { Grid, Repeat, Edit2, Save, Camera, UserPlus, UserMinus, Trash2, LogOut } from 'lucide-react';
import { ButtonVariant } from '@/components/ui/button-variants';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/store/useAuthStore';
import { useEffect, useState, useRef } from 'react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, getDocs, updateDoc, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({ username: '', bio: '' });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile(data);
        setEditedProfile({ username: data.username || '', bio: data.bio || '' });
      }
    };

    const fetchUserPosts = async () => {
      if (!user) return;
      
      const q = query(collection(db, 'posts'), where('userId', '==', user.uid));
      const snap = await getDocs(q);
      const userPosts = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setPosts(userPosts);
    };

    const fetchFollowCounts = async () => {
      if (!user) return;
      
      const followersQ = query(collection(db, 'follows'), where('followingId', '==', user.uid));
      const followersSnap = await getDocs(followersQ);
      setFollowersCount(followersSnap.size);
      
      const followingQ = query(collection(db, 'follows'), where('followerId', '==', user.uid));
      const followingSnap = await getDocs(followingQ);
      setFollowingCount(followingSnap.size);
    };

    fetchProfile();
    fetchUserPosts();
    fetchFollowCounts();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    
    try {
      const docRef = doc(db, 'users', user.uid);
      await updateDoc(docRef, {
        username: editedProfile.username,
        bio: editedProfile.bio,
      });
      
      setProfile({ ...profile, ...editedProfile });
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      toast.error('File must be less than 100MB');
      return;
    }

    setUploadingPhoto(true);
    try {
      const photoURL = await uploadToCloudinary(file);
      const docRef = doc(db, 'users', user!.uid);
      await updateDoc(docRef, { avatarURL: photoURL });
      
      setProfile({ ...profile, avatarURL: photoURL });
      toast.success('Profile photo updated!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
      await deleteDoc(doc(db, 'posts', postId));
      setPosts(posts.filter(p => p.id !== postId));
      toast.success('Post deleted successfully');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete post');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
      navigate('/auth');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  if (!user || !profile) {
    return (
      <div className="min-h-screen pb-20 md:pb-0">
        <Navbar />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <Navbar />
      
      <main className="max-w-4xl mx-auto pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Profile Header */}
          <div className="glass-card rounded-2xl p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-start gap-6">
               <motion.div
                whileHover={{ scale: 1.05 }}
                className="relative cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <Avatar className="w-28 h-28 border-4 border-primary/20">
                  <AvatarImage src={profile.avatarURL} alt={profile.username} />
                  <AvatarFallback className="text-3xl bg-gradient-to-br from-primary to-secondary text-white">
                    {profile.username?.[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center border-4 border-background">
                  {uploadingPhoto ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      <Camera className="w-4 h-4" />
                    </motion.div>
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </motion.div>

              <div className="flex-1 w-full">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
                  {isEditing ? (
                    <Input
                      value={editedProfile.username}
                      onChange={(e) => setEditedProfile({ ...editedProfile, username: e.target.value })}
                      className="text-2xl font-bold h-auto py-2 border-2"
                      placeholder="Username"
                    />
                  ) : (
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                      {profile.username}
                    </h1>
                  )}
                  
                  <div className="flex gap-2">
                    {isEditing ? (
                      <>
                        <ButtonVariant 
                          variant="gradient" 
                          size="sm"
                          onClick={handleSaveProfile}
                          className="gap-2"
                        >
                          <Save className="w-4 h-4" />
                          Save
                        </ButtonVariant>
                        <ButtonVariant 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setIsEditing(false);
                            setEditedProfile({ username: profile.username, bio: profile.bio });
                          }}
                        >
                          Cancel
                        </ButtonVariant>
                      </>
                    ) : (
                      <>
                        <ButtonVariant 
                          variant="outline" 
                          size="sm"
                          onClick={() => setIsEditing(true)}
                          className="gap-2"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit Profile
                        </ButtonVariant>
                        <ButtonVariant 
                          variant="outline" 
                          size="sm"
                          onClick={handleLogout}
                          className="gap-2 border-red-500/50 text-red-500 hover:bg-red-500/10"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </ButtonVariant>
                      </>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex gap-8 mb-6">
                  <motion.div 
                    className="text-center"
                    whileHover={{ scale: 1.1 }}
                  >
                    <p className="font-bold text-2xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                      {posts.length}
                    </p>
                    <p className="text-sm text-muted-foreground">posts</p>
                  </motion.div>
                  <motion.div 
                    className="text-center"
                    whileHover={{ scale: 1.1 }}
                  >
                    <p className="font-bold text-2xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                      {followersCount}
                    </p>
                    <p className="text-sm text-muted-foreground">followers</p>
                  </motion.div>
                  <motion.div 
                    className="text-center"
                    whileHover={{ scale: 1.1 }}
                  >
                    <p className="font-bold text-2xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                      {followingCount}
                    </p>
                    <p className="text-sm text-muted-foreground">following</p>
                  </motion.div>
                </div>

                {/* Bio */}
                {isEditing ? (
                  <Textarea
                    value={editedProfile.bio}
                    onChange={(e) => setEditedProfile({ ...editedProfile, bio: e.target.value })}
                    className="text-sm border-2"
                    placeholder="Write something about yourself..."
                    rows={3}
                  />
                ) : (
                  profile.bio && (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {profile.bio}
                    </p>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Posts Grid */}
          <Tabs defaultValue="posts" className="w-full">
            <TabsList className="w-full grid grid-cols-2 glass-card">
              <TabsTrigger value="posts" className="gap-2">
                <Grid className="w-4 h-4" />
                Posts
              </TabsTrigger>
              <TabsTrigger value="remixes" className="gap-2">
                <Repeat className="w-4 h-4" />
                Remixes
              </TabsTrigger>
            </TabsList>

            <TabsContent value="posts" className="mt-6">
              {posts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Grid className="w-16 h-16 text-muted-foreground mb-4" />
                  <p className="text-lg font-semibold mb-2">No posts yet</p>
                  <p className="text-sm text-muted-foreground">
                    Share your first post to get started
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1">
                  {posts.map((post, index) => {
                    const isVideo = Boolean(post.imageUrl?.match(/\.(mp4|webm|ogg)$/i) || post.imageUrl?.includes('/video/upload/'));
                    return (
                      <motion.div
                        key={post.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className="relative aspect-square bg-muted rounded-lg overflow-hidden group"
                      >
                        {post.imageUrl && (
                          isVideo ? (
                            <video
                              src={post.imageUrl}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={post.imageUrl}
                              alt={`Post ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          )
                        )}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <ButtonVariant
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeletePost(post.id)}
                            className="bg-red-500/80 hover:bg-red-600 text-white"
                          >
                            <Trash2 className="w-5 h-5" />
                          </ButtonVariant>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="remixes" className="mt-6">
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Repeat className="w-16 h-16 text-muted-foreground mb-4" />
                <p className="text-lg font-semibold mb-2">No remixes yet</p>
                <p className="text-sm text-muted-foreground">
                  Your creative remixes will appear here
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </main>
    </div>
  );
}
