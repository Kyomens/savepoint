// Ícones do Savepoint: todos com o mesmo traço
const PATHS = {
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2.5h-15z" /><path d="M10 21h4" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />,
  cup: <><path d="M7 4h10v6a5 5 0 0 1-10 0z" /><path d="M7 6H3.5c0 3.5 1.5 5 4 5M17 6h3.5c0 3.5-1.5 5-4 5M12 15v3M8 20.5h8" /></>,
  flag: <path d="M5 21V4M5 5h12l-2.5 4L17 13H5" />,
  pen: <path d="M4 20l1-4.5L16 4.5 19.5 8 8.5 19z" />,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .8 3.2 2.6 3.5 5.5" /></>,
  cal: <path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7" />,
  reply: <path d="M9 6 4 11l5 5M4 11h9c4 0 6.5 2 7 7" />,
  lock: <><path d="M5 11h14v9H5z" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  chat: <path d="M4 5h16v11.5h-9L6.5 20v-3.5H4z" />,
  image: <><path d="M4 5h16v14H4z" /><circle cx="9" cy="10" r="1.7" /><path d="m20 15.5-4.5-4.5L8 19" /></>,
  smile: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 14c.8 1.6 2 2.4 3.5 2.4s2.7-.8 3.5-2.4M9 9.5v.5M15 9.5v.5" /></>,
  clip: <path d="M19.5 11.5 12 19a4.6 4.6 0 0 1-6.5-6.5l8-8a3 3 0 0 1 4.3 4.3l-7.8 7.7a1.5 1.5 0 0 1-2.1-2.1l7-7" />,
  close: <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />,
  back: <path d="M14.5 5 7.5 12l7 7" />,
  plus: <path d="M12 4.5v15M4.5 12h15" />,
  share: <path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5M5 12.5V20h14v-7.5" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  key: <><circle cx="8" cy="15.5" r="4" /><path d="M11 12.5 19.5 4M16 7.5l3 3" /></>,
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none' }}>
      {PATHS[name]}
    </svg>
  );
}
