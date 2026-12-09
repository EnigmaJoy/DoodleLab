// components/RadialMenuIcons.tsx

const common = {
  width:            24,
  height:           24,
  viewBox:          '0 0 24 24',
  fill:             'none',
  stroke:           'currentColor',
  strokeWidth:      1.5,
  strokeLinecap:    'round'  as const,
  strokeLinejoin:   'round'  as const,
  'aria-hidden':    true     as const,
}

export function OggiIcon() {
  return (
    <svg {...common}>
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M19.07 4.93l-1.41 1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
    </svg>
  )
}

export function CalendarioIcon() {
  return (
    <svg {...common}>
      <path d="M8 2v3m8-3v3M3 8h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm4 11h2m2 0h2" />
    </svg>
  )
}

export function LavagnaIcon() {
  return (
    <svg {...common}>
      <path d="M2 3h20v13H2V3zm10 13v5m-4 0h8M7 8h10M7 11h6" />
    </svg>
  )
}

export function InboxIcon() {
  return (
    <svg {...common}>
      <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 9h5l2 3h2l2-3h5" />
    </svg>
  )
}

export function QuadernoIcon() {
  return (
    <svg {...common}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

export function EserciziIcon() {
  return (
    <svg {...common}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}

export function ImpostazioniIcon() {
  return (
    <svg {...common}>
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.07-2.07.93-.93-1.5-2.6-1.3.5a5.5 5.5 0 0 0-1.1-.64L15.86 8h-3l-.24 1.26a5.5 5.5 0 0 0-1.1.64l-1.3-.5-1.5 2.6.93.93a5.5 5.5 0 0 0 0 1.14l-.93.93 1.5 2.6 1.3-.5c.34.24.71.46 1.1.64L12.14 19h3l.24-1.26c.39-.18.76-.4 1.1-.64l1.3.5 1.5-2.6-.93-.93a5.5 5.5 0 0 0 0-1.14z" />
    </svg>
  )
}

export function EsciIcon() {
  return (
    <svg {...common}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />
    </svg>
  )
}

/** Maps a section id or satellite id to its icon component. */
export function MenuSectionIcon({ id, size = 24 }: { id: string; size?: number }) {
  const props = { ...common, width: size, height: size }
  switch (id) {
    case 'today':     return <svg {...props}><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M19.07 4.93l-1.41 1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" /></svg>
    case 'calendar':  return <svg {...props}><path d="M8 2v3m8-3v3M3 8h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm4 11h2m2 0h2" /></svg>
    case 'board':     return <svg {...props}><path d="M2 3h20v13H2V3zm10 13v5m-4 0h8M7 8h10M7 11h6" /></svg>
    case 'inbox':     return <svg {...props}><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 9h5l2 3h2l2-3h5" /></svg>
    case 'notebook':  return <svg {...props}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
    case 'exercises': return <svg {...props}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
    case 'settings':  return <svg {...props}><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.07-2.07.93-.93-1.5-2.6-1.3.5a5.5 5.5 0 0 0-1.1-.64L15.86 8h-3l-.24 1.26a5.5 5.5 0 0 0-1.1.64l-1.3-.5-1.5 2.6.93.93a5.5 5.5 0 0 0 0 1.14l-.93.93 1.5 2.6 1.3-.5c.34.24.71.46 1.1.64L12.14 19h3l.24-1.26c.39-.18.76-.4 1.1-.64l1.3.5 1.5-2.6-.93-.93a5.5 5.5 0 0 0 0-1.14z" /></svg>
    case 'exit':      return <svg {...props}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" /></svg>
    default:          return <svg {...props}><path d="M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7z" /></svg>
  }
}
