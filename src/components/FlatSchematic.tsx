import React from 'react';
import type { FlatScene } from '../types';

interface FlatSchematicProps {
  scene: FlatScene | null;
  view: 'cut' | 'glass' | 'closed';
  labels: boolean;
  paused: boolean;
  selectedPart: string | null;
  onSelectPart: (id: string) => void;
}

export function FlatSchematic({
  scene,
  view,
  labels,
  paused,
  selectedPart,
  onSelectPart,
}: FlatSchematicProps) {
  const cls = ['flat', paused ? 'paused' : '', !labels ? 'nolab' : ''].filter(Boolean).join(' ');

  const selClass = (id: string, base: string) => (selectedPart === id ? `${base} sel` : base);

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const target = (e.target as Element).closest('[data-part]');
    if (!target) return;
    const id = target.getAttribute('data-part');
    if (id) onSelectPart(id);
  };

  return (
    <svg
      id="flat"
      className={cls}
      viewBox="0 0 470 480"
      role="img"
      aria-label="Esquema lateral del biorreactor con serpentín helicoidal"
      data-view={view}
      style={scene ? ({ '--sub': scene.subColor } as React.CSSProperties) : undefined}
      onClick={handleClick}
    >
      {scene && (
        <>
          <g className="in">
            <rect
              className={selClass('medium', 'liq')}
              data-part="medium"
              x={scene.medium.x}
              y={scene.medium.y}
              width={scene.medium.width}
              height={scene.medium.height}
            />
            {scene.baffles.map((bf, idx) => (
              <rect
                key={idx}
                className={selClass('baffle', 'sl')}
                data-part="baffle"
                x={bf.x}
                y={bf.y}
                width={bf.width}
                height={bf.height}
              />
            ))}
            <path
              className={selClass('support', 'ln')}
              data-part="support"
              style={{ strokeWidth: 3 }}
              d={scene.supportD}
            />
            <path
              className={selClass('coil', 'coil')}
              data-part="coil"
              style={{ strokeWidth: scene.coilSw }}
              d={scene.coilD}
            />
            <path className="fl" d={scene.coilD} />
            <path
              className={selClass('shaft', 'ln')}
              data-part="shaft"
              style={{ strokeWidth: 3.5 }}
              d={scene.shaftD}
            />
            {scene.impellers.map((im, idx) => (
              <g key={idx} data-part="impeller" className={selectedPart === 'impeller' ? 'sel' : undefined}>
                <rect className="sl" x={im.x} y={im.y - 3} width={im.w} height={6} />
                <path className="ln" d={`M${im.cxL} ${im.y - 9}V${im.y + 9}M${im.cxR} ${im.y - 9}V${im.y + 9}`} />
              </g>
            ))}
            <path
              className={selClass('inlet', 'ln')}
              data-part="inlet"
              style={{ strokeWidth: 3 }}
              d={scene.inletD}
            />
            <path
              className={selClass('tprobe', 'ln')}
              data-part="tprobe"
              style={{ strokeWidth: 3 }}
              d={scene.tprobeD}
            />
            <path
              className={selClass('phprobe', 'ln')}
              data-part="phprobe"
              style={{ strokeWidth: 3 }}
              d={scene.phprobeD}
            />
          </g>
          <path
            className={selClass('cin', 'coil')}
            data-part="cin"
            style={{ strokeWidth: scene.coolSw }}
            d={scene.cinD}
          />
          <path className="fl" d={scene.cinD} />
          <path
            className={selClass('cout', 'coil')}
            data-part="cout"
            style={{ strokeWidth: scene.coolSw }}
            d={scene.coutD}
          />
          <path className="fl" d={scene.coutD} />
          <path
            className={selClass('outlet', 'ln')}
            data-part="outlet"
            style={{ strokeWidth: 3 }}
            d={scene.outletD}
          />
          <path
            className={selClass('drain', 'ln')}
            data-part="drain"
            style={{ strokeWidth: 4 }}
            d={scene.drainD}
          />
          <circle
            className={selClass('drain', 'sl')}
            data-part="drain"
            cx={scene.drainKnob.cx}
            cy={scene.drainKnob.cy}
            r={scene.drainKnob.r}
          />
          <rect
            className={selClass('shell', 'shell')}
            data-part="shell"
            x={scene.shell.x}
            y={scene.shell.y}
            width={scene.shell.width}
            height={scene.shell.height}
            rx={3}
          />
          <rect
            className={selClass('lid', 'sl')}
            data-part="lid"
            x={scene.lid.x}
            y={scene.lid.y}
            width={scene.lid.width}
            height={scene.lid.height}
            rx={2}
          />
          <rect
            className={selClass('motor', 'sl')}
            data-part="motor"
            x={scene.motor.x}
            y={scene.motor.y}
            width={scene.motor.width}
            height={scene.motor.height}
            rx={3}
          />
          <g className="lbs">
            {scene.labels.map((lb) => (
              <g key={lb.id}>
                <path className="ld" d={lb.ld} />
                <circle cx={lb.ax} cy={lb.ay} r={1.6} fill="var(--anatomy-mid)" />
                <text
                  className={selClass(lb.id, 'lb')}
                  data-part={lb.id}
                  x={lb.lx}
                  y={lb.ly}
                >
                  {lb.text}
                </text>
              </g>
            ))}
          </g>
        </>
      )}
    </svg>
  );
}
