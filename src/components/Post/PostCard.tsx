import { Heart, MessageCircle, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { ButtonVariant } from '@/components/ui/button-variants';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useAuthStore } from '@/store/useAuthStore';

interface PostCardProps {
  post: {
    id: string;
    username: string;
    avatarUrl: string;
    imageUrl: string;
    caption: string;
    likes: number;
    comments: number;
    allowRemix?: boolean;
  };
}

export const PostCard = ({ post }: PostCardProps) => {
  const [liked, setLiked] = useState(false);
  const [localLikes, setLocalLikes] = useState(post.likes);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isVideo = Boolean(post.imageUrl?.match(/\.(mp4|webm|ogg)$/i) || post.imageUrl?.includes('/video/upload/'));

  const handleLike = async () => {
    if (!user) {
      toast.error('Please login to like posts');
      return;
    }
    try {
      const postRef = doc(db, 'posts', post.id);
      if (liked) {
        await updateDoc(postRef, {
          likes: arrayRemove(user.uid)
        });
        setLocalLikes(localLikes - 1);
        setLiked(false);
      } else {
        await updateDoc(postRef, {
          likes: arrayUnion(user.uid)
        });
        setLocalLikes(localLikes + 1);
        setLiked(true);
      }
    } catch (error) {
      toast.error('Failed to like post');
    }
  };

  const handleComment = () => {
    if (!user) {
      toast.error('Please login to comment');
      return;
    }
    setShowComments(!showComments);
  };

  const handleShare = async () => {
    const url = window.location.origin;
    const shareData = { title: 'Crazzy Post', text: post.caption, url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        toast.success('Shared successfully!');
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard');
      }
    } catch (error) {
      try {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard');
      } catch (err) {
        toast.error('Failed to share');
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl overflow-hidden shadow-sm border mb-6"
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-4">
        {post.avatarUrl && (
          <Avatar>
            <AvatarImage src={post.avatarUrl} alt={post.username} />
          </Avatar>
        )}
        <div className="flex-1">
          <p className="font-semibold">{post.username}</p>
        </div>
      </div>

      {/* Media */}
      <div className="relative aspect-square bg-muted">
        {isVideo ? (
          <video src={post.imageUrl} controls className="w-full h-full object-cover bg-black" />
        ) : (
          <img
            src={post.imageUrl}
            alt={post.caption}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Actions */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ButtonVariant
            variant="ghost"
            size="icon"
            onClick={handleLike}
          >
            <Heart className={`w-6 h-6 ${liked ? 'fill-sky-400 text-sky-400' : ''}`} />
          </ButtonVariant>
          <ButtonVariant variant="ghost" size="icon" onClick={handleComment}>
            <MessageCircle className="w-6 h-6" />
          </ButtonVariant>
          <ButtonVariant variant="ghost" size="icon" className="ml-auto" onClick={handleShare}>
            <Share2 className="w-6 h-6" />
          </ButtonVariant>
        </div>

        {/* Likes */}
        <p className="font-semibold text-sm">
          {localLikes} {localLikes === 1 ? 'like' : 'likes'}
        </p>

        {/* Caption */}
        <div className="space-y-1">
          <p className="text-sm">
            <span className="font-semibold">{post.username}</span>{' '}
            {post.caption}
          </p>
        </div>

        {/* Comments */}
        {post.comments > 0 && (
          <button 
            className="text-sm text-muted-foreground hover:text-foreground"
            onClick={handleComment}
          >
            View all {post.comments} comments
          </button>
        )}

        {showComments && (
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
    </motion.div>
  );
};
