import { useCallback, useMemo, useRef, useState } from 'react';
import {
  LANDMASS_COORDS,
  MAP_DESTINATIONS,
  MAP_ENTRANCES,
  MAP_TOWNS,
  MAP_VIEWBOX,
  OCEAN_CONTOURS,
  RIVERS,
  ROADS,
  STRICT_NATURE_RESERVE,
  WATER_BODIES,
  YALA_MAP_INTRO,
  project,
  toLinePath,
  toPolygonPath,
} from '../data/yalaMapData.js';
import { scrollToSection } from '../lib/gsap.js';
import { SectionTag, Heading } from './ui.jsx';
import Icon from './Icon.jsx';

const DEST_BY_ID = Object.fromEntries(MAP_DESTINATIONS.map((d) => [d.id, d]));
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.2;
const ZOOM_STEP = 0.3;

const GRATICULE_LATS = [6.25, 6.45, 6.65];
const GRATICULE_LNGS = [81.2, 81.4, 81.6, 81.8];

function formatDeg(val, posDir) {
  const deg = Math.floor(val);
  const min = Math.round((val - deg) * 60);
  return `${deg}°${String(min).padStart(2, '0')}′${posDir}`;
}

/** Elegant North-direction compass rose anchored in the upper-right map corner. */
function CompassRose() {
  return (
    <div className="ymap__compass" aria-hidden="true" title="North">
      <svg width="58" height="58" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="28" stroke="rgba(46, 36, 24, 0.24)" strokeWidth="1" />
        <circle cx="32" cy="32" r="22" stroke="rgba(46, 36, 24, 0.14)" strokeWidth="1" strokeDasharray="2 3" />
        {/* East-West & South needles */}
        <path d="M32 52 L28.5 35 L32 32 L35.5 35 Z" fill="rgba(46, 36, 24, 0.32)" />
        <path d="M52 32 L35 28.5 L32 32 L35 35.5 Z" fill="rgba(46, 36, 24, 0.26)" />
        <path d="M12 32 L29 28.5 L32 32 L29 35.5 Z" fill="rgba(46, 36, 24, 0.26)" />
        {/* North sunset-orange cardinal needle */}
        <path d="M32 10 L28 32 L32 29 L36 32 Z" fill="#d9681c" />
        <circle cx="32" cy="32" r="3" fill="#2e2418" />
        <text x="32" y="9" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#2e2418" fontFamily="Montserrat, sans-serif">
          N
        </text>
      </svg>
    </div>
  );
}

/** Bespoke luxury cartographic placeholder shown when a destination photograph has not yet been uploaded. */
function DestinationPlaceholder({ dest }) {
  return (
    <div className="ymap__placeholder" role="img" aria-label={`${dest.name} — destination photograph placeholder`}>
      <svg className="ymap__ph-topo" viewBox="0 0 420 260" fill="none" aria-hidden="true">
        <ellipse cx="210" cy="130" rx="185" ry="102" stroke="rgba(255, 226, 190, 0.08)" strokeWidth="1" />
        <ellipse cx="210" cy="130" rx="142" ry="78" stroke="rgba(255, 226, 190, 0.1)" strokeWidth="1" strokeDasharray="4 6" />
        <ellipse cx="210" cy="130" rx="96" ry="52" stroke="rgba(246, 143, 47, 0.16)" strokeWidth="1" />
        <path d="M20 215 Q120 165 215 182 T405 148" stroke="rgba(125, 178, 134, 0.18)" strokeWidth="1.5" />
        <path d="M10 190 Q135 125 245 146 T415 112" stroke="rgba(246, 143, 47, 0.14)" strokeWidth="1.2" />
      </svg>
      <div className="ymap__ph-inner">
        <span className="ymap__ph-crest" aria-hidden="true">
          <Icon name="compass" size={24} strokeWidth={1.5} />
        </span>
        <span className="ymap__ph-code">{dest.category}</span>
        <strong className="ymap__ph-name">{dest.name}</strong>
        <span className="ymap__ph-note">Photograph ready for upload · {dest.expectedPhotoHint}</span>
      </div>
    </div>
  );
}

/**
 * Interactive Yala Safari Map — geographically projected SVG wilderness map on the left
 * paired with a dynamic luxury destination information panel on the right.
 */
