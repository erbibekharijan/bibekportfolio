import React from 'react';

interface PlatinumButtonProps {
  label: string;
  onClick?: () => void;
  href?: string;
  className?: string;
}

export const PlatinumButton: React.FC<PlatinumButtonProps> = ({
  label,
  onClick,
  href,
  className = '',
}) => {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="reticle-corner reticle-corner-tl -top-1.5 -left-1.5 border-t border-l"
      />
      <span
        aria-hidden="true"
        className="reticle-corner reticle-corner-tr -top-1.5 -right-1.5 border-t border-r"
      />
      <span
        aria-hidden="true"
        className="reticle-corner reticle-corner-bl -bottom-1.5 -left-1.5 border-b border-l"
      />
      <span
        aria-hidden="true"
        className="reticle-corner reticle-corner-br -bottom-1.5 -right-1.5 border-b border-r"
      />
      <span className="relative z-10">{label}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
    </>
  );

  const sharedClasses = `group relative inline-flex items-center gap-3 px-6 py-3 text-sm font-semibold tracking-wide text-[#04060A] platinum-cta cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`;

  if (href) {
    return (
      <a href={href} onClick={onClick} className={sharedClasses}>
        {inner}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={sharedClasses}>
      {inner}
    </button>
  );
};
