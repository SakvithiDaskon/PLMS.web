import React from 'react';

export const MathBackground = () => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none">
      <div className="absolute top-24 -left-24 w-80 h-80 rounded-full bg-amber-300/15 blur-3xl animate-float-slow" />
      <div className="absolute top-1/2 -right-24 w-96 h-96 rounded-full bg-sky-400/15 blur-3xl animate-float-reverse" />

      {/* Subtle Black Coordinate Grid */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.04] text-black"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id="plms-math-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#plms-math-grid)" />
      </svg>

      {/* Animated Black Sine Curve */}
      <svg
        className="absolute top-[22%] left-0 w-full h-40 text-black/10 animate-float-slow"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M0,60 C150,10 300,110 450,60 C600,10 750,110 900,60 C1050,10 1150,90 1200,60"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="8 8"
        />
      </svg>

      {/* Floating Black Geometry Shapes */}
      <svg
        className="absolute top-[16%] right-[5%] w-24 h-24 text-black/15 animate-spin-very-slow"
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
      >
        <polygon points="50,10 90,85 10,85" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="50" cy="60" r="18" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
      </svg>

      <svg
        className="absolute bottom-[16%] left-[4%] w-28 h-28 text-black/15 animate-float-reverse"
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="2" />
        <line x1="12" y1="50" x2="88" y2="50" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="50" y1="12" x2="50" y2="88" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>

      {/* Floating Black Mathematics Formulas & Symbols across entire page */}
      <span className="absolute top-24 left-[5%] text-4xl sm:text-5xl font-serif font-bold text-black animate-drift-math">
        π
      </span>
      <span className="absolute top-[22%] left-[2%] text-lg sm:text-2xl font-mono font-bold text-black/15 animate-float-slow">
        a² + b² = c²
      </span>
      <span className="absolute top-[30%] right-[4%] text-lg sm:text-2xl font-mono font-bold text-black/15 animate-float-reverse">
        x = (-b ± √(b² - 4ac)) / 2a
      </span>
      <span className="absolute top-[42%] left-[6%] text-xl sm:text-2xl font-mono font-bold text-black/15 animate-float-reverse">
        sin²θ + cos²θ = 1
      </span>
      <span className="absolute top-[48%] right-[6%] text-5xl font-serif font-bold text-black animate-drift-math">
        ∑
      </span>
      <span className="absolute top-[58%] left-[3%] text-lg sm:text-xl font-mono font-bold text-black/15 animate-float-slow">
        (a + b)² = a² + 2ab + b²
      </span>
      <span className="absolute top-[64%] right-[5%] text-xl sm:text-2xl font-mono font-bold text-black/15 animate-float-reverse">
        y = mx + c
      </span>
      <span className="absolute bottom-36 left-[12%] text-2xl sm:text-3xl font-mono font-bold text-black/15 animate-float-slow">
        A = πr²
      </span>
      <span className="absolute bottom-24 right-[14%] text-4xl sm:text-5xl font-serif font-bold text-black animate-drift-math">
        θ
      </span>
      <span className="absolute bottom-14 left-[42%] text-4xl font-serif font-bold text-black/15 animate-float-slow">
        ∞
      </span>
      <span className="absolute top-[14%] left-[44%] text-3xl font-serif font-bold text-black/15 animate-float-reverse">
        Δ
      </span>
      <span className="absolute bottom-[32%] right-[24%] text-xl sm:text-2xl font-mono font-bold text-black/15 animate-float-slow">
        V = ⅓πr²h
      </span>
    </div>
  );
};

export default MathBackground;