export default function YalaMap() {
  const [selectedId, setSelectedId] = useState('block-1');
  const [hoveredId, setHoveredId] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [failedImages, setFailedImages] = useState(() => new Set());

  const dragRef = useRef(null);
  const canvasRef = useRef(null);

  // Hover previews immediately; leaving returns cleanly to the clicked/selected destination
  const activeId = hoveredId || selectedId;
  const activeDest = DEST_BY_ID[activeId] || MAP_DESTINATIONS[0];
  const activeIdx = MAP_DESTINATIONS.findIndex((d) => d.id === activeDest.id);

  // Precomputed SVG geometry paths from real WGS-84 coordinates
  const geom = useMemo(
    () => ({
      landmass: toPolygonPath(LANDMASS_COORDS),
      oceanContours: OCEAN_CONTOURS.map(toLinePath),
      roads: ROADS.map((r) => ({ ...r, d: toLinePath(r.coords) })),
      rivers: RIVERS.map((r) => ({ ...r, d: toLinePath(r.coords), labelPt: project(...r.labelAt) })),
      waterBodies: WATER_BODIES.map((w) => ({ ...w, d: toPolygonPath(w.coords), labelPt: project(...w.labelAt) })),
      snr: { ...STRICT_NATURE_RESERVE, d: toPolygonPath(STRICT_NATURE_RESERVE.coords), labelPt: project(...STRICT_NATURE_RESERVE.labelAt) },
      destinations: MAP_DESTINATIONS.map((d) => ({ ...d, d: toPolygonPath(d.coords), labelPt: project(...d.labelAt) })),
      towns: MAP_TOWNS.map((t) => ({ ...t, pt: project(t.lat, t.lng) })),
      entrances: MAP_ENTRANCES.map((e) => ({ ...e, pt: project(e.lat, e.lng) })),
      oceanLabelPt: project(6.29, 81.685),
    }),
    []
  );

  // Clamp pan within scaled bounds so the map never drifts off-canvas
  const clampPan = useCallback((x, y, z) => {
    const maxShiftX = ((z - 1) * MAP_VIEWBOX.width) / (2 * z);
    const maxShiftY = ((z - 1) * MAP_VIEWBOX.height) / (2 * z);
    return {
      x: Math.max(-maxShiftX, Math.min(maxShiftX, x)),
      y: Math.max(-maxShiftY, Math.min(maxShiftY, y)),
    };
  }, []);

  const changeZoom = (delta) => {
    setZoom((z) => {
      const next = +Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + delta)).toFixed(2);
      setPan((p) => (next === 1 ? { x: 0, y: 0 } : clampPan(p.x, p.y, next)));
      return next;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Smooth drag-to-pan when zoomed in
  const onPointerDown = (e) => {
    if (zoom <= 1 || e.button !== 0) return;
    if (e.target.closest('button')) return;
    dragRef.current = { x: e.clientX, y: e.clientY, startX: pan.x, startY: pan.y };
    setDragging(true);
    canvasRef.current?.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragRef.current) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    const scaleX = MAP_VIEWBOX.width / rect.width;
    const scaleY = MAP_VIEWBOX.height / rect.height;
    const dx = ((e.clientX - dragRef.current.x) * scaleX) / zoom;
    const dy = ((e.clientY - dragRef.current.y) * scaleY) / zoom;
    setPan(clampPan(dragRef.current.startX + dx, dragRef.current.startY + dy, zoom));
  };

  const onPointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const handleRegionEnter = (id) => (e) => {
    if (e.pointerType === 'mouse') setHoveredId(id);
  };

  const handleRegionLeave = (e) => {
    if (e.pointerType === 'mouse') setHoveredId(null);
  };

  const handleSelect = (id) => {
    setSelectedId(id);
    setHoveredId(null);
  };

  const stepDestination = (delta) => {
    const nextIdx = (activeIdx + delta + MAP_DESTINATIONS.length) % MAP_DESTINATIONS.length;
    handleSelect(MAP_DESTINATIONS[nextIdx].id);
  };

  const onRegionKeyDown = (id) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelect(id);
    }
  };

  const hasPhoto = Boolean(activeDest.image) && !failedImages.has(activeDest.id);

  // Transform around center of SVG viewBox for smooth zoom & pan
  const cx = MAP_VIEWBOX.width / 2;
  const cy = MAP_VIEWBOX.height / 2;
  const mapTransform = `translate(${cx} ${cy}) scale(${zoom}) translate(${-cx + pan.x} ${-cy + pan.y})`;

  return (
    <section id="explore-yala" className="section ymap" aria-labelledby="explore-yala-title">
      <div className="ymap__ambient" aria-hidden="true" />

      <div className="container">
        {/* Section Introduction */}
        <header className="ymap__head">
          <SectionTag>{YALA_MAP_INTRO.label}</SectionTag>
          <Heading id="explore-yala-title" className="ymap__title">
            Discover the <em>Wild Heart</em> of Yala
          </Heading>
          <p className="ymap__subtitle" data-reveal="up">
            {YALA_MAP_INTRO.subtitle}
          </p>
          <p className="ymap__kicker" data-reveal="up">
            {YALA_MAP_INTRO.kicker}
          </p>
        </header>

        {/* Two-Column Interactive Layout: LEFT = Interactive Map, RIGHT = Destination Information Panel */}
        <div className="ymap__layout" data-reveal="up">
          {/* LEFT: Interactive Cartographic SVG Map */}
          <div className="ymap__map-col">
            <div
              ref={canvasRef}
              className={`ymap__canvas ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={() => {
                setHoveredId(null);
                onPointerUp();
              }}
            >
              <svg
                className="ymap__svg"
                viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
                role="img"
                aria-label="Interactive geographical map of Yala National Park Blocks 1 to 5, Block 06 Lunugamvehera National Park, Kumana National Park, Bundala National Park, and surrounding towns"
              >
                <defs>
                  {/* Warm earthy limestone parchment land gradient */}
                  <linearGradient id="ymap-land" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#efe8d8" />
                    <stop offset="55%" stopColor="#e8dec8" />
                    <stop offset="100%" stopColor="#dfd3ba" />
                  </linearGradient>

                  {/* Calm coastal Indian Ocean gradient */}
                  <linearGradient id="ymap-ocean" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#c9ddde" />
                    <stop offset="55%" stopColor="#bad3d6" />
                    <stop offset="100%" stopColor="#a7c4c9" />
                  </linearGradient>

                  {/* Subtle botanical diagonal hatch for Strict Natural Reserve (non-public) */}
                  <pattern id="ymap-snr-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                    <rect width="8" height="8" fill="#778c6f" fillOpacity="0.46" />
                    <line x1="0" y1="0" x2="0" y2="8" stroke="#53684c" strokeWidth="1.3" strokeOpacity="0.45" />
                  </pattern>

                  {/* Soft drop shadow for hovered / active selected region */}
                  <filter id="ymap-active-glow" x="-12%" y="-12%" width="124%" height="124%">
                    <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#140c06" floodOpacity="0.34" />
                  </filter>
                </defs>

                <g className="ymap__viewport" transform={mapTransform}>
                  {/* Indian Ocean Background */}
                  <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="url(#ymap-ocean)" />

                  {/* Coastal Ocean Bathymetry Contours */}
                  {geom.oceanContours.map((d, i) => (
                    <path key={i} d={d} fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" strokeDasharray={i === 1 ? '4 6' : undefined} />
                  ))}

                  {/* Southeastern Sri Lanka Landmass */}
                  <path d={geom.landmass} fill="url(#ymap-land)" stroke="#b6a689" strokeWidth="1.8" />

                  {/* Subtle Cartographic Lat/Lng Graticule Lines */}
                  <g className="ymap__graticule" aria-hidden="true">
                    {GRATICULE_LATS.map((lat) => {
                      const [, y] = project(lat, 81.08);
                      return (
                        <g key={lat}>
                          <line x1="0" y1={y} x2={MAP_VIEWBOX.width} y2={y} stroke="rgba(78, 48, 32, 0.08)" strokeWidth="1" strokeDasharray="3 5" />
                          <text x="10" y={y - 4} className="ymap__coord-tick">
                            {formatDeg(lat, 'N')}
                          </text>
                        </g>
                      );
                    })}
                    {GRATICULE_LNGS.map((lng) => {
                      const [x] = project(6.82, lng);
                      return (
                        <g key={lng}>
                          <line x1={x} y1="0" x2={x} y2={MAP_VIEWBOX.height} stroke="rgba(78, 48, 32, 0.08)" strokeWidth="1" strokeDasharray="3 5" />
                          <text x={x + 4} y="16" className="ymap__coord-tick">
                            {formatDeg(lng, 'E')}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  {/* Regional Access Roads */}
                  <g className="ymap__roads" aria-hidden="true">
                    {geom.roads.map((r) => (
                      <path key={r.id} d={r.d} fill="none" stroke="#9e8768" strokeWidth="1.8" strokeDasharray="5 4" strokeLinecap="round" opacity="0.72" />
                    ))}
                  </g>

                  {/* Strict Natural Reserve (Non-Public Core for Geographical Accuracy) */}
                  <g className="ymap__snr" aria-hidden="true">
                    <path d={geom.snr.d} fill="url(#ymap-snr-hatch)" stroke="#5b7054" strokeWidth="1.2" strokeDasharray="3 3" />
                    <text x={geom.snr.labelPt[0]} y={geom.snr.labelPt[1] - 3} textAnchor="middle" className="ymap__snr-title">
                      STRICT NATURAL
                    </text>
                    <text x={geom.snr.labelPt[0]} y={geom.snr.labelPt[1] + 8} textAnchor="middle" className="ymap__snr-title">
                      RESERVE
                    </text>
                    <text x={geom.snr.labelPt[0]} y={geom.snr.labelPt[1] + 19} textAnchor="middle" className="ymap__snr-sub">
                      (No Public Entry)
                    </text>
                  </g>

                  {/* 8 Selectable National Park & Yala Block Regions */}
                  <g className="ymap__regions">
                    {geom.destinations.map((dest) => {
                      const isHovered = hoveredId === dest.id;
                      const isSelected = selectedId === dest.id;
                      const isActive = activeId === dest.id;
                      const isSeparate = dest.kind === 'separate-park';

                      return (
                        <g
                          key={dest.id}
                          id={`map-region-${dest.id}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${dest.name} (${dest.category})`}
                          aria-pressed={isSelected}
                          className={`ymap__region ${isActive ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''} ${isSeparate ? 'is-separate' : ''}`}
                          onPointerEnter={handleRegionEnter(dest.id)}
                          onPointerLeave={handleRegionLeave}
                          onClick={() => handleSelect(dest.id)}
                          onKeyDown={onRegionKeyDown(dest.id)}
                          filter={isActive ? 'url(#ymap-active-glow)' : undefined}
                        >
                          <path
                            d={dest.d}
                            fill={isActive ? dest.fillHover : dest.fill}
                            fillOpacity={isActive ? 0.96 : 0.84}
                            stroke={isActive ? '#f68f2f' : isSeparate ? '#e8dec8' : 'rgba(244, 237, 224, 0.72)'}
                            strokeWidth={isActive ? 2.8 : isSeparate ? 1.8 : 1.4}
                            strokeDasharray={isSeparate && !isActive ? '5 3' : undefined}
                            strokeLinejoin="round"
                            className="ymap__region-path"
                          />

                          {/* Region Label + Subtle Active Ring */}
                          <g className="ymap__region-label" pointerEvents="none">
                            {isActive ? (
                              <circle cx={dest.labelPt[0]} cy={dest.labelPt[1] - 18} r="4.5" className="ymap__region-pulse" />
                            ) : null}
                            <text x={dest.labelPt[0]} y={dest.labelPt[1]} textAnchor="middle" className="ymap__region-title">
                              {dest.mapLabel}
                            </text>
                            {dest.mapSubLabel ? (
                              <text x={dest.labelPt[0]} y={dest.labelPt[1] + 12} textAnchor="middle" className="ymap__region-sub">
                                {dest.mapSubLabel}
                              </text>
                            ) : null}
                          </g>
                        </g>
                      );
                    })}
                  </g>

                  {/* Active region glowing outline rendered above all shared borders so edges never clip */}
                  {(() => {
                    const activeGeom = geom.destinations.find((d) => d.id === activeId);
                    if (!activeGeom) return null;
                    return (
                      <path
                        d={activeGeom.d}
                        fill="none"
                        stroke="#f68f2f"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                        pointerEvents="none"
                        filter="url(#ymap-active-glow)"
                      />
                    );
                  })()}

                  {/* Water Bodies (Reservoirs & Coastal Lagoons) */}
                  <g className="ymap__waters" pointerEvents="none">
                    {geom.waterBodies.map((w) => (
                      <g key={w.id}>
                        <path d={w.d} fill="#76a8b8" fillOpacity="0.82" stroke="#4d7f91" strokeWidth="1" />
                        <text x={w.labelPt[0]} y={w.labelPt[1]} textAnchor="middle" className="ymap__water-label">
                          {w.name}
                        </text>
                      </g>
                    ))}
                  </g>

                  {/* Major Rivers (Menik Ganga, Kumbukkan Oya, Kirindi Oya) */}
                  <g className="ymap__rivers" pointerEvents="none">
                    {geom.rivers.map((r) => (
                      <g key={r.id}>
                        <path d={r.d} fill="none" stroke="#5c93a8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.88" />
                        <text
                          x={r.labelPt[0]}
                          y={r.labelPt[1]}
                          textAnchor="middle"
                          transform={`rotate(${r.rotate} ${r.labelPt[0]} ${r.labelPt[1]})`}
                          className="ymap__river-label"
                        >
                          {r.name}
                        </text>
                      </g>
                    ))}
                  </g>

                  {/* Park Entrance Gate Markers (Interactive) */}
                  <g className="ymap__entrances">
                    {geom.entrances.map((gate) => {
                      const [x, y] = gate.pt;
                      const isGateActive = activeId === gate.target;
                      return (
                        <g
                          key={gate.id}
                          className={`ymap__gate ${isGateActive ? 'is-active' : ''}`}
                          onClick={() => handleSelect(gate.target)}
                          onPointerEnter={handleRegionEnter(gate.target)}
                          onPointerLeave={handleRegionLeave}
                        >
                          <rect
                            x={x - 5}
                            y={y - 5}
                            width="10"
                            height="10"
                            rx="1.5"
                            transform={`rotate(45 ${x} ${y})`}
                            fill={isGateActive ? '#f68f2f' : '#d9681c'}
                            stroke="#fff6ea"
                            strokeWidth="1.6"
                          />
                          <text x={x + gate.dx} y={y + gate.dy} textAnchor={gate.anchor} className="ymap__gate-label">
                            {gate.name}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  {/* Surrounding Towns Markers */}
                  <g className="ymap__towns" pointerEvents="none">
                    {geom.towns.map((town) => {
                      const [x, y] = town.pt;
                      return (
                        <g key={town.id} className={`ymap__town ${town.major ? 'is-major' : ''}`}>
                          <circle cx={x} cy={y} r={town.major ? 4.8 : 3.8} fill="#2a1d13" stroke="#f7f0e2" strokeWidth="1.8" />
                          <circle cx={x} cy={y} r={town.major ? 1.6 : 1.2} fill="#f7f0e2" />
                          <text x={x + town.dx} y={y + town.dy} textAnchor={town.anchor} className="ymap__town-label">
                            {town.name}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  {/* Indian Ocean Label */}
                  <text x={geom.oceanLabelPt[0]} y={geom.oceanLabelPt[1]} textAnchor="middle" className="ymap__ocean-label" pointerEvents="none">
                    INDIAN OCEAN
                  </text>
                </g>
              </svg>

              {/* North Compass Rose */}
              <CompassRose />

              {/* Map Legend (Bottom-Left) */}
              <div className="ymap__legend" aria-label="Map legend">
                <span>
                  <i className="ymap__sw ymap__sw--yala" /> Yala Blocks 1–5
                </span>
                <span>
                  <i className="ymap__sw ymap__sw--park" /> Separate National Parks
                </span>
                <span>
                  <i className="ymap__sw ymap__sw--gate" /> Park Gate
                </span>
                <span>
                  <i className="ymap__sw ymap__sw--town" /> Town
                </span>
                <span>
                  <i className="ymap__sw ymap__sw--river" /> River / Lagoon
                </span>
              </div>

              {/* Zoom Controls (Bottom-Right) */}
              <div className="ymap__zoom" role="group" aria-label="Map zoom controls">
                <button type="button" onClick={() => changeZoom(ZOOM_STEP)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in" title="Zoom in">
                  <Icon name="plus" size={16} />
                </button>
                <button type="button" onClick={() => changeZoom(-ZOOM_STEP)} disabled={zoom <= MIN_ZOOM} aria-label="Zoom out" title="Zoom out">
                  <Icon name="minus" size={16} />
                </button>
                <button type="button" onClick={resetView} disabled={zoom === 1 && pan.x === 0 && pan.y === 0} aria-label="Reset map view" title="Reset view">
                  <Icon name="rotate" size={15} />
                </button>
              </div>
            </div>

            {/* Quick Interactive Destination Pills (touch-friendly on mobile + fast switching on desktop) */}
            <div className="ymap__pills" role="tablist" aria-label="Select Yala destination">
              {MAP_DESTINATIONS.map((dest) => {
                const isSelected = selectedId === dest.id;
                const isActive = activeId === dest.id;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`ymap__pill ${isActive ? 'is-active' : ''} ${dest.kind === 'separate-park' ? 'is-separate' : ''}`}
                    onClick={() => handleSelect(dest.id)}
                    onPointerEnter={handleRegionEnter(dest.id)}
                    onPointerLeave={handleRegionLeave}
                  >
                    <span className="ymap__pill-dot" style={{ background: dest.fillHover }} aria-hidden="true" />
                    <span>{dest.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <p className="ymap__disclaimer">
              Hover or tap any park region to explore · Illustrative cartographic map plotted from regional coordinates, rivers, and park gateways.
            </p>
          </div>

          {/* RIGHT: Premium Dynamic Destination Information Panel */}
          <aside className="ymap__panel glass" aria-live="polite" aria-labelledby="ymap-dest-title">
            <div key={activeDest.id} className="ymap__panel-inner">
              {/* Large Rounded Destination Photograph (or Luxury Placeholder if photo not uploaded yet) */}
              <div className="ymap__media">
                {hasPhoto ? (
                  <img
                    className="ymap__img"
                    src={activeDest.image}
                    alt={`${activeDest.name} landscape and wildlife habitat`}
                    width="1200"
                    height="750"
                    decoding="async"
                    onError={() => setFailedImages((curr) => new Set(curr).add(activeDest.id))}
                  />
                ) : (
                  <DestinationPlaceholder dest={activeDest} />
                )}

                <div className="ymap__media-badges">
                  <span className="chip ymap__badge-num">
                    <span className="section-tag__dot" aria-hidden="true" />
                    {activeDest.kind === 'yala-block' ? `Yala Block ${activeDest.code}` : activeDest.code === '06' ? 'Block 06 · Separate Park' : 'Separate National Park'}
                  </span>
                  <span className="ymap__badge-coords">{activeDest.coordinates}</span>
                </div>
              </div>

              {/* Editorial Destination Information */}
              <div className="ymap__info">
                <p className="eyebrow ymap__cat">{activeDest.category}</p>
                <h3 id="ymap-dest-title" className="ymap__dest-name">
                  {activeDest.name}
                </h3>
                <p className="ymap__desc">{activeDest.description}</p>

                <dl className="ymap__geo">
                  <div>
                    <dt>
                      <Icon name="pin" size={14} /> Primary Gateway
                    </dt>
                    <dd>{activeDest.gateway}</dd>
                  </div>
                  <div>
                    <dt>
                      <Icon name="leaf" size={14} /> Habitat &amp; Terrain
                    </dt>
                    <dd>{activeDest.landscape}</dd>
                  </div>
                </dl>

                <ul className="ymap__tags" aria-label="Destination highlights">
                  {activeDest.highlights.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>

                <div className="ymap__panel-foot">
                  <a
                    className="btn btn--primary ymap__cta"
                    href="#packages"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('packages');
                    }}
                  >
                    <span className="btn__label">Explore Safari Packages</span>
                    <Icon name="arrowRight" size={17} className="btn__icon" />
                  </a>

                  <div className="ymap__stepper" aria-label="Step between destinations">
                    <button type="button" onClick={() => stepDestination(-1)} aria-label="Previous destination" title="Previous destination">
                      <Icon name="chevronLeft" size={16} />
                    </button>
                    <span className="tabular">
                      {String(activeIdx + 1).padStart(2, '0')} / {String(MAP_DESTINATIONS.length).padStart(2, '0')}
                    </span>
                    <button type="button" onClick={() => stepDestination(1)} aria-label="Next destination" title="Next destination">
                      <Icon name="chevronRight" size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
