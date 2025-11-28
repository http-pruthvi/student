'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ChatInterface from '@/components/ai-study-assistant/ChatInterface';
import ChatList from '@/components/ai-study-assistant/ChatList';
import { useAuth } from '@/contexts/AuthContext';

export default function AIStudyAssistantPage() {
  const [chats, setChats] = useState<any[]>([]);
  const [currentChat, setCurrentChat] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const documentId = searchParams.get('documentId');
  const documentTitle = searchParams.get('documentTitle');
  const [activeDocumentContext, setActiveDocumentContext] = useState<{ id: string, title: string } | null>(null);

  // Set document context from URL params
  useEffect(() => {
    if (documentId && documentTitle) {
      setActiveDocumentContext({ id: documentId, title: decodeURIComponent(documentTitle) });
    }
  }, [documentId, documentTitle]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isAuthenticated, router]);

  // Fetch user chats
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchUserChats();
    }
  }, [isAuthenticated, user]);

  const fetchUserChats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/chat', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch chats');
      }

      const data = await response.json();
      setChats(data.data);

      // Set the first chat as current if none selected
      if (data.data.length > 0 && !currentChat) {
        setCurrentChat(data.data[0]);
      }
    } catch (err) {
      setError('Failed to load chats');
      console.error('Error fetching chats:', err);
    } finally {
      setLoading(false);
    }
  };

  const createNewChat = async () => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ title: 'New Chat' })
      });

      if (!response.ok) {
        throw new Error('Failed to create chat');
      }

      const data = await response.json();
      const newChat = data.data;

      setChats([newChat, ...chats]);
      setCurrentChat(newChat);
    } catch (err) {
      setError('Failed to create new chat');
      console.error('Error creating chat:', err);
    }
  };

  const selectChat = (chat: any) => {
    setCurrentChat(chat);
  };

  const deleteChat = async (chatId: string) => {
    try {
      const response = await fetch(`/api/chat/${chatId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete chat');
      }

      // Remove from chats list
      const updatedChats = chats.filter(chat => chat.id !== chatId);
      setChats(updatedChats);

      // If deleted chat was current, select another one
      if (currentChat && currentChat.id === chatId) {
        setCurrentChat(updatedChats.length > 0 ? updatedChats[0] : null);
      }
    } catch (err) {
      setError('Failed to delete chat');
      console.error('Error deleting chat:', err);
    }
  };

  const handleSuggestedQuestion = (question: string) => {
    // This will be handled by the ChatInterface component
    // We can pass it as a prop or trigger it via a custom event
    console.log('Suggested question:', question);
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your study assistant...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            AI Study Assistant
          </h1>
          <p className="mt-3 text-xl text-gray-500">
            Get personalized help with your studies, explanations, and more
          </p>
        </div>

        {/* Document Context Indicator */}
        {activeDocumentContext && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-blue-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div>
                  <h3 className="text-sm font-medium text-blue-900">Chatting with document</h3>
                  <p className="text-sm text-blue-700">{activeDocumentContext.title}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveDocumentContext(null);
                  router.push('/ai-study-assistant');
                }}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
              >
                <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Clear Context
              </button>
            </div>

            {/* Suggested Questions */}
            <div className="mt-4">
              <p className="text-xs font-medium text-blue-900 mb-2">Suggested questions:</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleSuggestedQuestion('Summarize this document')}
                  className="text-xs bg-white hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 transition-colors"
                >
                  Summarize this document
                </button>
                <button
                  onClick={() => handleSuggestedQuestion('What are the key points?')}
                  className="text-xs bg-white hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 transition-colors"
                >
                  What are the key points?
                </button>
                <button
                  onClick={() => handleSuggestedQuestion('Explain the main concepts')}
                  className="text-xs bg-white hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 transition-colors"
                >
                  Explain the main concepts
                </button>
                <button
                  onClick={() => handleSuggestedQuestion('Create study notes')}
                  className="text-xs bg-white hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 transition-colors"
                >
                  Create study notes
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">{error}</h3>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="flex flex-col md:flex-row">
            {/* Chat List Sidebar */}
            <div className="md:w-1/4 border-r border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <button
                  onClick={createNewChat}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition duration-150 ease-in-out flex items-center justify-center"
                >
                  <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  New Chat
                </button>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
                <ChatList
                  chats={chats}
                  currentChat={currentChat}
                  onSelectChat={selectChat}
                  onDeleteChat={deleteChat}
                />
              </div>
            </div>

            {/* Chat Interface */}
            <div className="md:w-3/4">
              {currentChat ? (
                <ChatInterface
                  chat={currentChat}
                  onChatUpdate={fetchUserChats}
                  documentId={activeDocumentContext?.id || null}
                  documentTitle={activeDocumentContext?.title || null}
                />
              ) : (
                <div className="h-full flex items-center justify-center p-8">
                  <div className="text-center">
                    <svg className="mx-auto h-12 w-12 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No chat selected</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Select a chat from the sidebar or create a new one to get started.
                    </p>
                    <div className="mt-6">
                      <button
                        onClick={createNewChat}
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                        </svg>
                        Start New Chat
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}