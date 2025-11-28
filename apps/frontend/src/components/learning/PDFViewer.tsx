'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui';

interface Annotation {
  id: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string;
  type: 'highlight' | 'note';
  timestamp: Date;
}

interface PDFViewerProps {
  src: string;
  title: string;
  onComplete: () => void;
  isCompleted: boolean;
}

export function PDFViewer({ title, onComplete, isCompleted }: PDFViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.0);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedTool, setSelectedTool] = useState<'select' | 'highlight' | 'note'>('select');
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null);
  const [selectionEnd, setSelectionEnd] = useState<{ x: number; y: number } | null>(null);
  const [showAnnotationModal, setShowAnnotationModal] = useState(false);
  const [annotationText, setAnnotationText] = useState('');
  const [readingProgress, setReadingProgress] = useState(0);

  const viewerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Simulate PDF loading and page counting
    // In a real implementation, you would use PDF.js or similar library
    setTotalPages(10); // Mock total pages
    
    // Calculate reading progress based on current page
    const progress = (currentPage / totalPages) * 100;
    setReadingProgress(progress);
    
    // Auto-complete when reaching the last page
    if (currentPage === totalPages && !isCompleted) {
      onComplete();
    }
  }, [currentPage, totalPages, isCompleted, onComplete]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (selectedTool === 'select') return;
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setIsSelecting(true);
    setSelectionStart({ x, y });
    setSelectionEnd({ x, y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isSelecting || !selectionStart) return;
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setSelectionEnd({ x, y });
  };

  const handleMouseUp = () => {
    if (!isSelecting || !selectionStart || !selectionEnd) return;
    
    setIsSelecting(false);
    
    if (selectedTool === 'highlight') {
      addAnnotation('highlight');
    } else if (selectedTool === 'note') {
      setShowAnnotationModal(true);
    }
  };

  const addAnnotation = (type: 'highlight' | 'note', text: string = '') => {
    if (!selectionStart || !selectionEnd) return;
    
    const annotation: Annotation = {
      id: Date.now().toString(),
      page: currentPage,
      x: Math.min(selectionStart.x, selectionEnd.x),
      y: Math.min(selectionStart.y, selectionEnd.y),
      width: Math.abs(selectionEnd.x - selectionStart.x),
      height: Math.abs(selectionEnd.y - selectionStart.y),
      text,
      color: type === 'highlight' ? '#ffeb3b' : '#2196f3',
      type,
      timestamp: new Date()
    };
    
    setAnnotations(prev => [...prev, annotation]);
    setSelectionStart(null);
    setSelectionEnd(null);
    setShowAnnotationModal(false);
    setAnnotationText('');
  };

  const removeAnnotation = (id: string) => {
    setAnnotations(prev => prev.filter(ann => ann.id !== id));
  };

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const zoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 3.0));
  };

  const zoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.5));
  };

  const resetZoom = () => {
    setScale(1.0);
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const exportAnnotations = () => {
    const annotationsData = {
      document: title,
      annotations: annotations.map(ann => ({
        page: ann.page,
        type: ann.type,
        text: ann.text,
        timestamp: ann.timestamp
      }))
    };
    
    const blob = new Blob([JSON.stringify(annotationsData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title}-annotations.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const currentPageAnnotations = annotations.filter(ann => ann.page === currentPage);

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="p-4 border-b">
        <h2 className="text-xl font-semibold mb-2">{title}</h2>
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </div>
          <div className="text-sm text-gray-600">
            {Math.round(readingProgress)}% read
          </div>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${readingProgress}%` }}
          />
        </div>
      </div>

      {/* Toolbar */}
      <div className="p-4 border-b bg-gray-50">
        <div className="flex flex-wrap items-center gap-4">
          {/* Navigation */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={prevPage}
              disabled={currentPage === 1}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Button>
            
            <input
              type="number"
              min="1"
              max={totalPages}
              value={currentPage}
              onChange={(e) => goToPage(parseInt(e.target.value))}
              className="w-16 px-2 py-1 text-sm border rounded text-center"
            />
            
            <Button
              variant="outline"
              size="sm"
              onClick={nextPage}
              disabled={currentPage === totalPages}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={zoomOut}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </Button>
            
            <span className="text-sm font-medium min-w-[60px] text-center">
              {Math.round(scale * 100)}%
            </span>
            
            <Button variant="outline" size="sm" onClick={zoomIn}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </Button>
            
            <Button variant="outline" size="sm" onClick={resetZoom}>
              Reset
            </Button>
          </div>

          {/* Annotation Tools */}
          <div className="flex items-center gap-2">
            <Button
              variant={selectedTool === 'select' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSelectedTool('select')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
              </svg>
            </Button>
            
            <Button
              variant={selectedTool === 'highlight' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSelectedTool('highlight')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m-9 0h10m-10 0l1 16h8l1-16" />
              </svg>
              Highlight
            </Button>
            
            <Button
              variant={selectedTool === 'note' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSelectedTool('note')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Note
            </Button>
          </div>

          {/* Export */}
          {annotations.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportAnnotations}>
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export Notes
            </Button>
          )}
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="relative overflow-auto" style={{ height: '600px' }}>
        <div
          ref={viewerRef}
          className="relative bg-gray-100 flex items-center justify-center min-h-full"
          style={{ transform: `scale(${scale})`, transformOrigin: 'center top' }}
        >
          {/* Mock PDF Page */}
          <div className="bg-white shadow-lg relative" style={{ width: '595px', height: '842px' }}>
            <canvas
              ref={canvasRef}
              width={595}
              height={842}
              className="absolute inset-0 cursor-crosshair"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              style={{ cursor: selectedTool === 'select' ? 'default' : 'crosshair' }}
            />
            
            {/* Mock PDF Content */}
            <div className="p-8 pointer-events-none">
              <h1 className="text-2xl font-bold mb-4">Sample PDF Content - Page {currentPage}</h1>
              <p className="mb-4 text-gray-700 leading-relaxed">
                This is a mock PDF viewer with annotation capabilities. In a real implementation, 
                you would integrate with PDF.js or a similar library to render actual PDF content.
              </p>
              <p className="mb-4 text-gray-700 leading-relaxed">
                You can use the highlight tool to mark important text, or the note tool to add 
                comments and observations. All annotations are saved locally and can be exported.
              </p>
              <p className="text-gray-700 leading-relaxed">
                Navigate through pages using the controls above, and zoom in/out as needed for 
                better readability.
              </p>
            </div>

            {/* Selection Rectangle */}
            {isSelecting && selectionStart && selectionEnd && (
              <div
                className="absolute border-2 border-blue-500 bg-blue-200 bg-opacity-30 pointer-events-none"
                style={{
                  left: Math.min(selectionStart.x, selectionEnd.x),
                  top: Math.min(selectionStart.y, selectionEnd.y),
                  width: Math.abs(selectionEnd.x - selectionStart.x),
                  height: Math.abs(selectionEnd.y - selectionStart.y)
                }}
              />
            )}

            {/* Annotations */}
            {currentPageAnnotations.map(annotation => (
              <div
                key={annotation.id}
                className="absolute group cursor-pointer"
                style={{
                  left: annotation.x,
                  top: annotation.y,
                  width: annotation.width,
                  height: annotation.height,
                  backgroundColor: annotation.type === 'highlight' ? annotation.color : 'transparent',
                  opacity: annotation.type === 'highlight' ? 0.3 : 1,
                  border: annotation.type === 'note' ? `2px solid ${annotation.color}` : 'none'
                }}
                onClick={() => {
                  if (annotation.type === 'note' && annotation.text) {
                    alert(annotation.text); // In real app, show a proper modal
                  }
                }}
              >
                {annotation.type === 'note' && (
                  <div className="absolute -top-2 -right-2 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                    <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
                
                {/* Delete button on hover */}
                <button
                  className="absolute -top-2 -left-2 w-4 h-4 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeAnnotation(annotation.id);
                  }}
                >
                  <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Annotations Sidebar */}
      {annotations.length > 0 && (
        <div className="border-t bg-gray-50 p-4">
          <h3 className="font-semibold mb-3">Annotations ({annotations.length})</h3>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {annotations.map(annotation => (
              <div key={annotation.id} className="text-sm bg-white p-2 rounded border">
                <div className="flex justify-between items-start">
                  <div>
                    <span className={`inline-block w-3 h-3 rounded mr-2`} 
                          style={{ backgroundColor: annotation.color }} />
                    <span className="font-medium">
                      {annotation.type === 'highlight' ? 'Highlight' : 'Note'} - Page {annotation.page}
                    </span>
                  </div>
                  <button
                    onClick={() => removeAnnotation(annotation.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
                {annotation.text && (
                  <p className="text-gray-600 mt-1">{annotation.text}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Button */}
      <div className="p-4 border-t bg-gray-50">
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">
            {currentPage === totalPages ? (
              <span className="text-green-600 font-medium">✓ Document completed</span>
            ) : (
              <span>Read through the entire document to complete this lesson</span>
            )}
          </div>
          <Button
            onClick={onComplete}
            disabled={isCompleted}
            variant={isCompleted ? "outline" : "primary"}
          >
            {isCompleted ? "Completed" : "Mark as Complete"}
          </Button>
        </div>
      </div>

      {/* Annotation Modal */}
      {showAnnotationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Add Note</h3>
            <textarea
              value={annotationText}
              onChange={(e) => setAnnotationText(e.target.value)}
              placeholder="Enter your note..."
              className="w-full h-24 p-3 border rounded-lg resize-none"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAnnotationModal(false);
                  setAnnotationText('');
                  setSelectionStart(null);
                  setSelectionEnd(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => addAnnotation('note', annotationText)}
                disabled={!annotationText.trim()}
              >
                Add Note
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}