import { motion } from 'framer-motion';
import { Avatar, AvatarImage } from '@/components/ui/avatar';
import { Plus, X } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ButtonVariant } from '@/components/ui/button-variants';
import { toast } from 'sonner';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, getDocs } from 'firebase/firestore';

interface Story {
  id: string;
  username: string;
  avatarUrl: string;
  imageUrl: string;
  createdAt: any;
}

export const Stories = () => {
  const { user } = useAuthStore();
  const [showUpload, setShowUpload] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [viewingStory, setViewingStory] = useState<Story | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchStories = async () => {
      if (!user) return;
      try {
        // Fetch all stories from all users
        const q = query(
          collection(db, 'stories'),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        const allStories = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) }))
          .sort((a, b) => {
            const aTime = a.createdAt?.seconds || 0;
            const bTime = b.createdAt?.seconds || 0;
            return bTime - aTime;
          });
        setStories(allStories);
      } catch (error) {
        console.error('Failed to load stories', error);
      }
    };
    fetchStories();
  }, [user]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) {
        toast.error('File must be less than 100MB');
        return;
      }
      setSelectedFile(file);
      setSelectedImage(URL.createObjectURL(file));
    }
  };

  const handleUploadStory = async () => {
    if (!selectedFile || !user) {
      toast.error('Please select an image');
      return;
    }

    setUploading(true);
    try {
      const imageUrl = await uploadToCloudinary(selectedFile);

      await addDoc(collection(db, 'stories'), {
        username: user?.displayName || user?.email?.split('@')[0] || 'Anonymous',
        avatarUrl: user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email || 'user'}`,
        imageUrl,
        userId: user.uid,
        createdAt: serverTimestamp(),
      });

      toast.success('Story added successfully!');
      setShowUpload(false);
      setSelectedImage('');
      setSelectedFile(null);
      
      // Refresh all stories
      const q = query(
        collection(db, 'stories'),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(q);
      const allStories = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as any) }))
        .sort((a, b) => {
          const aTime = a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.seconds || 0;
          return bTime - aTime;
        });
      setStories(allStories);
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload story');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="bg-card border rounded-2xl p-4 mb-6">
        <div className="flex gap-4 overflow-x-auto scrollbar-hide">
          {/* Add Story */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer"
            onClick={() => setShowUpload(true)}
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-500 p-[2px]">
                <div className="w-full h-full rounded-full bg-card flex items-center justify-center">
                  {user?.photoURL ? (
                    <Avatar className="w-14 h-14">
                      <AvatarImage src={user.photoURL} />
                    </Avatar>
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-lg font-semibold">
                        {user?.displayName?.[0]?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="absolute bottom-0 right-0 w-5 h-5 bg-primary rounded-full flex items-center justify-center border-2 border-card">
                <Plus className="w-3 h-3 text-primary-foreground" />
              </div>
            </div>
            <span className="text-xs text-center truncate w-full">Your Story</span>
          </motion.div>

          {/* Existing Stories */}
          {stories.map((story) => (
            <motion.div
              key={story.id}
              whileHover={{ scale: 1.05 }}
              className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer"
              onClick={() => setViewingStory(story)}
            >
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-500 p-[2px]">
                <div className="w-full h-full rounded-full bg-card overflow-hidden">
                  <img
                    src={story.imageUrl}
                    alt={story.username}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <span className="text-xs text-center truncate w-full">{story.username}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Upload Story Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add to Story</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!selectedImage ? (
              <label className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <Plus className="w-12 h-12 text-muted-foreground mb-2" />
                <p className="text-sm font-semibold">Select photo or video</p>
              </label>
            ) : (
              <div className="relative bg-muted rounded-xl overflow-hidden">
                {selectedFile?.type.startsWith('video/') ? (
                  <video src={selectedImage} controls className="w-full max-h-96 object-contain" />
                ) : (
                  <img
                    src={selectedImage}
                    alt="Preview"
                    className="w-full max-h-96 object-contain"
                  />
                )}
                <button
                  onClick={() => {
                    setSelectedImage('');
                    setSelectedFile(null);
                  }}
                  className="absolute top-2 right-2 p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
            
            <ButtonVariant
              variant="gradient"
              className="w-full"
              onClick={handleUploadStory}
              disabled={!selectedFile || uploading}
            >
              {uploading ? 'Uploading...' : 'Share to Story'}
            </ButtonVariant>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Story Dialog */}
      <Dialog open={!!viewingStory} onOpenChange={() => setViewingStory(null)}>
        <DialogContent className="sm:max-w-lg p-0 bg-black/95">
          {viewingStory && (
            <div className="relative">
              <div className="flex items-center gap-3 p-4 absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 to-transparent">
                <Avatar className="w-10 h-10 border-2 border-primary">
                  <AvatarImage src={viewingStory.avatarUrl} />
                </Avatar>
                <span className="text-white font-semibold">{viewingStory.username}</span>
              </div>
              <img
                src={viewingStory.imageUrl}
                alt={viewingStory.username}
                className="w-full max-h-[80vh] object-contain"
              />
              <button
                onClick={() => setViewingStory(null)}
                className="absolute top-4 right-4 p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
