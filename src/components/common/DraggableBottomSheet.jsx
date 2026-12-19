import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { triggerHaptic } from '../../utils/haptics';

/**
 * DraggableBottomSheet — Modal Bottom Sheet arrastrable y expandible estilo Instagram / Facebook.
 *
 * Comportamiento en móvil (< 640px):
 *  - Arrastre real 1:1 siguiendo el dedo con `touch-action: none` en la barra superior (sin conflicto con scroll).
 *  - Dos alturas seguras (snap points):
 *      * Normal: hasta ~76dvh (autoajustable al contenido).
 *      * Expandido: 88dvh respetando `env(safe-area-inset-top)` (nunca se sube sobre la barra de estado / notch).
 *  - Deslizar hacia abajo: si está expandido y el gesto es moderado, baja a altura normal;
 *    si es un deslizamiento rápido o desde altura normal, desliza fuera de pantalla y cierra.
 *  - Deslizar hacia arriba (si `expandable`): expande suavemente a 88dvh.
 *  - Siempre incluye botón táctil de cierre (×) opcional en la barra, cierre tocando el fondo y tecla Escape.
 *
 * Comportamiento en escritorio (>= 640px):
 *  - Modal centrado clásico (`rounded-3xl`, `max-h-[88vh]`), sin gestos de arrastre.
 */
