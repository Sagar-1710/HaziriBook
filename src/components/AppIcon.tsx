import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'hardhat'
  | 'home'
  | 'attendance'
  | 'workers'
  | 'reports'
  | 'settings'
  | 'calendar'
  | 'search'
  | 'advance'
  | 'payment'
  | 'site'
  | 'phone'
  | 'globe'
  | 'palette'
  | 'lock'
  | 'bell'
  | 'bellOff'
  | 'cloud'
  | 'data'
  | 'info'
  | 'alert'
  | 'empty'
  | 'check'
  | 'chevronLeft'
  | 'chevronRight'
  | 'backspace';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  accent?: string;
  filled?: boolean;
};

/**
 * Custom vector icon set built for HaziriBook's Site Amber & Charcoal aesthetic.
 * Replaces system emojis with consistent geometric linework and a bespoke hard-hat mark.
 */
export function AppIcon({
  name,
  size = 22,
  color = '#18191C',
  accent = '#FAC004',
  filled = false,
}: Props) {
  const sw = 1.9;
  const common = {
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {renderIcon(name, { color, accent, filled, common, sw })}
    </Svg>
  );
}

function renderIcon(
  name: IconName,
  {
    color,
    accent,
    filled,
    common,
    sw,
  }: {
    color: string;
    accent: string;
    filled: boolean;
    common: {
      stroke: string;
      strokeWidth: number;
      strokeLinecap: 'round';
      strokeLinejoin: 'round';
      fill: 'none';
    };
    sw: number;
  }
) {
  switch (name) {
    case 'hardhat':
      return (
        <>
          <Path
            d="M4 15v-1a8 8 0 0 1 16 0v1"
            fill={accent}
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path d="M10 6.3V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.8" {...common} />
          <Path d="M2.5 15h19a1.5 1.5 0 0 1 0 3h-19a1.5 1.5 0 0 1 0-3Z" fill={color} />
          <Path d="M9.5 10.2v3.3M14.5 10.2v3.3M9.5 11.8h5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </>
      );

    case 'home':
      return (
        <>
          <Path
            d="M3.5 10.5 12 3.5l8.5 7v8.8a1.2 1.2 0 0 1-1.2 1.2H4.7a1.2 1.2 0 0 1-1.2-1.2v-8.8Z"
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={filled ? accent : 'none'}
          />
          <Path d="M9.5 20.5v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6" {...common} />
        </>
      );

    case 'attendance':
      return (
        <>
          <Rect
            x="4.5"
            y="4.5"
            width="15"
            height="16"
            rx="2.5"
            stroke={color}
            strokeWidth={sw}
            fill={filled ? accent : 'none'}
          />
          <Path d="M9 3v3M15 3v3" {...common} />
          <Polyline points="8.5 13 11 15.5 15.8 10.5" {...common} />
        </>
      );

    case 'workers':
      return (
        <>
          <Path
            d="M6 10a6 6 0 0 1 12 0"
            fill={filled ? accent : 'none'}
            stroke={color}
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <Path d="M4.5 10.5h15" {...common} />
          <Path d="M8.5 10.5v1.5a3.5 3.5 0 0 0 7 0v-1.5" {...common} />
          <Path d="M5 20.5a7 7 0 0 1 14 0" {...common} />
        </>
      );

    case 'reports':
      return (
        <>
          <Rect
            x="4.5"
            y="3.5"
            width="15"
            height="17"
            rx="2.5"
            stroke={color}
            strokeWidth={sw}
            fill={filled ? accent : 'none'}
          />
          <Line x1="8.5" y1="16.5" x2="8.5" y2="12.5" {...common} />
          <Line x1="12" y1="16.5" x2="12" y2="9.5" {...common} />
          <Line x1="15.5" y1="16.5" x2="15.5" y2="13.5" {...common} />
        </>
      );

    case 'settings':
      return (
        <>
          <Path
            d="M12 3.2 14 4.4l2.3-.2 1 2.1 2.1 1-.2 2.3 1.2 2-1.2 2 .2 2.3-2.1 1-1 2.1-2.3-.2-2 1.2-2-1.2-2.3.2-1-2.1-2.1-1 .2-2.3-1.2-2 1.2-2-.2-2.3 2.1-1 1-2.1 2.3.2L12 3.2Z"
            stroke={color}
            strokeWidth={1.7}
            strokeLinejoin="round"
            fill={filled ? accent : 'none'}
          />
          <Circle cx="12" cy="12" r="2.8" stroke={color} strokeWidth={sw} fill="none" />
        </>
      );

    case 'calendar':
      return (
        <>
          <Rect x="3.5" y="5" width="17" height="15.5" rx="2.5" {...common} />
          <Line x1="3.5" y1="9.8" x2="20.5" y2="9.8" {...common} />
          <Line x1="8" y1="3" x2="8" y2="6.5" {...common} />
          <Line x1="16" y1="3" x2="16" y2="6.5" {...common} />
          <Circle cx="8.5" cy="14" r="1" fill={accent} />
          <Circle cx="12" cy="14" r="1" fill={color} />
          <Circle cx="15.5" cy="14" r="1" fill={color} />
        </>
      );

    case 'search':
      return (
        <>
          <Circle cx="11" cy="11" r="6.5" {...common} />
          <Line x1="16" y1="16" x2="20.5" y2="20.5" {...common} />
        </>
      );

    case 'advance':
      return (
        <>
          <Rect x="3" y="6.5" width="18" height="11" rx="2.5" {...common} />
          <Circle cx="12" cy="12" r="2.4" fill={accent} stroke={color} strokeWidth={1.6} />
          <Path d="M16.5 4.5 19.5 4.5 19.5 7.5" {...common} />
          <Line x1="14.5" y1="9.5" x2="19.5" y2="4.5" {...common} />
        </>
      );

    case 'payment':
      return (
        <>
          <Rect x="3" y="6" width="18" height="12" rx="2.5" {...common} />
          <Circle cx="12" cy="12" r="2.6" fill={accent} stroke={color} strokeWidth={1.6} />
          <Line x1="6.5" y1="9.5" x2="6.5" y2="14.5" {...common} />
          <Line x1="17.5" y1="9.5" x2="17.5" y2="14.5" {...common} />
        </>
      );

    case 'site':
      return (
        <>
          <Path
            d="M12 21s6.5-5.6 6.5-10.8a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z"
            {...common}
          />
          <Circle cx="12" cy="10.2" r="2.4" fill={accent} stroke={color} strokeWidth={1.6} />
        </>
      );

    case 'phone':
      return (
        <Path
          d="M6.6 4.2h2.8l1.3 3.7-1.9 1.5a12.4 12.4 0 0 0 5.8 5.8l1.5-1.9 3.7 1.3v2.8a1.8 1.8 0 0 1-1.9 1.8A14.5 14.5 0 0 1 4.8 6.1 1.8 1.8 0 0 1 6.6 4.2Z"
          {...common}
        />
      );

    case 'globe':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Path d="M12 3.5c-2.5 2.5-2.5 14.5 0 17M12 3.5c2.5 2.5 2.5 14.5 0 17" {...common} />
          <Line x1="4" y1="9.5" x2="20" y2="9.5" {...common} />
          <Line x1="4" y1="14.5" x2="20" y2="14.5" {...common} />
        </>
      );

    case 'palette':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Path d="M12 3.5a8.5 8.5 0 0 1 0 17V3.5Z" fill={accent} stroke={color} strokeWidth={1.5} />
        </>
      );

    case 'lock':
      return (
        <>
          <Rect x="5" y="10.5" width="14" height="10" rx="2.5" {...common} />
          <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" {...common} />
          <Circle cx="12" cy="15.5" r="1.4" fill={accent} stroke={color} strokeWidth={1.2} />
        </>
      );

    case 'bell':
      return (
        <>
          <Path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5l1.5-2Z" {...common} />
          <Path d="M10 18.5a2 2 0 0 0 4 0" {...common} />
        </>
      );

    case 'bellOff':
      return (
        <>
          <Path d="M7.5 16.5V11a4.8 4.8 0 0 1 8.5-3M17.5 12v4.5l1.5 2H5l1.5-2" {...common} />
          <Path d="M10 18.5a2 2 0 0 0 4 0" {...common} />
          <Line x1="4" y1="4" x2="20" y2="20" {...common} />
        </>
      );

    case 'cloud':
      return (
        <>
          <Path
            d="M7 18.5h10.2a3.8 3.8 0 0 0 .5-7.6A5.2 5.2 0 0 0 7.6 9.5a4 4 0 0 0-.6 9Z"
            {...common}
          />
          <Path d="M12 15.5v-4.5M10 12.8l2-2 2 2" {...common} />
        </>
      );

    case 'data':
      return (
        <>
          <Rect x="4.5" y="4.5" width="15" height="5" rx="1.8" {...common} />
          <Rect x="4.5" y="11" width="15" height="5" rx="1.8" {...common} />
          <Path d="M4.5 18.5h15" {...common} />
          <Circle cx="8" cy="7" r="0.9" fill={accent} />
          <Circle cx="8" cy="13.5" r="0.9" fill={accent} />
        </>
      );

    case 'info':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Line x1="12" y1="11" x2="12" y2="16" {...common} />
          <Circle cx="12" cy="8" r="1" fill={accent} />
        </>
      );

    case 'alert':
      return (
        <>
          <Path d="M12 3.8 20.5 19H3.5L12 3.8Z" {...common} />
          <Line x1="12" y1="10" x2="12" y2="14" {...common} />
          <Circle cx="12" cy="16.6" r="0.9" fill={color} />
        </>
      );

    case 'empty':
      return (
        <>
          <Path d="M4.5 13.5 6.5 5.5h11l2 8v5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-5Z" {...common} />
          <Path d="M4.5 13.5h4.2l1.3 2h4l1.3-2h4.2" {...common} />
        </>
      );

    case 'check':
      return <Polyline points="5 12.5 9.8 17 19 7.5" {...common} />;

    case 'chevronLeft':
      return <Polyline points="15 5.5 8.5 12 15 18.5" {...common} />;

    case 'chevronRight':
      return <Polyline points="9 5.5 15.5 12 9 18.5" {...common} />;

    case 'backspace':
      return (
        <>
          <Path d="M9 6h10.5A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5.5-6L9 6Z" {...common} />
          <Line x1="12.5" y1="9.5" x2="16.5" y2="14.5" {...common} />
          <Line x1="16.5" y1="9.5" x2="12.5" y2="14.5" {...common} />
        </>
      );
  }
}
