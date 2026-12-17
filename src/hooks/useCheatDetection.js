import { useState, useEffect, useCallback, useRef } from 'react';

const useCheatDetection = (onViolation, maxWarnings = 3, isActive = true, onIdleDetected = null) => {
    const [warnings, setWarnings] = useState({
        fullScreen: 0,
        tabSwitch: 0,
        copyPaste: 0,
        devTools: 0,
        windowBlur: 0,
        overlaysDetected: 0,
        idleTimeouts: 0
    });
    
    const lastActivityRef = useRef(Date.now());
    const idleAlertTriggered = useRef(false);

    const onViolationRef = useRef(onViolation);
    const onIdleDetectedRef = useRef(onIdleDetected);
    
    useEffect(() => {
        onViolationRef.current = onViolation;
        onIdleDetectedRef.current = onIdleDetected;
    }, [onViolation, onIdleDetected]);

    const triggerViolation = useCallback((type) => {
        if (!isActive) return;
        setWarnings(prev => {
            const current = (prev[type] || 0) + 1;
            // Delay calling onViolation to next tick to avoid React reconcile errors
            setTimeout(() => {
                if (onViolationRef.current) onViolationRef.current(type, current);
            }, 0);
            return { ...prev, [type]: current };
        });
    }, [isActive]);

    useEffect(() => {
        if (!isActive) return;
        
        lastActivityRef.current = Date.now();
        idleAlertTriggered.current = false;

        const recordActivity = () => {
            lastActivityRef.current = Date.now();
            idleAlertTriggered.current = false;
        };

        const getFullscreenElement = () =>
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement ||
            null;

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                triggerViolation('tabSwitch');
            }
        };

        const handleFullscreenChange = () => {
            if (!getFullscreenElement()) {
                triggerViolation('fullScreen');
            }
        };

        const handleBlur = () => {
            triggerViolation('windowBlur');
        };

        const handleCopyPaste = (e) => {
            e.preventDefault();
            triggerViolation('copyPaste');
        };

        const handleContextMenu = (e) => {
            e.preventDefault();
        };

        const handleKeyDown = (e) => {
            recordActivity();
            const key = String(e.key || '');
            const lower = key.toLowerCase();

            // Prevent Escape / F11 from casually exiting fullscreen
            if (key === 'Escape' || key === 'F11') {
                e.preventDefault();
                e.stopPropagation();
            }

            // Block Screenshot / Print / Snipping shortcuts
            if (
                key === 'PrintScreen' ||
                ((e.metaKey || e.ctrlKey) && e.shiftKey && ['s', '3', '4', '5'].includes(lower)) ||
                ((e.ctrlKey || e.metaKey) && ['p', 's', 'u'].includes(lower))
            ) {
                e.preventDefault();
                try {
                    navigator.clipboard?.writeText?.('').catch(() => {});
                } catch {
                    /* ignore */
                }
                triggerViolation('copyPaste');
            }
            if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'f', 'a'].includes(lower)) {
                e.preventDefault();
                triggerViolation('copyPaste');
            }
            if (key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(lower))) {
                e.preventDefault();
                triggerViolation('devTools');
            }
        };

        const handleKeyUp = (e) => {
            if (e.key === 'PrintScreen') {
                try {
                    navigator.clipboard?.writeText?.('').catch(() => {});
                } catch {
                    /* ignore */
                }
                triggerViolation('copyPaste');
            }
        };

        // Mutation Observer for Overlays
        const observer = new MutationObserver((mutations) => {
            for (let mutation of mutations) {
                if (mutation.addedNodes.length) {
                    mutation.addedNodes.forEach(node => {
                        if (node.tagName && (
                            node.tagName.toLowerCase().includes('grammarly') || 
                            node.tagName.toLowerCase().includes('extension') ||
                            (node.style && parseInt(node.style.zIndex) > 9990 && !node.id.includes('ethnotech'))
                        )) {
                            triggerViolation('overlaysDetected');
                        }
                    });
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: false });

        // Intervals for devtools sizes and idle checking
        const checkInterval = setInterval(() => {
            // Devtools checks
            const threshold = 160;
            const diffWidth = window.outerWidth - window.innerWidth;
            const diffHeight = window.outerHeight - window.innerHeight;
            if (diffWidth > threshold || diffHeight > threshold) {
                triggerViolation('devTools');
            }

            // Idle checking (45s)
            if (Date.now() - lastActivityRef.current > 45000 && !idleAlertTriggered.current) {
                idleAlertTriggered.current = true;
                if (onIdleDetectedRef.current) onIdleDetectedRef.current();
            }
        }, 3000);

        let mouseTimeout = null;
        const handleMouseMove = () => {
            if (!mouseTimeout) {
                recordActivity();
                mouseTimeout = setTimeout(() => { mouseTimeout = null; }, 2000); // throttle to 2 seconds
            }
        };

        // Lock Escape key in supported Chromium browsers while fullscreen is active
        try {
            if (navigator.keyboard && typeof navigator.keyboard.lock === 'function') {
                navigator.keyboard.lock(['Escape']).catch(() => {});
            }
        } catch {
            /* ignore unsupported */
        }

        document.addEventListener('visibilitychange', handleVisibilityChange);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);
        window.addEventListener('blur', handleBlur);
        document.addEventListener('copy', handleCopyPaste);
        document.addEventListener('cut', handleCopyPaste);
        document.addEventListener('paste', handleCopyPaste);
        document.addEventListener('contextmenu', handleContextMenu);
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);
        window.addEventListener('scroll', recordActivity);
        window.addEventListener('mousedown', recordActivity);
        window.addEventListener('touchstart', recordActivity);
        window.addEventListener('mousemove', handleMouseMove);

        return () => {
            observer.disconnect();
            clearInterval(checkInterval);
            if (mouseTimeout) clearTimeout(mouseTimeout);
            try {
                if (navigator.keyboard && typeof navigator.keyboard.unlock === 'function') {
                    navigator.keyboard.unlock();
                }
            } catch {
                /* ignore */
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
            window.removeEventListener('blur', handleBlur);
            document.removeEventListener('copy', handleCopyPaste);
            document.removeEventListener('cut', handleCopyPaste);
            document.removeEventListener('paste', handleCopyPaste);
            document.removeEventListener('contextmenu', handleContextMenu);
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('keyup', handleKeyUp);
            window.removeEventListener('scroll', recordActivity);
            window.removeEventListener('mousedown', recordActivity);
            window.removeEventListener('touchstart', recordActivity);
            window.removeEventListener('mousemove', handleMouseMove);
        };
    }, [triggerViolation, isActive]);

    return { warnings, triggerViolation };
};

export default useCheatDetection;
