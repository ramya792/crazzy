import { Navbar } from '@/components/Layout/Navbar';
import { motion } from 'framer-motion';
import { Send, Search, MessageCircle, UserPlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useState, useEffect } from 'react';
import { ButtonVariant } from '@/components/ui/button-variants';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuthStore } from '@/store/useAuthStore';
import { db } from '@/lib/firebase';
import { collection, query, getDocs, addDoc, serverTimestamp, where, orderBy } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


export default function Messages() {
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any>({});

  // Fetch all users
  useEffect(() => {
    const fetchUsers = async () => {
      if (!user) return;
      
      try {
        // Fetch from users collection
        const usersQ = query(collection(db, 'users'));
        const usersSnap = await getDocs(usersQ);
        
        const allUsersData = usersSnap.docs
          .map((doc) => ({
            id: doc.id,
            username: doc.data().username || 'User',
            avatarUrl: doc.data().avatarURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${doc.id}`,
          }))
          .filter((u) => u.id !== user.uid);

        setAllUsers(allUsersData);

        // Get users from posts for backward compatibility
        const postsQ = query(collection(db, 'posts'));
        const postsSnap = await getDocs(postsQ);
        
        const users = new Map();
        postsSnap.docs.forEach((doc) => {
          const data = doc.data();
          if (data.userId && data.userId !== user.uid) {
            users.set(data.userId, {
              id: data.userId,
              username: data.username || 'User',
              avatarUrl: data.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.userId}`,
              lastMessage: 'Start a conversation',
              time: 'Now',
              unread: false
            });
          }
        });
        
        setConversations(Array.from(users.values()));
      } catch (error) {
        console.error('Failed to load users', error);
      }
    };
    
    fetchUsers();
  }, [user]);

  // Fetch messages for selected chat
  useEffect(() => {
    const fetchMessages = async () => {
      if (!selectedChat || !user) return;
      
      try {
        const q = query(
          collection(db, 'messages'),
          where('chatId', 'in', [`${user.uid}_${selectedChat}`, `${selectedChat}_${user.uid}`]),
          orderBy('createdAt', 'asc')
        );
        const snap = await getDocs(q);
        
        const messages = snap.docs.map((doc) => ({
          id: doc.id,
          text: doc.data().text,
          sent: doc.data().senderId === user.uid,
          time: new Date(doc.data().createdAt?.toDate()).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
        }));
        
        setChatMessages((prev: any) => ({
          ...prev,
          [selectedChat]: messages,
        }));
      } catch (error) {
        console.error('Failed to load messages', error);
      }
    };
    
    fetchMessages();
  }, [selectedChat, user]);

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedChat || !user) {
      toast.error('Please enter a message');
      return;
    }

    try {
      const chatId = [user.uid, selectedChat].sort().join('_');
      
      await addDoc(collection(db, 'messages'), {
        chatId,
        senderId: user.uid,
        receiverId: selectedChat,
        text: message,
        createdAt: serverTimestamp(),
      });

      const newMessage = {
        id: Date.now().toString(),
        text: message,
        sent: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev: any) => ({
        ...prev,
        [selectedChat]: [...(prev[selectedChat] || []), newMessage],
      }));

      toast.success('Message sent!');
      setMessage('');
    } catch (error) {
      console.error('Failed to send message', error);
      toast.error('Failed to send message');
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAllUsers = allUsers.filter(u =>
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentMessages = selectedChat ? chatMessages[selectedChat] || [] : [];
  const selectedConversation = conversations.find(c => c.id === selectedChat);

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />
      
      <main className="max-w-6xl mx-auto pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl overflow-hidden"
        >
          <div className="grid md:grid-cols-[320px_1fr] h-[600px]">
            {/* Conversations List */}
            <div className="border-r border-border">
              <div className="p-4 border-b border-border">
                <h2 className="text-xl font-bold mb-3">Messages</h2>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search..."
                    className="pl-9 h-9 rounded-lg"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Tabs defaultValue="chats" className="w-full">
                  <TabsList className="w-full grid grid-cols-2 h-8">
                    <TabsTrigger value="chats" className="text-xs">Chats</TabsTrigger>
                    <TabsTrigger value="accounts" className="text-xs">Accounts</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <Tabs defaultValue="chats" className="w-full">
                <TabsContent value="chats" className="m-0">
                  <ScrollArea className="h-[calc(600px-160px)]">
                    {filteredConversations.map((conv) => (
                      <motion.div
                        key={conv.id}
                        whileHover={{ backgroundColor: 'hsl(var(--accent))' }}
                        onClick={() => setSelectedChat(conv.id)}
                        className={`p-4 cursor-pointer border-b border-border transition-colors ${
                          selectedChat === conv.id ? 'bg-accent' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={conv.avatarUrl} />
                            <AvatarFallback>{conv.username[0].toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="font-semibold text-sm truncate">{conv.username}</p>
                              <span className="text-xs text-muted-foreground">{conv.time}</span>
                            </div>
                            <p className={`text-sm truncate ${conv.unread ? 'font-semibold' : 'text-muted-foreground'}`}>
                              {conv.lastMessage}
                            </p>
                          </div>
                          {conv.unread && (
                            <div className="w-2 h-2 bg-primary rounded-full"></div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </ScrollArea>
                </TabsContent>
                <TabsContent value="accounts" className="m-0">
                  <ScrollArea className="h-[calc(600px-160px)]">
                    {filteredAllUsers.map((account) => (
                      <motion.div
                        key={account.id}
                        whileHover={{ backgroundColor: 'hsl(var(--accent))' }}
                        onClick={() => setSelectedChat(account.id)}
                        className="p-4 cursor-pointer border-b border-border transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={account.avatarUrl} />
                            <AvatarFallback>{account.username[0].toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm truncate">{account.username}</p>
                            <p className="text-xs text-muted-foreground">Start a conversation</p>
                          </div>
                          <UserPlus className="w-4 h-4 text-primary" />
                        </div>
                      </motion.div>
                    ))}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>

            {/* Chat Area */}
            <div className="flex flex-col">
              {selectedChat && selectedConversation ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={selectedConversation.avatarUrl} />
                        <AvatarFallback>{selectedConversation.username[0].toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{selectedConversation.username}</p>
                        <p className="text-xs text-muted-foreground">Active now</p>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {currentMessages.map((msg: any) => (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${msg.sent ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[70%] ${msg.sent ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                            <div
                              className={`px-4 py-2 rounded-2xl ${
                                msg.sent
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted'
                              }`}
                            >
                              <p className="text-sm">{msg.text}</p>
                            </div>
                            <span className="text-xs text-muted-foreground px-2">{msg.time}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </ScrollArea>

                  {/* Message Input */}
                  <div className="p-4 border-t border-border">
                    <div className="flex items-center gap-2">
                      <Input
                        type="text"
                        placeholder="Type a message..."
                        className="flex-1 h-10 rounded-full"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      />
                      <ButtonVariant
                        variant="gradient"
                        size="icon"
                        onClick={handleSendMessage}
                        className="h-10 w-10 rounded-full"
                      >
                        <Send className="w-4 h-4" />
                      </ButtonVariant>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Select a conversation to start messaging</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
