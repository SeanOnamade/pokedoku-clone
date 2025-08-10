'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { Trophy, X } from 'lucide-react';

interface Toast {
  id: string;
  title: string;
  description?: string;
  type: 'achievement' | 'success' | 'error' | 'info';
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast = { ...toast, id };
    
    setToasts(prev => [...prev, newToast]);

    // Auto-remove after duration
    const duration = toast.duration || 5000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: string) => void }) {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-md">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const getToastStyles = () => {
    switch (toast.type) {
      case 'achievement':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-yellow-400';
      case 'success':
        return 'bg-green-500 text-white border-green-400';
      case 'error':
        return 'bg-red-500 text-white border-red-400';
      default:
        return 'bg-blue-500 text-white border-blue-400';
    }
  };

  const getIcon = () => {
    if (toast.type === 'achievement') {
      return <Trophy className="w-5 h-5 flex-shrink-0" />;
    }
    return null;
  };

  return (
    <div
      className={`${getToastStyles()} p-4 rounded-lg shadow-lg border-2 animate-in slide-in-from-right-full duration-300 min-w-[300px]`}
    >
      <div className="flex items-start gap-3">
        {getIcon()}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm">
            {toast.title}
          </div>
          {toast.description && (
            <div className="text-sm opacity-90 mt-1">
              {toast.description}
            </div>
          )}
        </div>
        <button
          onClick={() => onRemove(toast.id)}
          className="text-white/80 hover:text-white transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Helper function for achievement toasts
export function showAchievementToast(showToast: ToastContextType['showToast'], achievementName: string, emoji: string) {
  showToast({
    type: 'achievement',
    title: `🎉 Achievement Unlocked!`,
    description: `${emoji} ${achievementName}`,
    duration: 6000, // Longer for achievements
  });
}
