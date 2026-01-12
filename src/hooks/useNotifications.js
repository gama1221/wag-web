import { useState, useRef, useEffect, useCallback } from "react";

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [isTabFocused, setIsTabFocused] = useState(true);

  // Audio refs
  const notificationSoundContextRef = useRef(null);
  const notificationSoundGainRef = useRef(null);
  const notificationPermissionRef = useRef('default');

  // Initialize notification system
  useEffect(() => {
    // Request browser notification permission
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          notificationPermissionRef.current = permission;
          console.log("Notification permission:", permission);
        });
      } else {
        notificationPermissionRef.current = Notification.permission;
      }
    }

    // Track tab focus/blur
    const handleFocus = () => setIsTabFocused(true);
    const handleBlur = () => setIsTabFocused(false);

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    // Initialize notification sound context
    try {
      notificationSoundContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      notificationSoundGainRef.current = notificationSoundContextRef.current.createGain();
      notificationSoundGainRef.current.connect(notificationSoundContextRef.current.destination);
      notificationSoundGainRef.current.gain.value = 0.4; // Volume level
    } catch (error) {
      console.error("Error initializing notification sound:", error);
    }

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Play notification sound
  const playNotificationSound = useCallback(async () => {
    try {
      if (!notificationSoundContextRef.current) {
        notificationSoundContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        notificationSoundGainRef.current = notificationSoundContextRef.current.createGain();
        notificationSoundGainRef.current.connect(notificationSoundContextRef.current.destination);
        notificationSoundGainRef.current.gain.value = 0.4;
      }

      const ctx = notificationSoundContextRef.current;
      const gainNode = notificationSoundGainRef.current;

      // Resume if suspended (browser autoplay policy)
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // Create a pleasant notification sound (two-tone chime)
      const now = ctx.currentTime;
      const frequencies = [523.25, 659.25]; // C5 and E5 notes

      frequencies.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.value = freq;

        gain.gain.setValueAtTime(0, now + index * 0.1);
        gain.gain.linearRampToValueAtTime(0.4, now + index * 0.1 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + index * 0.1 + 0.2);

        osc.connect(gain);
        gain.connect(gainNode);

        osc.start(now + index * 0.1);
        osc.stop(now + index * 0.1 + 0.2);
      });
    } catch (error) {
      console.error("Error playing notification sound:", error);
    }
  }, []);

  // Show browser notification
  const showBrowserNotification = useCallback((message, sender) => {
    if (!('Notification' in window)) {
      return;
    }

    if (notificationPermissionRef.current === 'granted') {
      const notificationTitle = sender || 'New Message';
      let notificationBody = 'You have a new message';

      if (message.content) {
        const maxLength = 100;
        notificationBody = message.content.length > maxLength
          ? message.content.substring(0, maxLength) + '...'
          : message.content;
      } else if (message.messageType === 'image') {
        notificationBody = '📷 Photo';
      } else if (message.messageType === 'video') {
        notificationBody = '🎥 Video';
      } else if (message.messageType === 'file') {
        notificationBody = `📎 ${message.fileName || 'File'}`;
      } else if (message.messageType === 'voice') {
        notificationBody = '🎤 Voice message';
      } else if (message.messageType === 'gif') {
        notificationBody = '🎬 GIF';
      } else if (message.messageType === 'sticker') {
        notificationBody = '😊 Sticker';
      }

      const notification = new Notification(notificationTitle, {
        body: notificationBody,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `message-${message.id || Date.now()}`,
        requireInteraction: false,
        silent: false
      });

      // Auto-close notification after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);

      // Handle notification click
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } else if (notificationPermissionRef.current === 'default') {
      Notification.requestPermission().then(permission => {
        notificationPermissionRef.current = permission;
        if (permission === 'granted') {
          showBrowserNotification(message, sender);
        }
      });
    }
  }, []);

  // Get message preview text
  const getMessagePreview = useCallback((message) => {
    if (message.content) {
      return message.content.length > 50
        ? message.content.substring(0, 50) + '...'
        : message.content;
    }
    if (message.messageType === 'image') return '📷 Photo';
    if (message.messageType === 'video') return '🎥 Video';
    if (message.messageType === 'file') return `📎 ${message.fileName || 'File'}`;
    if (message.messageType === 'voice') return '🎤 Voice message';
    if (message.messageType === 'gif') return '🎬 GIF';
    if (message.messageType === 'sticker') return '😊 Sticker';
    return 'New message';
  }, []);

  // Show in-app notification (toast)
  const showInAppNotification = useCallback((message, sender) => {
    const notificationId = Date.now();
    const notification = {
      id: notificationId,
      sender: sender || 'Unknown',
      content: getMessagePreview(message),
      messageType: message.messageType || 'text',
      timestamp: new Date(),
    };

    setNotifications(prev => [...prev, notification]);

    // Auto-remove notification after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    }, 5000);
  }, [getMessagePreview]);

  // Handle new message notification
  const handleNewMessageNotification = useCallback((message) => {
    const isOwnMessage = message.sender === 'current_user'; // This should be passed from parent
    const senderName = message.sender || 'Unknown';

    // Don't notify for own messages
    if (isOwnMessage) {
      return;
    }

    // Always show in-app notification and play sound
    playNotificationSound().catch(err => {
      console.error("Error playing notification sound:", err);
    });

    // Show in-app notification (always show at top of screen)
    showInAppNotification(message, senderName);

    // Show browser notification (only if tab not focused)
    if (!isTabFocused) {
      showBrowserNotification(message, senderName);
    }
  }, [playNotificationSound, showInAppNotification, showBrowserNotification, isTabFocused]);

  // Remove notification
  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  return {
    notifications,
    isTabFocused,
    handleNewMessageNotification,
    removeNotification,
    playNotificationSound,
  };
};
