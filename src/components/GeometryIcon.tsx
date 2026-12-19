import React from 'react';

interface GeometryIconProps {
  geometryId: string;
  size?: 'md' | 'sm';
  className?: string;
}

/**
 * Compact abstracted 3D-inspired SVG pictograms (34x26 px) for VSEPR geometries.
 * Designed for instant visual recognition in Level 1 (SEK-1 NAWI) and subtle support in Level 2.
 */
export const GeometryIcon: React.FC<GeometryIconProps> = ({
  geometryId,
  size = 'md',
  className = '',
}) => {
  const dims = size === 'sm' ? 'w-[28px] h-[22px]' : 'w-[34px] h-[26px]';

  const bondCls = 'stroke-slate-500 dark:stroke-slate-400';
  const centerCls = 'fill-teal-600 dark:fill-teal-400';
  const ligCls = 'fill-slate-700 dark:fill-slate-200';
  const faintCls = 'stroke-slate-300 dark:stroke-slate-600';

  const renderShape = () => {
    switch (geometryId) {
      case 'linear':
        return (
          <>
            <line x1="6" y1="13" x2="28" y2="13" className={bondCls} strokeWidth="2" strokeLinecap="round" />
            <circle cx="6" cy="13" r="2.6" className={ligCls} />
            <circle cx="28" cy="13" r="2.6" className={ligCls} />
            <circle cx="17" cy="13" r="3.4" className={centerCls} />
          </>
        );

      case 'bent':
        return (
          <>
            <line x1="17" y1="7.5" x2="7.5" y2="19.5" className={bondCls} strokeWidth="2" strokeLinecap="round" />
            <line x1="17" y1="7.5" x2="26.5" y2="19.5" className={bondCls} strokeWidth="2" strokeLinecap="round" />
            <circle cx="7.5" cy="19.5" r="2.6" className={ligCls} />
            <circle cx="26.5" cy="19.5" r="2.6" className={ligCls} />
            <circle cx="17" cy="7.5" r="3.4" className={centerCls} />
          </>
        );

      case 'trigonal_planar':
        return (
          <>
            {/* Subtle flat triangle hint */}
            <polygon
              points="17,4.5 7.5,20.5 26.5,20.5"
              fill="none"
              className={faintCls}
              strokeWidth="0.9"
              strokeDasharray="2 1.8"
            />
            <line x1="17" y1="14" x2="17" y2="4.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="17" y1="14" x2="7.5" y2="20.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="17" y1="14" x2="26.5" y2="20.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="17" cy="4.5" r="2.4" className={ligCls} />
            <circle cx="7.5" cy="20.5" r="2.4" className={ligCls} />
            <circle cx="26.5" cy="20.5" r="2.4" className={ligCls} />
            <circle cx="17" cy="14" r="3.2" className={centerCls} />
          </>
        );

      case 'tetrahedral':
        return (
          <>
            {/* Back dashed bond */}
            <line
              x1="17"
              y1="13"
              x2="26"
              y2="16.2"
              className={bondCls}
              strokeWidth="1.5"
              strokeDasharray="2 1.8"
              strokeLinecap="round"
            />
            {/* Top and left in-plane bonds */}
            <line x1="17" y1="13" x2="17" y2="4" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="17" y1="13" x2="7.5" y2="18.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            {/* Front wedge bond */}
            <polygon points="16.4,13.6 17.6,12.6 23.6,21.4 20.4,22.4" className="fill-slate-600 dark:fill-slate-300" />
            <circle cx="26" cy="16.2" r="2.0" className="fill-slate-400 dark:fill-slate-500" />
            <circle cx="17" cy="4" r="2.3" className={ligCls} />
            <circle cx="7.5" cy="18.5" r="2.3" className={ligCls} />
            <circle cx="22.2" cy="21.8" r="2.6" className={ligCls} />
            <circle cx="17" cy="13" r="3.2" className={centerCls} />
          </>
        );

      case 'trigonal_pyramidal':
        return (
          <>
            {/* Subtle dashed triangular base */}
            <polygon
              points="7.5,19.5 26.5,19.5 19.5,22.5"
              fill="none"
              className={faintCls}
              strokeWidth="1"
              strokeDasharray="2 1.6"
            />
            {/* 3 legs down from elevated apex */}
            <line x1="17" y1="8" x2="7.5" y2="19.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="17" y1="8" x2="26.5" y2="19.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="17" y1="8" x2="19.5" y2="22.2" className={bondCls} strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="7.5" cy="19.5" r="2.3" className={ligCls} />
            <circle cx="26.5" cy="19.5" r="2.3" className={ligCls} />
            <circle cx="19.5" cy="22.2" r="2.5" className={ligCls} />
            <circle cx="17" cy="8" r="3.4" className={centerCls} />
          </>
        );

      case 'trigonal_bipyramidal':
        return (
          <>
            <line x1="17" y1="3.5" x2="17" y2="22.5" className={bondCls} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="17" y1="13" x2="7" y2="13" className={bondCls} strokeWidth="1.7" strokeLinecap="round" />
            <line x1="17" y1="13" x2="26.5" y2="10.5" className={bondCls} strokeWidth="1.5" strokeDasharray="2 1.5" />
            <line x1="17" y1="13" x2="25.5" y2="16.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="17" cy="3.5" r="2.2" className={ligCls} />
            <circle cx="17" cy="22.5" r="2.2" className={ligCls} />
            <circle cx="7" cy="13" r="2.2" className={ligCls} />
            <circle cx="26.5" cy="10.5" r="1.9" className="fill-slate-400" />
            <circle cx="25.5" cy="16.5" r="2.3" className={ligCls} />
            <circle cx="17" cy="13" r="3.0" className={centerCls} />
          </>
        );

      case 'seesaw':
        return (
          <>
            <line x1="17" y1="4" x2="17" y2="22" className={bondCls} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="17" y1="13" x2="8.5" y2="16.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="17" y1="13" x2="9.5" y2="9.5" className={bondCls} strokeWidth="1.5" strokeDasharray="2 1.5" />
            <circle cx="17" cy="4" r="2.2" className={ligCls} />
            <circle cx="17" cy="22" r="2.2" className={ligCls} />
            <circle cx="8.5" cy="16.5" r="2.3" className={ligCls} />
            <circle cx="9.5" cy="9.5" r="1.9" className="fill-slate-400" />
            <circle cx="17" cy="13" r="3.1" className={centerCls} />
          </>
        );

      case 't_shaped':
        return (
          <>
            <line x1="19" y1="4.5" x2="19" y2="21.5" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="19" y1="13" x2="8" y2="13" className={bondCls} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="19" cy="4.5" r="2.3" className={ligCls} />
            <circle cx="19" cy="21.5" r="2.3" className={ligCls} />
            <circle cx="8" cy="13" r="2.3" className={ligCls} />
            <circle cx="19" cy="13" r="3.1" className={centerCls} />
          </>
        );

      case 'octahedral':
        return (
          <>
            <polygon points="8,13 15,9.5 26,13 19,16.5" fill="none" className={faintCls} strokeWidth="0.9" />
            <line x1="17" y1="3.5" x2="17" y2="22.5" className={bondCls} strokeWidth="1.7" strokeLinecap="round" />
            <line x1="8" y1="13" x2="26" y2="13" className={bondCls} strokeWidth="1.7" strokeLinecap="round" />
            <line x1="15" y1="9.5" x2="19" y2="16.5" className={bondCls} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="17" cy="3.5" r="2.1" className={ligCls} />
            <circle cx="17" cy="22.5" r="2.1" className={ligCls} />
            <circle cx="8" cy="13" r="2.1" className={ligCls} />
            <circle cx="26" cy="13" r="2.1" className={ligCls} />
            <circle cx="17" cy="13" r="2.9" className={centerCls} />
          </>
        );

      case 'square_pyramidal':
        return (
          <>
            <polygon points="7.5,17.5 14.5,14 26.5,17.5 19.5,21" fill="none" className={faintCls} strokeWidth="1" />
            <line x1="17" y1="16" x2="17" y2="5" className={bondCls} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="17" y1="16" x2="7.5" y2="17.5" className={bondCls} strokeWidth="1.7" />
            <line x1="17" y1="16" x2="26.5" y2="17.5" className={bondCls} strokeWidth="1.7" />
            <line x1="17" y1="16" x2="19.5" y2="21" className={bondCls} strokeWidth="1.7" />
            <circle cx="17" cy="5" r="2.2" className={ligCls} />
            <circle cx="7.5" cy="17.5" r="2.1" className={ligCls} />
            <circle cx="26.5" cy="17.5" r="2.1" className={ligCls} />
            <circle cx="19.5" cy="21" r="2.1" className={ligCls} />
            <circle cx="17" cy="16" r="3.0" className={centerCls} />
          </>
        );

      case 'square_planar':
        return (
          <>
            <polygon points="7.5,13 15.5,7.5 26.5,13 18.5,18.5" fill="none" className={faintCls} strokeWidth="1" />
            <line x1="7.5" y1="13" x2="26.5" y2="13" className={bondCls} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="15.5" y1="7.5" x2="18.5" y2="18.5" className={bondCls} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="7.5" cy="13" r="2.2" className={ligCls} />
            <circle cx="26.5" cy="13" r="2.2" className={ligCls} />
            <circle cx="15.5" cy="7.5" r="2.1" className={ligCls} />
            <circle cx="18.5" cy="18.5" r="2.3" className={ligCls} />
            <circle cx="17" cy="13" r="3.0" className={centerCls} />
          </>
        );

      default:
        return <circle cx="17" cy="13" r="4" className={centerCls} />;
    }
  };

  return (
    <svg
      viewBox="0 0 34 26"
      className={`${dims} shrink-0 ${className}`}
      aria-hidden="true"
    >
      {renderShape()}
    </svg>
  );
};
