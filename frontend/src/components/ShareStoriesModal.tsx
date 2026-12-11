import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, Copy, Check, Share2, Sparkles, MessageCircle } from 'lucide-react';
import { generateStoryImage, GeneratedStory } from '../utils/storyGenerator';
import { useApp } from '../context/AppContext';

interface ShareStoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ShareStoriesModal({ isOpen, onClose }: ShareStoriesModalProps) {
  const { showToast, language } = useApp();
  const [story, setStory] = useState<GeneratedStory | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const pageUrl = typeof window !== 'undefined' ? window.location.href : 'https://donors.daruntech.com';
  const pageTitle = typeof document !== 'undefined' ? document.title : 'Darun Donors';
  const pageDesc =
    (typeof document !== 'undefined' &&
      document.querySelector('meta[name="description"]')?.getAttribute('content')) ||
    'Connect with verified voluntary blood donors in Sylhet, Bangladesh.';

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setGenerating(true);
    generateStoryImage({
      title: pageTitle,
      description: pageDesc,
      url: pageUrl,
    })
      .then((res) => {
        if (active) setStory(res);
      })
      .catch(() => {
        if (active) showToast('Could not generate story preview.', 'error');
      })
      .finally(() => {
        if (active) setGenerating(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, pageUrl, pageTitle]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      showToast(language === 'bn' ? 'লিঙ্ক কপি হয়েছে!' : 'Page link copied!', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Failed to copy link.', 'error');
    }
  };

  const handleDownloadStory = () => {
    if (!story) return;
    const link = document.createElement('a');
    link.href = story.dataUrl;
    link.download = 'darun-donors-story-1080x1920.png';
    link.click();
    showToast(language === 'bn' ? 'স্টোরি ইমেজ ডাউনলোড হয়েছে!' : 'Story image saved (1080×1920)!', 'success');
  };

  const handlePlatformShare = async (platform: 'Instagram Stories' | 'Facebook Stories' | 'WhatsApp Status') => {
    if (!story) return;

    // 1. Native Web Share API with Story Image File (iOS / Android)
    if (navigator.share && navigator.canShare?.({ files: [story.file] })) {
      try {
        await navigator.share({
          files: [story.file],
          title: pageTitle,
          text: `${pageTitle} — ${pageUrl}`,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    // 2. Fallback: Web Share API with URL/Text
    if (navigator.share) {
      try {
        await navigator.share({
          title: pageTitle,
          text: pageDesc,
          url: pageUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    // 3. Desktop / Unsupported Browser Fallback: Save Story PNG + Copy Link
    handleDownloadStory();
    try {
      await navigator.clipboard.writeText(pageUrl);
    } catch {}
    showToast(
      language === 'bn'
        ? `স্টোরি ইমেজ সেভ ও লিঙ্ক কপি হয়েছে! ${platform}-এ আপলোড করুন।`
        : `Story image saved & link copied! Open ${platform} to post.`,
      'success'
    );
  };

  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-scale-up my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/70 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                {language === 'bn' ? 'স্টোরিতে শেয়ার করুন' : 'Share to Stories'}
              </h3>
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">
                1080 × 1920 px Branded Story
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 hover:text-red-500 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* 9:16 Story Preview */}
          <div className="flex justify-center">
            <div className="w-44 aspect-[9/16] rounded-2xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-zinc-950 shadow-lg flex items-center justify-center">
              {generating || !story ? (
                <div className="flex flex-col items-center gap-2 text-zinc-400 text-xs">
                  <Sparkles className="w-5 h-5 animate-pulse text-rose-500" />
                  <span>Generating...</span>
                </div>
              ) : (
                <img src={story.dataUrl} alt="Story Preview" className="w-full h-full object-cover" />
              )}
            </div>
          </div>

          {/* Platform Share Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={!story}
              onClick={() => handlePlatformShare('Instagram Stories')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-gradient-to-br from-fuchsia-500/10 to-orange-500/10 hover:from-fuchsia-500/20 hover:to-orange-500/20 border border-fuchsia-500/20 text-slate-800 dark:text-zinc-100 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>Instagram</span>
            </button>

            <button
              type="button"
              disabled={!story}
              onClick={() => handlePlatformShare('Facebook Stories')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-slate-800 dark:text-zinc-100 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
              <span>Facebook</span>
            </button>

            <button
              type="button"
              disabled={!story}
              onClick={() => handlePlatformShare('WhatsApp Status')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-slate-800 dark:text-zinc-100 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              <MessageCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>WhatsApp</span>
            </button>
          </div>

          {/* Fallback / Direct Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopyLink}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>

            <button
              type="button"
              disabled={!story}
              onClick={handleDownloadStory}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-red-500/20 cursor-pointer disabled:opacity-50 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Story</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
