import { useState, useLayoutEffect } from 'react';

const DEFAULT_INVITATION_ASPECT_RATIO = 1 / 1.414;
const MIN_CANVAS_WIDTH = 220;
const MAX_MOBILE_WIDTH = 396;
const MAX_DESKTOP_PORTRAIT_WIDTH = 500;
const MAX_DESKTOP_LANDSCAPE_WIDTH = 780;
const DESKTOP_SIDEBAR_WIDTH = 380;

export const useCanvasLayout = ({
  headerRef,
  mainMenuRef,
  aspectRatio = DEFAULT_INVITATION_ASPECT_RATIO,
}) => {
  const [canvasStyle, setCanvasStyle] = useState({ width: '320px', height: '452px' });
  const [mainPadding, setMainPadding] = useState({ top: 80, bottom: 140 });

  useLayoutEffect(() => {
    const calculateAndSetLayout = () => {
      const resolvedAspectRatio =
        Number.isFinite(aspectRatio) && aspectRatio > 0
          ? aspectRatio
          : DEFAULT_INVITATION_ASPECT_RATIO;

      const isDesktop = window.innerWidth >= 1024;
      const isLandscape = resolvedAspectRatio > 1.15;
      const topOffset = headerRef.current ? headerRef.current.offsetHeight : isDesktop ? 68 : 76;
      const bottomOffset =
        !isDesktop && mainMenuRef.current ? mainMenuRef.current.offsetHeight : 0;

      const topPaddingValue = topOffset + (isDesktop ? 16 : 12);
      const bottomPaddingValue = isDesktop ? 32 : bottomOffset + 20;
      setMainPadding({ top: topPaddingValue, bottom: bottomPaddingValue });

      // Reserve vertical room for the page-switcher pill above the card
      const verticalChrome = isDesktop ? 96 : 76;
      const availableWidth = isDesktop
        ? Math.max(260, window.innerWidth - DESKTOP_SIDEBAR_WIDTH - 96)
        : Math.max(220, window.innerWidth - 32);
      const availableHeight = Math.max(
        240,
        window.innerHeight - topPaddingValue - bottomPaddingValue - verticalChrome
      );

      const maxWidthCap = isDesktop
        ? isLandscape
          ? MAX_DESKTOP_LANDSCAPE_WIDTH
          : MAX_DESKTOP_PORTRAIT_WIDTH
        : MAX_MOBILE_WIDTH;
      const widthFromViewport = availableWidth * (isDesktop ? 0.92 : 0.94);
      const widthFromHeight = availableHeight * resolvedAspectRatio * 0.92;
      const targetWidth = Math.min(widthFromViewport, widthFromHeight, maxWidthCap);
      const finalWidth = Math.max(Math.min(MIN_CANVAS_WIDTH, widthFromViewport), targetWidth);
      const finalHeight = finalWidth / resolvedAspectRatio;

      setCanvasStyle({
        width: `${Math.round(finalWidth)}px`,
        height: `${Math.round(finalHeight)}px`,
      });
    };

    calculateAndSetLayout();
    window.addEventListener('resize', calculateAndSetLayout);
    return () => window.removeEventListener('resize', calculateAndSetLayout);
  }, [headerRef, mainMenuRef, aspectRatio]);

  return { canvasStyle, mainPadding };
};
