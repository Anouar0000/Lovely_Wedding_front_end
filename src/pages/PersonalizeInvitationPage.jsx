import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  FiAlignCenter,
  FiAlignLeft,
  FiAlignRight,
  FiArrowLeft,
  FiCopy,
  FiCornerDownLeft,
  FiCornerUpRight,
  FiDownload,
  FiPlus,
  FiRotateCcw,
  FiRotateCw,
  FiShoppingBag,
  FiTrash2,
  FiZoomIn,
  FiZoomOut,
} from "react-icons/fi";
import MainMenu from "../components/canvas/MainMenu";
import BottomMenu from "../components/canvas/BottomMenu";
import ApparenceMenu from "../components/canvas/ApparenceMenu";
import TextBox from "../components/canvas/TextBox";
import useHistory from "../hooks/useHistory";
import { useCanvasLayout } from "../hooks/useCanvasLayout";
import { usePanAndZoom } from "../hooks/usePanAndZoom";
import { fontOptions } from "../config/fontConfig";
import { useUnsafeZoneCollision } from "../hooks/useUnsafeZoneCollision";
import { useCart } from "../context/CartContext";

const CARD_FORMATS = [
  { id: "10x15", label: "10 × 15 cm", width: 100, height: 150 },
  { id: "14x14", label: "14 × 14 cm", width: 140, height: 140 },
  { id: "9.5x21", label: "9.5 × 21 cm", width: 95, height: 210 },
  { id: "21x9.5", label: "21 × 9.5 cm (Paysage)", width: 210, height: 95 },
  { id: "a5", label: "A5 (14.8 × 21)", width: 148, height: 210 },
];

const PUBLIC_URL = process.env.PUBLIC_URL || "";

const MARIAGE_MODELS = [
  {
    id: "mariage1",
    name: "Mariage 1",
    front: `${PUBLIC_URL}/assets/models/mariage/model/mariage1.jpg`,
    back: `${PUBLIC_URL}/assets/models/mariage/model/mariage1_p2.PNG`,
    formatId: "10x15",
    frontRotation: 0,
    backRotation: 0,
  },
  {
    id: "mariage2",
    name: "Mariage 2",
    front: `${PUBLIC_URL}/assets/models/mariage/model/mariage2.jpg`,
    back: `${PUBLIC_URL}/assets/models/mariage/model/mariage2_p2.PNG`,
    formatId: "10x15",
    frontRotation: 0,
    backRotation: 0,
  },
  {
    id: "mariage3",
    name: "Mariage 3",
    front: `${PUBLIC_URL}/assets/models/mariage/model/mariage3.jpg`,
    back: `${PUBLIC_URL}/assets/models/mariage/model/mariage3_p2.PNG`,
    formatId: "10x15",
    frontRotation: 0,
    backRotation: 0,
  },
  {
    id: "mariage4",
    name: "Mariage 4",
    front: `${PUBLIC_URL}/assets/models/mariage/model/mariage4.png`,
    back: `${PUBLIC_URL}/assets/models/mariage/model/mariage4_p2.PNG`,
    formatId: "10x15",
    frontRotation: 0,
    backRotation: 0,
  },
  {
    id: "mariage5",
    name: "Mariage 5",
    front: `${PUBLIC_URL}/assets/models/mariage/model/mariage5.jpg`,
    back: `${PUBLIC_URL}/assets/models/mariage/model/mariage5_p2.jpg`,
    formatId: "10x15",
    frontRotation: 0,
    backRotation: 0,
  },
  {
    id: "boarding-pass",
    name: "Boarding Pass",
    front: `${PUBLIC_URL}/assets/models/menus/model/menus1.jpg`,
    back: null,
    formatId: "21x9.5",
    frontRotation: 0,
    backRotation: 0,
  },
];

const COLOR_SWATCHES = [
  "#3A2E2A",
  "#4B4242",
  "#A1092B",
  "#8E0B29",
  "#9E7B47",
  "#C59B38",
  "#766B65",
  "#1E1B1A",
  "#FFFFFF",
  "#E1E9D1",
];

const ARABIC_QUICK_PHRASES = [
  { label: "بسم الله الرحمن الرحيم", font: "Amiri", size: 18 },
  { label: "دعوة لحضور حفل زفاف", font: "Aref Ruqaa", size: 22 },
  { label: "تتشرف عائلتا ... بدعوتكم لحضور حفل زفاف\nابنيهما العزيزين", font: "Amiri", size: 15 },
];

const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

const resolveFormatFromValue = (formatValue) => {
  if (!formatValue) return CARD_FORMATS[0];
  if (formatValue.includes("9.5")) return CARD_FORMATS[2];
  if (formatValue.includes("14")) return CARD_FORMATS[1];
  if (formatValue.includes("10")) return CARD_FORMATS[0];
  return CARD_FORMATS[0];
};

const waitForImages = async (element) => {
  const images = Array.from(element.querySelectorAll("img"));
  await Promise.all(
    images.map((image) => {
      if (image.complete && image.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve) => {
        image.onload = resolve;
        image.onerror = resolve;
      });
    })
  );
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const getCanvasDimensionsFromStyle = (canvasStyle) => ({
  width: parseFloat(canvasStyle.width) || 320,
  height: parseFloat(canvasStyle.height) || 480,
});

const toPixelTextBox = (box, dimensions) => ({
  ...box,
  position: {
    x: ((box.position?.x || 0) / 100) * dimensions.width,
    y: ((box.position?.y || 0) / 100) * dimensions.height,
  },
  width: ((box.width || 0) / 100) * dimensions.width,
});

const toPercentPosition = (position, dimensions) => ({
  x: dimensions.width ? ((position?.x || 0) / dimensions.width) * 100 : 0,
  y: dimensions.height ? ((position?.y || 0) / dimensions.height) * 100 : 0,
});

const toPercentWidth = (width, dimensions) =>
  dimensions.width ? ((width || 0) / dimensions.width) * 100 : 0;

const getResponsiveFontSize = (fontSize, dimensions) => {
  const scale = dimensions.width ? dimensions.width / 390 : 1;
  return Math.max(8, Math.round((fontSize || 16) * scale * 10) / 10);
};

function PersonalizeInvitationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addItem } = useCart();

  const mergedState = location.state || {};
  const { model: rawModel, format: incomingFormat, motif } = mergedState;

  // Card format & blank paper / model background
  const [selectedFormatId, setSelectedFormatId] = useState(
    () => resolveFormatFromValue(incomingFormat).id
  );
  const selectedFormat = useMemo(
    () => CARD_FORMATS.find((f) => f.id === selectedFormatId) || CARD_FORMATS[0],
    [selectedFormatId]
  );

  // Default to the incoming model if provided, otherwise start on Mariage 1 (Recto + Verso)
  const [selectedModelId, setSelectedModelId] = useState(() =>
    rawModel?.modelImage || rawModel?.image ? "incoming" : MARIAGE_MODELS[0].id
  );
  const [modelImages, setModelImages] = useState(() => ({
    front: rawModel?.modelImage || rawModel?.image || MARIAGE_MODELS[0].front,
    back: rawModel?.modelImagep2 || (rawModel?.modelImage || rawModel?.image ? null : MARIAGE_MODELS[0].back),
  }));

  const [hasBackPage, setHasBackPage] = useState(() =>
    Boolean(
      rawModel?.modelImagep2 ||
        (!(rawModel?.modelImage || rawModel?.image) && MARIAGE_MODELS[0].back)
    )
  );
  const [currentCard, setCurrentCard] = useState("front");
  const [pageRotations, setPageRotations] = useState({ front: 0, back: 0 });
  const [pageNaturalRatios, setPageNaturalRatios] = useState(() => ({
    front: selectedFormat.width / selectedFormat.height,
    back: selectedFormat.width / selectedFormat.height,
  }));
  const [activeMobileTab, setActiveMobileTab] = useState(null);
  const [fontLangFilter, setFontLangFilter] = useState("all");
  const [desktopZoom, setDesktopZoom] = useState(1);
  const [desktopPan, setDesktopPan] = useState({ x: 0, y: 0 });
  const [isPanningDesktop, setIsPanningDesktop] = useState(false);
  const desktopPanStartRef = useRef({ clientX: 0, clientY: 0, origX: 0, origY: 0, moved: false });
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const activeFrontBgImage = modelImages.front;
  const activeBackBgImage = modelImages.back;
  const activeCardBgImage = currentCard === "front" ? activeFrontBgImage : activeBackBgImage;
  const activePaperBg = "#FFFFFF";

  // Measure natural aspect ratios independently for Page 1 (Recto) and Page 2 (Verso)
  useEffect(() => {
    const fallbackRatio = selectedFormat.width / selectedFormat.height;
    let cancelled = false;

    const loadRatio = (src, key) => {
      if (!src) {
        if (!cancelled) {
          setPageNaturalRatios((prev) => ({ ...prev, [key]: fallbackRatio }));
        }
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (!cancelled && img.naturalWidth > 0 && img.naturalHeight > 0) {
          setPageNaturalRatios((prev) => ({
            ...prev,
            [key]: img.naturalWidth / img.naturalHeight,
          }));
        }
      };
      img.src = src;
    };

    loadRatio(activeFrontBgImage, "front");
    loadRatio(activeBackBgImage, "back");

    return () => {
      cancelled = true;
    };
  }, [activeFrontBgImage, activeBackBgImage, selectedFormat]);

  const getEffectivePageRatio = useCallback(
    (cardKey) => {
      const nat = pageNaturalRatios[cardKey] || selectedFormat.width / selectedFormat.height;
      const rot = ((pageRotations[cardKey] || 0) % 360 + 360) % 360;
      return rot === 90 || rot === 270 ? 1 / nat : nat;
    },
    [pageNaturalRatios, pageRotations, selectedFormat]
  );

  const designAspectRatio = getEffectivePageRatio(currentCard);
  const activeRotation = ((pageRotations[currentCard] || 0) % 360 + 360) % 360;
  const otherCard = currentCard === "front" ? "back" : "front";
  const otherPageRatio = getEffectivePageRatio(otherCard);
  const otherRotation = ((pageRotations[otherCard] || 0) % 360 + 360) % 360;
  const otherCardBgImage = currentCard === "front" ? activeBackBgImage : activeFrontBgImage;

  const handleRotateCurrentPage = () => {
    setPageRotations((prev) => ({
      ...prev,
      [currentCard]: ((prev[currentCard] || 0) + 90) % 360,
    }));
  };

  const quantityValue = Object.entries(mergedState).find(([key]) => key.startsWith("qt"))?.[1];

  const {
    state: cardContent,
    setState: setCardContent,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useHistory({ front: { textBoxes: [] }, back: { textBoxes: [] } });

  const textBoxes = useMemo(
    () => cardContent[currentCard]?.textBoxes || [],
    [cardContent, currentCard]
  );
  const [selectedTextId, setSelectedTextId] = useState(null);
  const selectedBox = useMemo(
    () => textBoxes.find((b) => b.id === selectedTextId) || null,
    [textBoxes, selectedTextId]
  );

  const headerRef = useRef(null);
  const mainMenuRef = useRef(null);
  const stageRef = useRef(null);
  const wrapperRef = useRef(null);
  const contentContainerRef = useRef(null);
  const exportFrontRef = useRef(null);
  const exportBackRef = useRef(null);
  const isChildInteracting = useRef(false);
  const prevSelectedTextIdRef = useRef();

  const { canvasStyle, mainPadding } = useCanvasLayout({
    headerRef,
    mainMenuRef,
    aspectRatio: designAspectRatio,
  });

  const canvasDimensions = useMemo(() => getCanvasDimensionsFromStyle(canvasStyle), [canvasStyle]);

  // Fit the behind page inside the active card bounds while preserving its true aspect ratio
  const peekCardDimensions = useMemo(() => {
    const maxW = Math.max(120, canvasDimensions.width * 0.98);
    const maxH = Math.max(120, canvasDimensions.height * 0.98);
    const ratio = otherPageRatio > 0 ? otherPageRatio : 1;
    let width = maxW;
    let height = width / ratio;
    if (height > maxH) {
      height = maxH;
      width = height * ratio;
    }
    return {
      width: Math.round(width),
      height: Math.round(height),
    };
  }, [canvasDimensions, otherPageRatio]);

  const effectiveModel = useMemo(
    () => ({
      name: rawModel?.name || "Invitation Vierge",
      unsafeZones: rawModel?.unsafeZones || [],
    }),
    [rawModel]
  );

  const renderedCardContent = useMemo(
    () => ({
      front: {
        textBoxes: (cardContent.front?.textBoxes || []).map((box) => ({
          ...toPixelTextBox(box, canvasDimensions),
          style: {
            ...box.style,
            fontSize: getResponsiveFontSize(box.style?.fontSize, canvasDimensions),
          },
        })),
      },
      back: {
        textBoxes: (cardContent.back?.textBoxes || []).map((box) => ({
          ...toPixelTextBox(box, canvasDimensions),
          style: {
            ...box.style,
            fontSize: getResponsiveFontSize(box.style?.fontSize, canvasDimensions),
          },
        })),
      },
    }),
    [cardContent, canvasDimensions]
  );

  const { scale: touchScale, translate, isInteracting } = usePanAndZoom({
    wrapperRef,
    isChildInteracting,
  });

  const effectiveScale = touchScale * desktopZoom;
  const effectiveTranslateX = translate.x + desktopPan.x;
  const effectiveTranslateY = translate.y + desktopPan.y;

  const handleStageMouseDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest(".TextBox") || e.target.closest("button")) return;
    isChildInteracting.current = false;
    desktopPanStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      origX: desktopPan.x,
      origY: desktopPan.y,
      moved: false,
    };
    setIsPanningDesktop(true);
  };

  useEffect(() => {
    if (!isPanningDesktop) return undefined;
    const onMove = (e) => {
      const dx = e.clientX - desktopPanStartRef.current.clientX;
      const dy = e.clientY - desktopPanStartRef.current.clientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        desktopPanStartRef.current.moved = true;
      }
      setDesktopPan({
        x: desktopPanStartRef.current.origX + dx,
        y: desktopPanStartRef.current.origY + dy,
      });
    };
    const onUp = () => {
      setIsPanningDesktop(false);
      if (!desktopPanStartRef.current.moved) {
        setSelectedTextId(null);
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isPanningDesktop]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (window.innerWidth < 1024) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setDesktopZoom((z) =>
        Math.max(0.6, Math.min(2.5, Math.round((z + delta) * 100) / 100))
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const resetDesktopView = () => {
    setDesktopZoom(1);
    setDesktopPan({ x: 0, y: 0 });
  };

  const handleChildInteraction = (interacting) => {
    isChildInteracting.current = interacting;
  };

  const updateCurrentCardTextBoxes = useCallback(
    (newTextBoxes) => {
      setCardContent((prev) => {
        const resolved =
          typeof newTextBoxes === "function"
            ? newTextBoxes(prev[currentCard]?.textBoxes || [])
            : newTextBoxes;
        return {
          ...prev,
          [currentCard]: { ...prev[currentCard], textBoxes: resolved },
        };
      });
    },
    [currentCard, setCardContent]
  );

  // Clear selection when switching pages
  useEffect(() => {
    setSelectedTextId(null);
  }, [currentCard]);

  // If back page is turned off while viewing back, switch to front
  useEffect(() => {
    if (!hasBackPage && currentCard === "back") {
      setCurrentCard("front");
    }
  }, [hasBackPage, currentCard]);

  // Auto-remove empty text box on deselect
  useEffect(() => {
    if (selectedTextId === null && prevSelectedTextIdRef.current) {
      const deselectedBox = (cardContent[currentCard]?.textBoxes || []).find(
        (box) => box.id === prevSelectedTextIdRef.current
      );
      if (deselectedBox && deselectedBox.text.trim() === "") {
        updateCurrentCardTextBoxes((prev) =>
          prev.filter((box) => box.id !== deselectedBox.id)
        );
      }
    }
    prevSelectedTextIdRef.current = selectedTextId;
  }, [selectedTextId, cardContent, currentCard, updateCurrentCardTextBoxes]);

  // Close selection when clicking outside canvas on mobile/desktop
  useEffect(() => {
    const handleClickOutside = (e) => {
      const clickedInsideCanvas = wrapperRef.current?.contains(e.target);
      const clickedOnTextBox = e.target.closest(".TextBox");
      if (clickedInsideCanvas && !clickedOnTextBox) {
        setSelectedTextId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const addTextBox = ({
    initialText = "Nouveau texte",
    isArabic = false,
    fontFamily = isArabic ? "Amiri" : "Playfair Display",
    fontSize = isArabic ? 20 : 18,
  } = {}) => {
    const width = canvasDimensions.width || 320;
    const height = canvasDimensions.height || 480;
    const dims = { width, height };
    const defaultWidth = Math.min(width * 0.72, isArabic ? 240 : 210);
    const defaultColor = "#3A2E2A";
    const offsetY = ((textBoxes.length % 5) - 2) * 24;

    const newTextBox = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      text: initialText,
      style: {
        fontSize,
        bold: false,
        italic: false,
        alignment: "center",
        color: defaultColor,
        lineHeight: isArabic ? 1.7 : 1.5,
        fontFamily,
        direction: isArabic ? "rtl" : "ltr",
        textTransform: "none",
        smallCaps: false,
      },
      position: toPercentPosition(
        {
          x: Math.max(8, width / 2 - defaultWidth / 2),
          y: Math.max(16, Math.min(height - 56, height / 2 - 22 + offsetY)),
        },
        dims
      ),
      width: toPercentWidth(defaultWidth, dims),
    };

    updateCurrentCardTextBoxes((prev) => [...prev, newTextBox]);
    setSelectedTextId(newTextBox.id);
    setActiveMobileTab(null);
  };

  const handleAddText = () => addTextBox({ initialText: "Nouveau texte", isArabic: false });
  const handleAddArabicText = () =>
    addTextBox({ initialText: "دعوة لحضور حفل زفاف", isArabic: true, fontFamily: "Amiri", fontSize: 20 });

  const handleUpdateText = (id, newText) => {
    const containsArabic = ARABIC_CHAR_RE.test(newText || "");
    updateCurrentCardTextBoxes((prev) =>
      prev.map((box) => {
        if (box.id !== id) return box;
        const nextStyle = { ...box.style };
        if (containsArabic && nextStyle.direction !== "rtl") {
          nextStyle.direction = "rtl";
          const currentFont = fontOptions.find((f) => f.pdfName === nextStyle.fontFamily);
          if (!currentFont?.isArabic) {
            nextStyle.fontFamily = "Amiri";
          }
        }
        return { ...box, text: newText, style: nextStyle };
      })
    );
  };

  const handleUpdatePosition = (id, position) => {
    updateCurrentCardTextBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, position: toPercentPosition(position, canvasDimensions) } : box
      )
    );
  };

  const handleUpdateWidth = (id, newWidth) => {
    updateCurrentCardTextBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, width: toPercentWidth(newWidth, canvasDimensions) } : box
      )
    );
  };

  const handleDeleteText = () => {
    if (!selectedTextId) return;
    updateCurrentCardTextBoxes((prev) => prev.filter((box) => box.id !== selectedTextId));
    setSelectedTextId(null);
  };

  const handleDuplicateText = () => {
    if (!selectedBox) return;
    const copy = {
      ...selectedBox,
      id: Date.now() + Math.floor(Math.random() * 1000),
      style: { ...selectedBox.style },
      position: {
        x: Math.min(80, (selectedBox.position?.x || 0) + 3),
        y: Math.min(85, (selectedBox.position?.y || 0) + 5),
      },
    };
    updateCurrentCardTextBoxes((prev) => [...prev, copy]);
    setSelectedTextId(copy.id);
  };

  const updateTextStyle = (key, value) => {
    if (!selectedTextId) return;
    updateCurrentCardTextBoxes((prev) =>
      prev.map((box) => {
        if (box.id !== selectedTextId) return box;
        const newStyle = { ...box.style, [key]: value };
        if (key === "fontFamily") {
          const selectedFont = fontOptions.find((font) => font.pdfName === value);
          if (selectedFont?.isArabic) {
            newStyle.direction = "rtl";
          } else if (!ARABIC_CHAR_RE.test(box.text || "")) {
            newStyle.direction = "ltr";
          }
        }
        return { ...box, style: newStyle };
      })
    );
  };

  const handleCanvasClick = (e) => {
    if (e.target === e.currentTarget) {
      setSelectedTextId(null);
    }
  };

  const handleAddToCartAndCheckout = () => {
    const productId = mergedState.productId || rawModel?.templateId || "invitation-vierge";
    addItem({
      productType: "physical",
      productId,
      title: rawModel?.name || `Invitation personnalisée (${selectedFormat.label})`,
      qty: Number(quantityValue) || 1,
      unitPrice: Number(rawModel?.unitPrice ?? rawModel?.price) || 1.5,
      format: selectedFormat.label,
      motif: motif || selectedModelId || "Mariage 1",
      meta: {
        personalized: true,
        pages: hasBackPage ? 2 : 1,
      },
    });
    navigate("/cart");
  };

  const getPageExportDimensions = useCallback(
    (cardKey) => {
      const ratio = getEffectivePageRatio(cardKey);
      const baseWidth = Math.round(canvasDimensions.width || 390);
      if (cardKey === currentCard) {
        return {
          width: baseWidth,
          height: Math.round(canvasDimensions.height || baseWidth / ratio),
        };
      }
      // Match export pixel scale for the inactive page using its own aspect ratio
      const refLong = Math.max(canvasDimensions.width || 390, canvasDimensions.height || 520);
      if (ratio >= 1) {
        return { width: Math.round(refLong), height: Math.round(refLong / ratio) };
      }
      return { width: Math.round(refLong * ratio), height: Math.round(refLong) };
    },
    [canvasDimensions, currentCard, getEffectivePageRatio]
  );

  /** Print-ready WYSIWYG PDF export (exact per-page mm dimensions, rotation & Arabic RTL support) */
  const handleDownloadExact = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const exportCards = [
        { key: "front", ref: exportFrontRef },
        ...(hasBackPage ? [{ key: "back", ref: exportBackRef }] : []),
      ];

      let pdfDoc = null;

      for (const card of exportCards) {
        const element = card.ref.current;
        if (!element) continue;

        const pageRatio = getEffectivePageRatio(card.key);
        const pageDims = getPageExportDimensions(card.key);
        const isLandscape = pageRatio > 1.05;
        const longEdgeMm = Math.max(selectedFormat.width, selectedFormat.height);
        const cardWidthMm = isLandscape
          ? longEdgeMm
          : Math.round(longEdgeMm * pageRatio * 10) / 10;
        const cardHeightMm = isLandscape
          ? Math.round((longEdgeMm / pageRatio) * 10) / 10
          : longEdgeMm;
        const orientation = cardWidthMm > cardHeightMm ? "landscape" : "portrait";

        await waitForImages(element);
        const cardCanvas = await html2canvas(element, {
          backgroundColor: activePaperBg,
          scale: 4,
          useCORS: true,
          allowTaint: false,
          logging: false,
          width: pageDims.width,
          height: pageDims.height,
        });

        const imageData = cardCanvas.toDataURL("image/png", 1.0);
        if (!pdfDoc) {
          pdfDoc = new jsPDF({
            orientation,
            unit: "mm",
            format: [cardWidthMm, cardHeightMm],
            compress: true,
          });
        } else {
          pdfDoc.addPage([cardWidthMm, cardHeightMm], orientation);
        }
        pdfDoc.addImage(imageData, "PNG", 0, 0, cardWidthMm, cardHeightMm, undefined, "FAST");
      }

      if (pdfDoc) {
        const safeName = (rawModel?.name || selectedModelId || "invitation-personnalisee")
          .toLowerCase()
          .replace(/[^a-z0-9]+/gi, "-")
          .replace(/^-|-$/g, "");
        downloadBlob(pdfDoc.output("blob"), `${safeName || "invitation"}.pdf`);
      }
    } catch (error) {
      console.error("Erreur lors de la generation du PDF:", error);
      alert("Une erreur est survenue lors de la création du PDF. Veuillez réessayer.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSelectMariageModel = (m) => {
    setSelectedModelId(m.id);
    setModelImages({ front: m.front, back: m.back || null });
    setHasBackPage(Boolean(m.back));
    setCurrentCard("front");
    setPageRotations({
      front: m.frontRotation || 0,
      back: m.backRotation || 0,
    });
    if (m.formatId) setSelectedFormatId(m.formatId);
    setDesktopPan({ x: 0, y: 0 });
  };

  const handleDesignChange = (newDesignData) => {
    if (!newDesignData) return;
    if (newDesignData.modelImage) {
      setSelectedModelId(newDesignData.modelId || "custom");
      setModelImages({
        front: newDesignData.modelImage,
        back: newDesignData.modelImagep2 || null,
      });
      setHasBackPage(Boolean(newDesignData.modelImagep2));
      setCurrentCard("front");
      setPageRotations({
        front: newDesignData.frontRotation || 0,
        back: newDesignData.backRotation || 0,
      });
      if (newDesignData.formatId) setSelectedFormatId(newDesignData.formatId);
      setActiveMobileTab(null);
    }
  };

  const activeUnsafeZones = useUnsafeZoneCollision(
    effectiveModel,
    renderedCardContent,
    currentCard,
    contentContainerRef,
    1
  );

  const visibleDesktopFonts = useMemo(() => {
    if (fontLangFilter === "ar") return fontOptions.filter((f) => f.isArabic);
    if (fontLangFilter === "fr") return fontOptions.filter((f) => !f.isArabic);
    return fontOptions;
  }, [fontLangFilter]);

  const mobileDesignOptions = useMemo(() => {
    const models = MARIAGE_MODELS.map((m) => ({
      templateId: m.id,
      name: m.name,
      frontImage: m.front,
      fullData: {
        modelId: m.id,
        modelImage: m.front,
        modelImagep2: m.back,
        formatId: m.formatId,
        frontRotation: m.frontRotation || 0,
        backRotation: m.backRotation || 0,
      },
    }));
    const incoming =
      rawModel?.modelImage || rawModel?.image
        ? [
            {
              templateId: "incoming",
              name: rawModel?.name || "Modèle sélectionné",
              frontImage: rawModel.modelImage || rawModel.image,
              fullData: {
                modelId: "incoming",
                modelImage: rawModel.modelImage || rawModel.image,
                modelImagep2: rawModel.modelImagep2 || null,
              },
            },
          ]
        : [];
    return [...incoming, ...models];
  }, [rawModel]);

  const renderTextBoxes = (cardKey) => {
    const boxes = renderedCardContent[cardKey]?.textBoxes || [];
    return (
      <div className="absolute inset-0">
        {boxes.map((box) => (
          <TextBox
            key={box.id}
            {...box}
            isSelected={box.id === selectedTextId}
            onSelect={setSelectedTextId}
            onUpdate={handleUpdateText}
            onUpdatePosition={handleUpdatePosition}
            onUpdateWidth={handleUpdateWidth}
            scale={effectiveScale}
            onInteractionChange={handleChildInteraction}
          />
        ))}
      </div>
    );
  };

  /** Helper for rotated background artwork filling a card container cleanly */
  const renderRotatedBgImage = (bgImage, rotation, dims, isExport = false) => {
    if (!bgImage) return null;
    const rot = ((rotation || 0) % 360 + 360) % 360;
    const swapped = rot === 90 || rot === 270;
    return (
      <img
        src={bgImage}
        alt=""
        draggable={false}
        crossOrigin={isExport ? "anonymous" : undefined}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: swapped ? `${dims.height}px` : "100%",
          height: swapped ? `${dims.width}px` : "100%",
          maxWidth: "none",
          objectFit: "cover",
          objectPosition: "center",
          transform: `translate(-50%, -50%) rotate(${rot}deg)`,
          pointerEvents: "none",
        }}
      />
    );
  };

  /** 1:1 WYSIWYG export card matching TextBox.jsx CSS & per-page rotation exactly */
  const renderExportCard = (cardKey, bgImage, ref) => {
    const boxes = cardContent[cardKey]?.textBoxes || [];
    const pageDims = getPageExportDimensions(cardKey);
    const pageRot = pageRotations[cardKey] || 0;
    return (
      <div
        ref={ref}
        style={{
          position: "relative",
          width: `${pageDims.width}px`,
          height: `${pageDims.height}px`,
          overflow: "hidden",
          backgroundColor: activePaperBg,
        }}
      >
        {renderRotatedBgImage(bgImage, pageRot, pageDims, true)}

        {boxes.map((box) => {
          const style = box.style || {};
          return (
            <div
              key={box.id}
              dir={style.direction || "ltr"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: `${box.position?.x || 0}%`,
                top: `${box.position?.y || 0}%`,
                width: `${box.width || 40}%`,
                maxWidth: "100%",
                wordWrap: "break-word",
                wordBreak: "break-word",
                whiteSpace: "pre-wrap",
                fontSize: `${getResponsiveFontSize(style.fontSize, pageDims)}px`,
                fontWeight: style.bold ? "bold" : "normal",
                fontStyle: style.italic ? "italic" : "normal",
                textAlign: style.alignment || "center",
                color: style.color || "#3A2E2A",
                lineHeight: style.lineHeight || 1.5,
                fontFamily: style.fontFamily || "serif",
                textTransform:
                  style.textTransform && style.textTransform !== "none"
                    ? style.textTransform
                    : "none",
                fontVariant: style.smallCaps ? "small-caps" : "normal",
                direction: style.direction || "ltr",
                unicodeBidi: "plaintext",
              }}
            >
              <div style={{ padding: "4px" }}>{box.text}</div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F7F2EC] font-glacial text-[#3A2E2A] lg:h-screen lg:overflow-hidden">
      {/* Offscreen 1:1 WYSIWYG export DOM for accurate PDF capture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed"
        style={{ left: "-10000px", top: 0, zIndex: -1 }}
      >
        {renderExportCard("front", activeFrontBgImage, exportFrontRef)}
        {hasBackPage ? renderExportCard("back", activeBackBgImage, exportBackRef) : null}
      </div>

      {/* ── TOP STUDIO HEADER ── */}
      <header
        ref={headerRef}
        className="fixed left-0 top-0 z-50 flex h-[68px] w-full items-center justify-between border-b border-[#EAE0D5] bg-white px-3 shadow-[0_2px_16px_rgba(62,53,49,0.06)] lg:px-6"
      >
        {/* Left: Back + Undo/Redo */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E4D8CC] px-3 text-[13px] font-medium text-[#3A2E2A] transition-colors hover:border-lw-primary hover:text-lw-primary"
            aria-label="Retour"
          >
            <FiArrowLeft className="size-4" aria-hidden />
            <span className="hidden sm:inline">Retour</span>
          </button>

          <div className="flex items-center rounded-full border border-[#E4D8CC] bg-[#FAF7F4] p-0.5">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              className="flex size-8 items-center justify-center rounded-full text-[#3A2E2A] transition-colors hover:bg-white disabled:opacity-35"
              aria-label="Annuler"
              title="Annuler"
            >
              <FiCornerDownLeft size={16} />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              className="flex size-8 items-center justify-center rounded-full text-[#3A2E2A] transition-colors hover:bg-white disabled:opacity-35"
              aria-label="Rétablir"
              title="Rétablir"
            >
              <FiCornerUpRight size={16} />
            </button>
          </div>
        </div>

        {/* Center: Title + Format badge */}
        <div className="hidden min-w-0 flex-col items-center text-center md:flex">
          <h1 className="truncate font-lora text-[19px] font-medium leading-tight text-[#3A2E2A]">
            {rawModel?.name?.replace(/^Modèle\s/, "") || "Atelier de personnalisation"}
          </h1>
          <span className="text-[11.5px] text-[#766B65]">
            {selectedFormat.label} · {hasBackPage ? "Recto / Verso" : "Recto seul"}
          </span>
        </div>

        {/* Right: Zoom (desktop) + PDF + Commander */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-full border border-[#E4D8CC] bg-[#FAF7F4] px-2 py-1 lg:flex">
            <button
              type="button"
              onClick={() => setDesktopZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
              className="flex size-6 items-center justify-center rounded-full text-[#3A2E2A] hover:bg-white"
              aria-label="Dézoomer"
            >
              <FiZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={resetDesktopView}
              className="min-w-[44px] text-center text-[12px] font-bold text-[#3A2E2A]"
              title="Réinitialiser le zoom et la position"
            >
              {Math.round(desktopZoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setDesktopZoom((z) => Math.min(2.5, Math.round((z + 0.15) * 100) / 100))}
              className="flex size-6 items-center justify-center rounded-full text-[#3A2E2A] hover:bg-white"
              aria-label="Zoomer"
            >
              <FiZoomIn size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadExact}
            disabled={isExportingPdf}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-lw-primary bg-white px-3.5 text-[13px] font-bold text-lw-primary transition-colors hover:bg-lw-primary hover:text-white disabled:opacity-50"
          >
            <FiDownload className="size-3.5" aria-hidden />
            <span>{isExportingPdf ? "Export…" : "PDF"}</span>
          </button>

          <button
            type="button"
            onClick={handleAddToCartAndCheckout}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-lw-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-lw-primaryHover"
          >
            <FiShoppingBag className="size-3.5" aria-hidden />
            <span>Commander</span>
          </button>
        </div>
      </header>

      {/* ── MAIN WORKSPACE (LOCKED CENTER CANVAS + DESKTOP RIGHT SIDEBAR) ── */}
      <div className="flex flex-1 pt-[68px] lg:h-screen lg:overflow-hidden">
        {/* Center Locked Interactive Stage */}
        <main
          ref={stageRef}
          onMouseDown={handleStageMouseDown}
          className={`relative flex flex-1 flex-col items-center justify-start overflow-hidden px-4 pt-3 select-none lg:h-[calc(100vh-68px)] lg:pt-4 ${
            isPanningDesktop ? "cursor-grabbing" : "lg:cursor-grab"
          }`}
          style={{
            paddingBottom: `${mainPadding.bottom}px`,
          }}
        >
          {/* Floating Page Switcher Pill (Recto / Verso) + Rotate 90° */}
          <div className="relative z-30 mb-3 flex items-center gap-2 lg:mb-4">
            <div
              className="inline-flex items-center rounded-full border border-[#DFD4C9] bg-white p-1 shadow-sm"
              role="tablist"
              aria-label="Pages de l'invitation"
            >
              <button
                type="button"
                role="tab"
                aria-selected={currentCard === "front"}
                onClick={() => setCurrentCard("front")}
                className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors ${
                  currentCard === "front"
                    ? "bg-lw-primary text-white shadow-sm"
                    : "text-[#6E625C] hover:text-[#3A2E2A]"
                }`}
              >
                Page 1 · Recto
              </button>

              {hasBackPage ? (
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentCard === "back"}
                  onClick={() => setCurrentCard("back")}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors ${
                    currentCard === "back"
                      ? "bg-lw-primary text-white shadow-sm"
                      : "text-[#6E625C] hover:text-[#3A2E2A]"
                  }`}
                >
                  Page 2 · Verso
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setHasBackPage(true);
                    setCurrentCard("back");
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-bold text-lw-primary hover:bg-[#FCF6F7]"
                >
                  <FiPlus className="size-3.5" aria-hidden />
                  <span>Ajouter Verso</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleRotateCurrentPage}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[#DFD4C9] bg-white px-3.5 text-[12.5px] font-bold text-[#3A2E2A] shadow-sm transition-colors hover:border-lw-primary hover:text-lw-primary"
              title="Pivoter cette page de 90°"
            >
              <FiRotateCw className="size-3.5" aria-hidden />
              <span>{activeRotation ? `${activeRotation}°` : "Pivoter"}</span>
            </button>
          </div>

          {/* Interactive Invitation Canvas */}
          <div
            className="relative mx-auto"
            style={{
              width: canvasStyle.width,
              height: canvasStyle.height,
            }}
          >
            <div
              ref={wrapperRef}
              className="absolute inset-0 touch-none overflow-visible bg-transparent"
            >
              <div
                className="absolute inset-0"
                style={{
                  transform: `translate(${effectiveTranslateX}px, ${effectiveTranslateY}px) scale(${effectiveScale})`,
                  transition:
                    isInteracting || isPanningDesktop
                      ? "none"
                      : "transform 0.18s cubic-bezier(0.25, 1, 0.5, 1)",
                  transformOrigin: "center center",
                }}
              >
                <div
                  ref={contentContainerRef}
                  onClick={handleCanvasClick}
                  className="relative mx-auto h-full w-full"
                >
                  {/* Clickable peek of the other page preserving its true aspect ratio & rotation */}
                  {hasBackPage ? (
                    <button
                      type="button"
                      onClick={() => setCurrentCard((c) => (c === "front" ? "back" : "front"))}
                      title={
                        currentCard === "front"
                          ? "Passer à la page 2 (Verso)"
                          : "Revenir à la page 1 (Recto)"
                      }
                      className="absolute bottom-0 right-0 z-[5] translate-x-7 translate-y-5 overflow-hidden rounded-[4px] border border-[#DFD4C9] opacity-95 shadow-[0_10px_28px_rgba(62,53,49,0.16)] transition-transform duration-200 hover:translate-x-8 hover:translate-y-6"
                      style={{
                        width: `${peekCardDimensions.width}px`,
                        height: `${peekCardDimensions.height}px`,
                        backgroundColor: activePaperBg,
                      }}
                      aria-label={
                        currentCard === "front" ? "Afficher le verso" : "Afficher le recto"
                      }
                    >
                      {renderRotatedBgImage(otherCardBgImage, otherRotation, peekCardDimensions, false)}
                    </button>
                  ) : null}

                  {/* Active Page Surface */}
                  <div
                    onClick={handleCanvasClick}
                    className="relative z-10 h-full w-full overflow-hidden rounded-[3px] border border-[#E4D8CC] shadow-[0_14px_40px_rgba(62,53,49,0.18)]"
                    style={{
                      backgroundColor: activePaperBg,
                    }}
                  >
                    {renderRotatedBgImage(activeCardBgImage, activeRotation, canvasDimensions, false)}

                    {/* Unsafe zones (when defined on a model) */}
                    {(effectiveModel?.unsafeZones || []).map((zone) => (
                      <div
                        key={zone.id}
                        className={`hashed-background pointer-events-none absolute z-20 transition-opacity duration-300 ${
                          activeUnsafeZones.has(zone.id) ? "opacity-100" : "opacity-0"
                        }`}
                        style={{
                          left: `${zone.x}%`,
                          top: `${zone.y}%`,
                          width: `${zone.width}%`,
                          height: `${zone.height}%`,
                        }}
                      />
                    ))}

                    {/* Text Boxes on the active page */}
                    <div className="absolute inset-0 z-20" onClick={handleCanvasClick}>
                      {renderTextBoxes(currentCard)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="pointer-events-none fixed bottom-3 left-4 z-30 hidden rounded-full bg-white/85 px-3 py-1 text-[11.5px] text-[#766B65] shadow-sm backdrop-blur lg:block">
            Molette pour zoomer · Maintenir le clic pour déplacer la vue · Double-clic sur un texte
            pour éditer
          </p>
        </main>

        {/* ── DESKTOP RIGHT INSPECTOR PANEL (lg+) ── */}
        <aside className="hidden h-[calc(100vh-68px)] w-[360px] shrink-0 flex-col border-l border-[#EAE0D5] bg-white lg:flex">
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {selectedBox ? (
              /* ── TEXT INSPECTOR ── */
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#EAE0D5] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-lw-primary">
                      Édition texte · {currentCard === "front" ? "Recto" : "Verso"}
                    </p>
                    <h2 className="font-lora text-[19px] font-medium text-[#3A2E2A]">
                      Style &amp; contenu
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDuplicateText}
                      className="flex size-8 items-center justify-center rounded-full border border-[#E4D8CC] text-[#3A2E2A] hover:border-lw-primary hover:text-lw-primary"
                      title="Dupliquer"
                      aria-label="Dupliquer"
                    >
                      <FiCopy size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteText}
                      className="flex size-8 items-center justify-center rounded-full border border-[#E4D8CC] text-lw-primary hover:bg-[#FCF6F7]"
                      title="Supprimer"
                      aria-label="Supprimer"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Live Textarea with RTL/LTR support */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="lw-desktop-text"
                      className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]"
                    >
                      Texte
                    </label>
                    <div className="inline-flex rounded-full border border-[#E4D8CC] bg-[#FAF7F4] p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => updateTextStyle("direction", "ltr")}
                        className={`rounded-full px-2.5 py-0.5 transition-colors ${
                          (selectedBox.style?.direction || "ltr") === "ltr"
                            ? "bg-lw-primary text-white"
                            : "text-[#6E625C]"
                        }`}
                      >
                        LTR · FR
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTextStyle("direction", "rtl")}
                        className={`rounded-full px-2.5 py-0.5 transition-colors ${
                          selectedBox.style?.direction === "rtl"
                            ? "bg-lw-primary text-white"
                            : "text-[#6E625C]"
                        }`}
                      >
                        RTL · عربي
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="lw-desktop-text"
                    rows={3}
                    dir={selectedBox.style?.direction || "ltr"}
                    value={selectedBox.text}
                    onChange={(e) => handleUpdateText(selectedBox.id, e.target.value)}
                    style={{ fontFamily: selectedBox.style?.fontFamily || "inherit" }}
                    className="w-full resize-y rounded-[12px] border border-[#DFD4C9] bg-[#FAF7F4] px-3 py-2 text-[15px] text-[#3A2E2A] focus:border-lw-primary focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Font Selector with Latin / Arabic filter */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                      Police
                    </span>
                    <div className="flex gap-1">
                      {[
                        { id: "all", label: "Tout" },
                        { id: "fr", label: "FR" },
                        { id: "ar", label: "عربي" },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFontLangFilter(tab.id)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            fontLangFilter === tab.id
                              ? "bg-lw-primary text-white"
                              : "bg-[#F7F2EC] text-[#6E625C]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid max-h-[176px] grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                    {visibleDesktopFonts.map((font) => {
                      const active = selectedBox.style?.fontFamily === font.pdfName;
                      return (
                        <button
                          key={font.name}
                          type="button"
                          onClick={() => updateTextStyle("fontFamily", font.pdfName)}
                          style={{ fontFamily: font.pdfName }}
                          className={`truncate rounded-[10px] border px-2.5 py-2 text-center text-[13.5px] transition-colors ${
                            active
                              ? "border-lw-primary bg-[#FCF6F7] font-semibold text-lw-primary"
                              : "border-[#EAE0D5] bg-white text-[#3A2E2A] hover:border-[#C4A69C]"
                          }`}
                        >
                          {font.displayName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size & Line Height */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-[11.5px] font-bold uppercase text-[#766B65]">
                      <span>Taille</span>
                      <span className="text-[#3A2E2A]">{selectedBox.style?.fontSize || 16} px</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={56}
                      step={1}
                      value={selectedBox.style?.fontSize || 16}
                      onChange={(e) => updateTextStyle("fontSize", Number(e.target.value))}
                      className="mt-1.5 w-full accent-[#A1092B]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11.5px] font-bold uppercase text-[#766B65]">
                      <span>Interligne</span>
                      <span className="text-[#3A2E2A]">
                        {selectedBox.style?.lineHeight || 1.5}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.9}
                      max={2.8}
                      step={0.1}
                      value={selectedBox.style?.lineHeight || 1.5}
                      onChange={(e) => updateTextStyle("lineHeight", Number(e.target.value))}
                      className="mt-1.5 w-full accent-[#A1092B]"
                    />
                  </div>
                </div>

                {/* Alignment + Bold/Italic */}
                <div>
                  <span className="mb-1.5 block text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                    Alignement &amp; Style
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1">
                      {[
                        { id: "left", icon: FiAlignLeft, label: "Gauche" },
                        { id: "center", icon: FiAlignCenter, label: "Centré" },
                        { id: "right", icon: FiAlignRight, label: "Droite" },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = (selectedBox.style?.alignment || "center") === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateTextStyle("alignment", opt.id)}
                            aria-label={opt.label}
                            className={`flex size-9 items-center justify-center rounded-[8px] border transition-colors ${
                              active
                                ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                                : "border-[#EAE0D5] bg-white text-[#3A2E2A]"
                            }`}
                          >
                            <Icon size={16} />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => updateTextStyle("bold", !selectedBox.style?.bold)}
                        className={`flex size-9 items-center justify-center rounded-[8px] border font-serif text-[15px] font-bold ${
                          selectedBox.style?.bold
                            ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                            : "border-[#EAE0D5] bg-white text-[#3A2E2A]"
                        }`}
                        aria-label="Gras"
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTextStyle("italic", !selectedBox.style?.italic)}
                        className={`flex size-9 items-center justify-center rounded-[8px] border font-serif text-[15px] italic ${
                          selectedBox.style?.italic
                            ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                            : "border-[#EAE0D5] bg-white text-[#3A2E2A]"
                        }`}
                        aria-label="Italique"
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateTextStyle(
                            "textTransform",
                            selectedBox.style?.textTransform === "uppercase" ? "none" : "uppercase"
                          )
                        }
                        className={`flex h-9 items-center justify-center rounded-[8px] border px-2 text-[12px] font-bold ${
                          selectedBox.style?.textTransform === "uppercase"
                            ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                            : "border-[#EAE0D5] bg-white text-[#3A2E2A]"
                        }`}
                        aria-label="Majuscules"
                      >
                        AA
                      </button>
                    </div>
                  </div>
                </div>

                {/* Color Swatches + Custom Color */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                      Couleur
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[#766B65]">
                      <span>Perso</span>
                      <input
                        type="color"
                        value={selectedBox.style?.color || "#3A2E2A"}
                        onChange={(e) => updateTextStyle("color", e.target.value)}
                        className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateTextStyle("color", c)}
                        className={`size-7 rounded-full transition-transform ${
                          selectedBox.style?.color === c
                            ? "scale-110 ring-2 ring-lw-primary ring-offset-2"
                            : "hover:scale-105"
                        }`}
                        style={{
                          backgroundColor: c,
                          border: c === "#FFFFFF" ? "1px solid #C4BBB3" : "none",
                        }}
                        aria-label={c}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTextId(null)}
                  className="w-full rounded-full border border-[#E4D8CC] py-2 text-[13px] font-bold text-[#6E625C] hover:border-lw-primary hover:text-lw-primary"
                >
                  Terminer l&apos;édition du bloc
                </button>
              </div>
            ) : (
              /* ── DESIGN & ELEMENTS PANEL ── */
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-lw-primary">
                    Éléments · {currentCard === "front" ? "Page 1 (Recto)" : "Page 2 (Verso)"}
                  </p>
                  <h2 className="mt-0.5 font-lora text-[20px] font-medium text-[#3A2E2A]">
                    Composez votre carte
                  </h2>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddText}
                      className="flex items-center justify-center gap-1.5 rounded-[12px] bg-lw-primary px-3 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-lw-primaryHover"
                    >
                      <FiPlus className="size-4" aria-hidden />
                      <span>Texte FR</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddArabicText}
                      className="flex items-center justify-center gap-1.5 rounded-[12px] border-[1.5px] border-lw-primary bg-white px-3 py-3 text-[14px] font-bold text-lw-primary transition-colors hover:bg-lw-primary hover:text-white"
                      style={{ fontFamily: "'Amiri', serif" }}
                    >
                      <span>+ نص عربي</span>
                    </button>
                  </div>
                </div>

                {/* Quick Arabic wedding text presets */}
                <div>
                  <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                    Textes arabes rapides
                  </p>
                  <div className="space-y-1.5">
                    {ARABIC_QUICK_PHRASES.map((phrase) => (
                      <button
                        key={phrase.label}
                        type="button"
                        dir="rtl"
                        onClick={() =>
                          addTextBox({
                            initialText: phrase.label,
                            isArabic: true,
                            fontFamily: phrase.font,
                            fontSize: phrase.size,
                          })
                        }
                        style={{ fontFamily: phrase.font }}
                        className="block w-full truncate rounded-[10px] border border-[#EAE0D5] bg-[#FAF7F4] px-3 py-2 text-right text-[14px] text-[#3A2E2A] transition-colors hover:border-lw-primary hover:bg-[#FCF6F7]"
                      >
                        {phrase.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pages Toggle (1 page vs 2 pages) */}
                <div>
                  <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                    Nombre de pages
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setHasBackPage(false)}
                      className={`rounded-[10px] border py-2 text-[13px] font-bold transition-colors ${
                        !hasBackPage
                          ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                          : "border-[#EAE0D5] bg-white text-[#6E625C]"
                      }`}
                    >
                      1 page (Recto)
                    </button>
                    <button
                      type="button"
                      onClick={() => setHasBackPage(true)}
                      className={`rounded-[10px] border py-2 text-[13px] font-bold transition-colors ${
                        hasBackPage
                          ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                          : "border-[#EAE0D5] bg-white text-[#6E625C]"
                      }`}
                    >
                      2 pages (Recto / Verso)
                    </button>
                  </div>
                </div>

                {/* Format Picker */}
                <div>
                  <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                    Format d&apos;impression
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {CARD_FORMATS.map((fmt) => {
                      const active = fmt.id === selectedFormatId;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setSelectedFormatId(fmt.id)}
                          className={`rounded-[10px] border px-2.5 py-2 text-[12.5px] font-bold transition-colors ${
                            active
                              ? "border-lw-primary bg-[#FCF6F7] text-lw-primary"
                              : "border-[#EAE0D5] bg-white text-[#3A2E2A] hover:border-[#C4A69C]"
                          }`}
                        >
                          {fmt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Modèles vierges (mariage1..mariage5 Recto + Verso) */}
                <div>
                  <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#766B65]">
                    Modèles d&apos;invitation (Recto / Verso)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {rawModel?.modelImage || rawModel?.image ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectMariageModel({
                            id: "incoming",
                            front: rawModel.modelImage || rawModel.image,
                            back: rawModel.modelImagep2 || null,
                          })
                        }
                        className={`group overflow-hidden rounded-[10px] border text-left transition-all ${
                          selectedModelId === "incoming"
                            ? "border-lw-primary ring-2 ring-lw-primary/30"
                            : "border-[#EAE0D5] hover:border-[#C4A69C]"
                        }`}
                      >
                        <div className="aspect-[3/4] w-full overflow-hidden bg-[#FAF7F4]">
                          <img
                            src={rawModel.modelImage || rawModel.image}
                            alt={rawModel.name || "Modèle"}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <p className="truncate px-1.5 py-1 text-center text-[11px] font-bold text-[#3A2E2A]">
                          {rawModel.name || "Modèle"}
                        </p>
                      </button>
                    ) : null}

                    {MARIAGE_MODELS.map((m) => {
                      const active = selectedModelId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSelectMariageModel(m)}
                          className={`group overflow-hidden rounded-[10px] border text-left transition-all ${
                            active
                              ? "border-lw-primary ring-2 ring-lw-primary/30"
                              : "border-[#EAE0D5] hover:border-[#C4A69C]"
                          }`}
                        >
                          <div className="aspect-[3/4] w-full overflow-hidden bg-[#FAF7F4]">
                            <img
                              src={m.front}
                              alt={m.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <p className="truncate px-1.5 py-1 text-center text-[11px] font-bold text-[#3A2E2A]">
                            {m.name}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reset Current Page */}
                {textBoxes.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => updateCurrentCardTextBoxes([])}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E4D8CC] py-2 text-[12.5px] font-bold text-[#766B65] hover:border-lw-primary hover:text-lw-primary"
                  >
                    <FiRotateCcw className="size-3.5" aria-hidden />
                    <span>Vider cette page</span>
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ── MOBILE BOTTOM TOOLBAR (< lg) ── */}
      <div ref={mainMenuRef} className="fixed bottom-0 left-0 z-40 w-full lg:hidden">
        {selectedBox ? (
          <BottomMenu
            onDelete={handleDeleteText}
            setSelectedTextId={setSelectedTextId}
            fontSize={selectedBox.style?.fontSize || 16}
            setFontSize={(size) => updateTextStyle("fontSize", size)}
            lineHeight={selectedBox.style?.lineHeight || 1.5}
            setLineHeight={(line) => updateTextStyle("lineHeight", line)}
            alignment={selectedBox.style?.alignment || "center"}
            setAlignment={(val) => updateTextStyle("alignment", val)}
            fontFamily={selectedBox.style?.fontFamily}
            setFontFamily={(val) => updateTextStyle("fontFamily", val)}
            textColor={selectedBox.style?.color || "#3A2E2A"}
            setTextColor={(val) => updateTextStyle("color", val)}
            textTransform={selectedBox.style?.textTransform || "none"}
            setTextTransform={(val) => updateTextStyle("textTransform", val)}
            smallCaps={Boolean(selectedBox.style?.smallCaps)}
            setSmallCaps={(val) => updateTextStyle("smallCaps", val)}
          />
        ) : activeMobileTab === "design" ? (
          <ApparenceMenu
            model={rawModel}
            designOptions={mobileDesignOptions}
            onDesignChange={handleDesignChange}
            onTemplateChange={() => {}}
            onClose={() => setActiveMobileTab(null)}
          />
        ) : (
          <MainMenu
            onAddText={handleAddText}
            onAddArabicText={handleAddArabicText}
            onShowApparenceMenu={() => setActiveMobileTab("design")}
          />
        )}
      </div>
    </div>
  );
}

export default PersonalizeInvitationPage;
