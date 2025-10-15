import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { ButtonVariant } from '@/components/ui/button-variants';
import { Heart, MessageCircle, Bookmark, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, updateDoc, arrayUnion, arrayRemove, query } from 'firebase/firestore';
import { useAuthStore } from '@/store/useAuthStore';

export default function Reels() {
  const [reels, setReels] = useState<any[]>([]);
  const [likedReels, setLikedReels] = useState<Set<string>>(new Set());
  const [savedReels, setSavedReels] = useState<Set<string>>(new Set());
  const [showComments, setShowComments] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const { user } = useAuthStore();

  useEffect(() => {
    const fetchReels = async () => {
      try {
        const postsQuery = query(collection(db, 'posts'));
        const querySnapshot = await getDocs(postsQuery);
        const videoReels = querySnapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter((post: any) => post.imageUrl?.match(/\.(mp4|webm|ogg)$/i) || post.imageUrl?.includes('/video/upload/'));
        setReels(videoReels);
      } catch (error) {
        console.error('Error fetching reels:', error);
        setReels([]);
      }
    };
    fetchReels();
    
    return () => {
      setReels([]);
    };
  }, []);

  const handleLike = async (reelId: string, currentLikes: number) => {
    if (!user) {
      toast.error('Please login to like reels');
      return;
    }
    try {
      const reelRef = doc(db, 'posts', reelId);
      const isLiked = likedReels.has(reelId);
      
      if (isLiked) {
        await updateDoc(reelRef, {
          likes: arrayRemove(user.uid)
        });
        setLikedReels(prev => {
          const newSet = new Set(prev);
          newSet.delete(reelId);
          return newSet;
        });
      } else {
        await updateDoc(reelRef, {
          likes: arrayUnion(user.uid)
        });
        setLikedReels(prev => new Set(prev).add(reelId));
      }
    } catch (error) {
      toast.error('Failed to like reel');
    }
  };

  const handleSave = (reelId: string) => {
    if (!user) {
      toast.error('Please login to save reels');
      return;
    }
    setSavedReels(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reelId)) {
        newSet.delete(reelId);
        toast.success('Removed from saved');
      } else {
        newSet.add(reelId);
        toast.success('Saved to collection');
      }
      return newSet;
    });
  };

  const handleComment = (reelId: string) => {
    if (!user) {
      toast.error('Please login to comment');
      return;
    }
    setShowComments(showComments === reelId ? null : reelId);
  };

  const handleShare = async (caption: string) => {
    const shareUrl = window.location.origin + '/reels';
    const shareData = {
      title: 'Crazzy Reel',
      text: caption || 'Check out this reel on Crazzy!',
      url: shareUrl,
    };
    
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        toast.success('Shared successfully!');
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard');
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard');
      }
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <Navbar />
      <main className="max-w-2xl mx-auto pt-20 px-4 space-y-6">
        <h1 className="text-2xl font-bold">Reels</h1>
        {reels.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No reels yet. Share your first video!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {reels.map((reel) => (
              <motion.div 
                key={reel.id} 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="bg-card rounded-2xl overflow-hidden border"
              >
                <div className="relative">
                  <video 
                    src={reel.imageUrl} 
                    controls 
                    className="w-full max-h-[600px] object-contain bg-black" 
                  />
                  <div className="p-4 space-y-3">
                    <p className="text-sm">
                      <span className="font-semibold">{reel.username}</span> {reel.caption}
                    </p>
                    
                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      <ButtonVariant
                        variant="ghost"
                        size="icon"
                        onClick={() => handleLike(reel.id, reel.likes || 0)}
                      >
                        <Heart 
                          className={`w-6 h-6 ${likedReels.has(reel.id) ? 'fill-sky-400 text-sky-400' : ''}`} 
                        />
                      </ButtonVariant>
                      <ButtonVariant 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleComment(reel.id)}
                      >
                        <MessageCircle className="w-6 h-6" />
                      </ButtonVariant>
                      <ButtonVariant 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleShare(reel.caption)}
                      >
                        <Share2 className="w-6 h-6" />
                      </ButtonVariant>
                      <ButtonVariant
                        variant="ghost"
                        size="icon"
                        className="ml-auto"
                        onClick={() => handleSave(reel.id)}
                      >
                        <Bookmark 
                          className={`w-6 h-6 ${savedReels.has(reel.id) ? 'fill-current' : ''}`} 
                        />
                      </ButtonVariant>
                    </div>

                    {/* Likes Count */}
                    <p className="font-semibold text-sm">
                      {typeof reel.likes === 'number' ? reel.likes : (reel.likes?.length || 0)} {(typeof reel.likes === 'number' ? reel.likes : (reel.likes?.length || 0)) === 1 ? 'like' : 'likes'}
                    </p>

                    {/* Comments Section */}
                    {reel.comments > 0 && (
                      <button 
                        className="text-sm text-muted-foreground hover:text-foreground"
                        onClick={() => handleComment(reel.id)}
                      >
                        View all {reel.comments} comments
                      </button>
                    )}

                    {showComments === reel.id && (
                      <div className="pt-2 border-t space-y-2">
                        <input
                          type="text"
                          placeholder="Add a comment..."
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-muted text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
