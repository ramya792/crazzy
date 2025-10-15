import { useState } from 'react';
import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { ButtonVariant } from '@/components/ui/button-variants';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { useNavigate } from 'react-router-dom';
import { db } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '@/store/useAuthStore';

export default function Create() {
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [allowRemix, setAllowRemix] = useState(true);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();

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

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setSelectedImage('');
  };

  const handlePost = async () => {
    if (!selectedFile) {
      toast.error('Please select a file');
      return;
    }

    if (!caption.trim()) {
      toast.error('Please add a caption');
      return;
    }

    setUploading(true);
    try {
      const imageUrl = await uploadToCloudinary(selectedFile);

      await addDoc(collection(db, 'posts'), {
        username: user?.displayName || user?.email?.split('@')[0] || 'Anonymous',
        avatarUrl: user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email || 'user'}`,
        imageUrl,
        caption,
        likes: 0,
        comments: 0,
        allowRemix,
        userId: user?.uid || null,
        createdAt: serverTimestamp(),
      });

      toast.success('Post uploaded successfully!');
      navigate('/');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload post');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <Navbar />
      
      <main className="max-w-2xl mx-auto pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">Create Post</h1>
            <ButtonVariant
              variant="gradient"
              onClick={handlePost}
              disabled={!selectedFile || uploading}
            >
              {uploading ? 'Uploading...' : 'Upload'}
            </ButtonVariant>
          </div>

          {/* Image Upload */}
          <div className="glass-card rounded-2xl p-6">
            {!selectedImage ? (
              <label className="flex flex-col items-center justify-center h-96 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <Upload className="w-16 h-16 text-muted-foreground mb-4" />
                <p className="text-lg font-semibold mb-2">Upload a photo or video</p>
                <p className="text-sm text-muted-foreground">
                  Drag and drop or click to browse
                </p>
              </label>
            ) : (
              <div className="relative bg-muted rounded-xl overflow-hidden">
                {selectedFile?.type.startsWith('video/') ? (
                  <video src={selectedImage} controls className="w-full max-h-[600px] object-contain" />
                ) : (
                  <img
                    src={selectedImage}
                    alt="Preview"
                    className="w-full max-h-[600px] object-contain"
                  />
                )}
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-4 right-4 p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
            )}
          </div>

          {/* Caption */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div>
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                placeholder="Write a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="mt-2 min-h-24"
              />
            </div>

            {/* Allow Remix */}
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="remix">Allow Remix</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  Let others create their own versions
                </p>
              </div>
              <Switch
                id="remix"
                checked={allowRemix}
                onCheckedChange={setAllowRemix}
              />
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
