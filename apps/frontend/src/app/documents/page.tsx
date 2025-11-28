'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { db, storage } from '@/config/firebase';
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  Timestamp
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import { PageSkeletons } from '@/components/ui/PageSkeletons';

interface UserDocument {
  id: string;
  user_id: string;
  title: string;
  description: string;
  file_name: string;
  file_path: string;
  download_url: string;
  file_size: number;
  file_type: string;
  category: 'certificate' | 'marksheet' | 'id_proof' | 'resume' | 'other';
  tags: string[];
  uploaded_at: string;
}

const categoryLabels = {
  certificate: 'Certificate',
  marksheet: 'Marksheet',
  id_proof: 'ID Proof',
  resume: 'Resume',
  other: 'Other',
};

const categoryColors = {
  certificate: 'bg-blue-100 text-blue-800',
  marksheet: 'bg-green-100 text-green-800',
  id_proof: 'bg-yellow-100 text-yellow-800',
  resume: 'bg-purple-100 text-purple-800',
  other: 'bg-gray-100 text-gray-800',
};

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<UserDocument[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<UserDocument[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    category: '',
    search: '',
  });
  const [previewDoc, setPreviewDoc] = useState<UserDocument | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login?redirect=/documents');
    }
  }, [isAuthenticated, router]);

  // Fetch documents
  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
  }, [user]);

  // Apply filters
  useEffect(() => {
    let result = [...documents];

    if (filters.category) {
      result = result.filter(doc => doc.category === filters.category);
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(doc =>
        doc.title.toLowerCase().includes(searchLower) ||
        doc.description.toLowerCase().includes(searchLower) ||
        doc.file_name.toLowerCase().includes(searchLower)
      );
    }

    setFilteredDocuments(result);
  }, [filters, documents]);

  const fetchDocuments = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const q = query(
        collection(db, 'documents'),
        where('user_id', '==', user.uid),
        orderBy('uploaded_at', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const docs: UserDocument[] = [];
      const catCounts: Record<string, number> = {};

      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const docData = {
          id: docSnap.id,
          ...data,
          uploaded_at: data.uploaded_at?.toDate?.()?.toISOString() || new Date().toISOString()
        } as UserDocument;

        docs.push(docData);

        const cat = docData.category || 'other';
        catCounts[cat] = (catCounts[cat] || 0) + 1;
      });

      setDocuments(docs);
      setFilteredDocuments(docs);

      const cats = Object.entries(catCounts).map(([category, count]) => ({
        category,
        count
      }));
      setCategories(cats);

    } catch (err) {
      setError('Failed to load documents');
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterName: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      search: '',
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;

    try {
      setUploading(true);
      setError(null);

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const storageRef = ref(storage, `documents/${user.uid}/${Date.now()}_${file.name}`);

        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);

        await addDoc(collection(db, 'documents'), {
          user_id: user.uid,
          title: file.name.replace(/\.[^/.]+$/, ""),
          description: '',
          file_name: file.name,
          file_path: snapshot.ref.fullPath,
          download_url: downloadURL,
          file_size: file.size,
          file_type: file.type,
          category: 'other',
          tags: [],
          uploaded_at: Timestamp.now()
        });
      }

      await fetchDocuments();

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError('Failed to upload one or more documents');
      console.error('Error uploading documents:', err);
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = (document: UserDocument) => {
    setPreviewDoc(document);
  };

  const closePreview = () => {
    setPreviewDoc(null);
  };

  const handleDeleteDocument = async (document: UserDocument) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      const storageRef = ref(storage, document.file_path);
      await deleteObject(storageRef);
      await deleteDoc(doc(db, 'documents', document.id));
      await fetchDocuments();
    } catch (err) {
      setError('Failed to delete document');
      console.error('Error deleting document:', err);
    }
  };

  const handleDownloadDocument = (document: UserDocument) => {
    window.open(document.download_url, '_blank');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return <PageSkeletons.Dashboard />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Documents Vault</h1>
          <p className="mt-2 text-gray-600">
            Securely store and manage your important documents
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Upload Document</h3>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="w-full"
              >
                {uploading ? 'Uploading...' : 'Choose Files'}
              </Button>

              <div className="mt-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Categories</h4>
                {categories.map((cat) => (
                  <button
                    key={cat.category}
                    onClick={() => handleFilterChange('category', filters.category === cat.category ? '' : cat.category)}
                    className={`w-full text-left px-3 py-2 rounded-lg mb-2 ${filters.category === cat.category
                      ? 'bg-blue-100 text-blue-800'
                      : 'hover:bg-gray-100'
                      }`}
                  >
                    {categoryLabels[cat.category as keyof typeof categoryLabels] || cat.category} ({cat.count})
                  </button>
                ))}
                {filters.category && (
                  <Button variant="outline" size="sm" onClick={clearFilters} className="w-full mt-2">
                    Clear Filters
                  </Button>
                )}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-3">
            <div className="mb-4">
              <Input
                type="text"
                placeholder="Search documents..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>

            {filteredDocuments.length === 0 ? (
              <Card className="p-12 text-center">
                <p className="text-gray-500">
                  {documents.length === 0
                    ? 'No documents yet. Upload your first document to get started.'
                    : 'No documents match your filters.'}
                </p>
                {documents.length > 0 && (
                  <Button variant="outline" onClick={clearFilters} className="mt-4">
                    Clear Filters
                  </Button>
                )}
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDocuments.map((document) => (
                  <Card key={document.id} className="p-4 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 truncate">{document.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">{document.file_name}</p>
                      </div>
                      <Badge variant="primary" className={categoryColors[document.category]}>
                        {categoryLabels[document.category]}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                      <span>{formatFileSize(document.file_size)}</span>
                      <span>{formatDate(document.uploaded_at)}</span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreview(document)}
                        className="flex-1"
                      >
                        Preview
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleDownloadDocument(document)}
                        className="flex-1"
                      >
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteDocument(document)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {previewDoc && (
        <Modal
          isOpen={!!previewDoc}
          onClose={closePreview}
          title={previewDoc.title}
        >
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">File: {previewDoc.file_name}</p>
              <p className="text-sm text-gray-600">Size: {formatFileSize(previewDoc.file_size)}</p>
              <p className="text-sm text-gray-600">Uploaded: {formatDate(previewDoc.uploaded_at)}</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => handleDownloadDocument(previewDoc)}
                className="flex-1"
              >
                Download
              </Button>
              <Button variant="outline" onClick={closePreview} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}