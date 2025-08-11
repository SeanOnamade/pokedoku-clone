'use client';

import { useState } from 'react';
import { X, Copy, Check, Share2 } from 'lucide-react';
import { PuzzleSharingService, CreateSharedPuzzleParams } from '../../lib/puzzleSharing';

interface SharePuzzleModalProps {
  isOpen: boolean;
  onClose: () => void;
  puzzleData: {
    grid_size: '2x2' | '3x3' | '4x4';
    constraints: any;
    difficulty_score?: number;
  };
}

export default function SharePuzzleModal({ isOpen, onClose, puzzleData }: SharePuzzleModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [shareCode, setShareCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const handleCreateShare = async () => {
    if (!title.trim()) {
      setError('Please enter a title for your puzzle');
      return;
    }

    setIsCreating(true);
    setError('');

    try {
      const params: CreateSharedPuzzleParams = {
        title: title.trim(),
        description: description.trim() || undefined,
        grid_size: puzzleData.grid_size,
        constraints: puzzleData.constraints,
        difficulty_score: puzzleData.difficulty_score
      };

      const sharedPuzzle = await PuzzleSharingService.createSharedPuzzle(params);
      setShareCode(sharedPuzzle.share_code);
    } catch (err: any) {
      setError(err.message || 'Failed to create shared puzzle');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyCode = async () => {
    if (!shareCode) return;
    
    try {
      await navigator.clipboard.writeText(shareCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = shareCode;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setShareCode('');
    setError('');
    setCopied(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share Your Puzzle
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {!shareCode ? (
            <>
              <div className="mb-4">
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Puzzle Title *
                </label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a catchy title for your puzzle"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  maxLength={255}
                />
              </div>

              <div className="mb-4">
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description or hint for your puzzle"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white resize-none"
                  maxLength={500}
                />
              </div>

              <div className="mb-6">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  <p><strong>Grid Size:</strong> {puzzleData.grid_size}</p>
                  <p><strong>Constraints:</strong> {Object.keys(puzzleData.constraints).length} constraint(s)</p>
                  {puzzleData.difficulty_score && (
                    <p><strong>Difficulty:</strong> {Math.round(puzzleData.difficulty_score * 10) / 10}/10</p>
                  )}
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                  <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleClose}
                  className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateShare}
                  disabled={isCreating || !title.trim()}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreating ? 'Creating...' : 'Create Share Code'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full mb-4">
                  <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Puzzle Shared Successfully!
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Your puzzle is now available to the community. Share this code with others:
                </p>
              </div>

              <div className="mb-6">
                <div className="flex items-center gap-2 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <code className="flex-1 text-lg font-mono font-bold text-center text-gray-900 dark:text-white">
                    {shareCode}
                  </code>
                  <button
                    onClick={handleCopyCode}
                    className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                  Others can enter this code to play your puzzle
                </p>
              </div>

              <button
                onClick={handleClose}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