const DraggableBottomSheet = ({
  isOpen = true,
  onClose,
  expandable = true,
  initialExpanded = false,
  dismissible = true,
  maxWidth = 'max-w-2xl',
  zIndex = 'z-[9999]',
  mobileOnly = false,
  showHandleClose = false,
  className = '',
  sheetClassName = '',
  children,
}) => {
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const pointerRef = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    lastY: 0,
    startTime: 0,
    lastTime: 0,
    velocity: 0,
  });

  // Reset al abrir
  useEffect(() => {
    if (isOpen) {
      setIsExpanded(initialExpanded);
      setDragY(0);
      setIsDragging(false);
      setIsClosing(false);
    }
  }, [isOpen, initialExpanded]);

  // Bloquear scroll del fondo y escuchar tecla Escape
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && dismissible) {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, dismissible]);

  const animateClose = useCallback(() => {
    if (isClosing || !dismissible) return;
    triggerHaptic(12);
    setIsClosing(true);
    setIsDragging(false);
    setDragY(window.innerHeight || 800);
    setTimeout(() => {
      onClose?.();
    }, 200);
  }, [isClosing, onClose, dismissible]);

  const handlePointerDown = (e) => {
    // Solo activar gestos en vista móvil (< 640px) y botón primario / toque
    if (window.innerWidth >= 640) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // No capturar si se tocó el botón explícito de cerrar dentro del handle
    if (e.target.closest('[data-sheet-close-btn="true"]')) return;

    const now = performance.now();
    pointerRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      startTime: now,
      lastTime: now,
      velocity: 0,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignorar si el navegador no soporta pointer capture
    }

    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const state = pointerRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(now - state.lastTime, 1);
    const dySinceLast = e.clientY - state.lastY;
    state.velocity = dySinceLast / dt; // px/ms (>0 hacia abajo, <0 hacia arriba)
    state.lastY = e.clientY;
    state.lastTime = now;

    const rawDelta = e.clientY - state.startY;

    if (rawDelta >= 0) {
      // Arrastrando hacia abajo: seguimiento 1:1 si es cerrable o si está expandido; resistencia si no
      const canMoveDown = dismissible || (expandable && isExpanded);
      setDragY(canMoveDown ? rawDelta : Math.min(40, rawDelta * 0.2));
    } else {
      // Arrastrando hacia arriba: resistencia elástica controlada (nunca se sale por arriba)
      const resistance = expandable && !isExpanded ? 0.35 : 0.14;
      const maxUp = expandable && !isExpanded ? -68 : -20;
      setDragY(Math.max(maxUp, rawDelta * resistance));
    }
  };

  const finishDrag = (e) => {
    const state = pointerRef.current;
    if (!state.active) return;

    try {
      if (e?.currentTarget && state.pointerId !== null) {
        e.currentTarget.releasePointerCapture(state.pointerId);
      }
    } catch {
      // Ignorar
    }

    const totalDelta = (e?.clientY ?? state.lastY) - state.startY;
    const elapsed = performance.now() - state.startTime;
    const velocity = state.velocity;

    state.active = false;
    state.pointerId = null;
    setIsDragging(false);

    // 1. Tap corto en la píldora: alternar altura normal <-> expandida (si es expandible)
    if (Math.abs(totalDelta) < 8 && elapsed < 260) {
      setDragY(0);
      if (expandable) {
        triggerHaptic(8);
        setIsExpanded((prev) => !prev);
      }
      return;
    }

    // 2. Arrastre hacia abajo
    if (totalDelta > 0) {
      const isFastSwipeDown = velocity > 0.45 && totalDelta > 35;
      const isDeepDrag = totalDelta > 180;
      const isModerateDrag = totalDelta > 80;

      if (isFastSwipeDown || isDeepDrag) {
        if (dismissible) {
          animateClose();
          return;
        }
        if (expandable && isExpanded) {
          triggerHaptic(8);
          setIsExpanded(false);
        }
        setDragY(0);
        return;
      }

      if (isModerateDrag) {
        if (expandable && isExpanded) {
          // Igual que Instagram/Facebook: primero baja al punto medio antes de cerrar
          triggerHaptic(8);
          setIsExpanded(false);
          setDragY(0);
        } else if (dismissible) {
          animateClose();
        } else {
          setDragY(0);
        }
        return;
      }

      // Gesto corto: rebota suavemente a su posición actual
      setDragY(0);
      return;
    }

    // 3. Arrastre hacia arriba (expandir si está habilitado)
    if (expandable && !isExpanded && (totalDelta < -50 || (velocity < -0.4 && totalDelta < -22))) {
      triggerHaptic(10);
      setIsExpanded(true);
    }

    setDragY(0);
  };

  if (!isOpen) return null;

  // Opacidad dinámica del fondo mientras se arrastra hacia abajo
  const backdropOpacity = isClosing
    ? 0
    : dragY > 0
      ? Math.max(0.15, 1 - dragY / 420)
      : 1;

  // Alturas seguras en móvil (nunca invade el notch ni la barra superior)
  const mobileHeightClass = expandable
    ? isExpanded
      ? 'h-[88dvh] max-h-[calc(92dvh-env(safe-area-inset-top,0px))] sm:h-auto sm:max-h-[88vh]'
      : 'max-h-[76dvh] sm:max-h-[88vh]'
    : 'max-h-[82dvh] sm:max-h-[88vh]';

  // Indicador visual sutil durante el arrastre
  const dragHintText = isDragging
    ? dragY > 80
      ? isExpanded && expandable && dragY <= 180
        ? 'Suelta para reducir'
        : 'Suelta para cerrar'
      : dragY < -35 && expandable && !isExpanded
        ? 'Suelta para expandir'
        : 'Desliza hacia abajo para cerrar'
    : expandable
      ? isExpanded
        ? 'Desliza para bajar'
        : 'Desliza arriba o abajo'
      : 'Desliza hacia abajo para cerrar';

  return createPortal(
    <div
      className={`${mobileOnly ? 'sm:hidden' : ''} fixed inset-0 ${zIndex} flex items-end sm:items-center justify-center p-0 sm:p-4`}
      style={{
        backgroundColor: `rgba(0, 0, 0, ${0.65 * backdropOpacity})`,
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        transition: isDragging ? 'none' : 'background-color 200ms ease-out',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && dismissible) {
          animateClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: dragY !== 0 ? `translate3d(0, ${dragY}px, 0)` : 'translate3d(0, 0, 0)',
          transition: isDragging
            ? 'none'
            : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), max-height 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: isDragging ? 'transform' : 'auto',
        }}
        className={`w-full ${maxWidth} ${mobileHeightClass} bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-gray-200/80 dark:border-gray-700/80 flex flex-col overflow-hidden ${className} ${sheetClassName}`}
      >
        {/* Barra de arrastre nativa móvil (touch-action: none para que el navegador no robe el gesto) */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="sm:hidden relative w-full pt-3 pb-2.5 px-4 flex flex-col items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing flex-shrink-0 bg-inherit"
        >
          <div
            className={`h-1.5 rounded-full transition-all duration-200 ${
              isDragging
                ? dragY > 80
                  ? 'w-14 bg-rose-400 dark:bg-rose-500'
                  : 'w-16 bg-primary dark:bg-blue-400'
                : isExpanded
                  ? 'w-14 bg-primary/80 dark:bg-blue-400'
                  : 'w-12 bg-gray-300 dark:bg-gray-600'
            }`}
          />
          <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 mt-1 leading-none">
            {dragHintText}
          </span>

          {showHandleClose && (
            <button
              type="button"
              data-sheet-close-btn="true"
              onClick={animateClose}
              aria-label="Cerrar ventana"
              className="absolute right-3 top-2.5 w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-300 active:scale-90 transition-transform"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          )}
        </div>

        {/* Contenido del modal (cabecera, cuerpo scrollable, pie con safe-area) */}
        {children}
      </div>
    </div>,
    document.body
  );
};

export default DraggableBottomSheet;
