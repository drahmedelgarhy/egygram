import React from 'react';
import type { StoryItem } from '../types/social';
import { CloseIcon } from './Icons';

interface StoryViewerModalProps {
  story: StoryItem | null;
  onClose: () => void;
}

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({ story, onClose }) => {
  if (!story) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`قصة ${story.name}`}>
      <div
        className="reel-frame"
        style={{ maxWidth: 380, height: 640, cursor: 'default' }}
        onClick={(e) => e.stopPropagation()}
      >
        <img src={story.media} alt={story.name} className="reel-bg-img" />
        <div className="reel-scrim">
          <div>
            <div className="reel-progress-track">
              <div className="reel-progress-fill" style={{ width: '78%' }} />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src={story.avatar}
                  alt={story.name}
                  className="avatar-circle"
                  width={34}
                  height={34}
                  style={{ width: 34, height: 34 }}
                />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{story.name}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>{story.timeAgo}</div>
                </div>
              </div>
              <button
                className="icon-btn"
                style={{ color: '#FFFFFF', background: 'rgba(0,0,0,0.4)' }}
                onClick={onClose}
                aria-label="إغلاق القصة"
              >
                <CloseIcon size={18} />
              </button>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(0,0,0,0.58)',
              padding: '12px 14px',
              borderRadius: 12,
              fontSize: 14,
              lineHeight: 1.5,
            }}
          >
            {story.caption}
          </div>
        </div>
      </div>
    </div>
  );
};
