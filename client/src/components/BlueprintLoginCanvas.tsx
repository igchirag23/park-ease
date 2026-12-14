import React, { useEffect, useRef, useState } from 'react';

interface BlueprintLoginCanvasProps {
  children: React.ReactNode;
}

const CELL_SIZE = 48;

export function BlueprintLoginCanvas({ children }: BlueprintLoginCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setMouse({ x, y, active: true });

      const nx = (x / rect.width - 0.5) * 14;
      const ny = (y / rect.height - 0.5) * 14;
      setParallax({ x: nx, y: ny });
    };

    const handleLeave = () => {
      setMouse((m) => ({ ...m, active: false }));
      setParallax({ x: 0, y: 0 });
    };

    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);
    return () => {
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  const snappedX = Math.floor(mouse.x / CELL_SIZE) * CELL_SIZE;
  const snappedY = Math.floor(mouse.y / CELL_SIZE) * CELL_SIZE;

  return (
    <div
      ref={containerRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#060d1b] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8"
    >
      {/* Blueprint Architectural Grid Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-transform duration-200 ease-out"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(56, 189, 248, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(56, 189, 248, 0.08) 1px, transparent 1px)
          `,
          backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`,
          transform: `translate3d(${-parallax.x * 0.45}px, ${-parallax.y * 0.45}px, 0)`,
        }}
      />

      {/* Cursor-Reactive Radial Glow */}
      {mouse.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(360px circle at ${mouse.x}px ${mouse.y}px, rgba(37, 99, 235, 0.24), rgba(14, 165, 233, 0.08) 45%, transparent 75%)`,
          }}
        />
      )}

      {/* Snapped Blueprint Cell Highlight */}
      {mouse.active && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute border border-cyan-400/60 bg-cyan-400/12 shadow-[0_0_24px_rgba(34,211,238,0.28)] transition-all duration-75"
            style={{
              left: snappedX,
              top: snappedY,
              width: CELL_SIZE,
              height: CELL_SIZE,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute text-[9px] font-mono text-cyan-300/75 select-none"
            style={{
              left: snappedX + 4,
              top: snappedY + CELL_SIZE + 3,
            }}
          >
            [{Math.floor(snappedX / CELL_SIZE)},{Math.floor(snappedY / CELL_SIZE)}]
          </div>
        </>
      )}

      {/* Corner Blueprint Technical Markers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-5 left-5 hidden sm:flex items-center gap-2 font-mono text-[11px] text-cyan-400/60"
      >
        <span className="h-2 w-2 rounded-full bg-cyan-400/70 animate-pulse" />
        <span>PARKEASE // BLUEPRINT-GRID v2.0 • DECK B1–B2</span>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 right-5 hidden sm:block font-mono text-[11px] text-slate-500"
      >
        SCALE 1:100 &bull; CAD TELEMETRY CANVAS
      </div>

      {/* Subtle Foreground Parallax Content Wrapper */}
      <div
        className="relative z-10 transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${parallax.x * 0.25}px, ${parallax.y * 0.25}px, 0)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
