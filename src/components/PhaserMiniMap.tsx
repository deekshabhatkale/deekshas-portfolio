import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { ROOM_STATIONS } from '../data/portfolioData';

export interface PlayerPose {
  x: number;
  z: number;
  yaw: number;
}

interface PhaserMiniMapProps {
  poseRef: React.MutableRefObject<PlayerPose>;
  onSelectStation: (stationId: string) => void;
  onSelectCoords: (x: number, z: number) => void;
}

const ROOM_HALF = 6.4;
const SIZE = 188;
const PAD = 14;
const INNER = SIZE - PAD * 2;

function worldToMap(wx: number, wz: number): { mx: number; my: number } {
  const mx = PAD + ((wx + ROOM_HALF) / (ROOM_HALF * 2)) * INNER;
  const my = PAD + ((wz + ROOM_HALF) / (ROOM_HALF * 2)) * INNER;
  return { mx, my };
}

function mapToWorld(mx: number, my: number): { wx: number; wz: number } {
  const wx = ((mx - PAD) / INNER) * (ROOM_HALF * 2) - ROOM_HALF;
  const wz = ((my - PAD) / INNER) * (ROOM_HALF * 2) - ROOM_HALF;
  return { wx, wz };
}

export function PhaserMiniMap({
  poseRef,
  onSelectStation,
  onSelectCoords,
}: PhaserMiniMapProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stationCbRef = useRef(onSelectStation);
  const coordsCbRef = useRef(onSelectCoords);

  useEffect(() => {
    stationCbRef.current = onSelectStation;
    coordsCbRef.current = onSelectCoords;
  }, [onSelectStation, onSelectCoords]);

  useEffect(() => {
    if (!mountRef.current) return;
    let game: Phaser.Game | null = null;

    class MiniMapScene extends Phaser.Scene {
      private playerGfx!: Phaser.GameObjects.Graphics;
      private activeHover: string | null = null;

      constructor() {
        super('StudioMiniMap');
      }

      create() {
        const bg = this.add.graphics();
        // Studio floor base
        bg.fillStyle(0x1f1815, 0.96);
        bg.fillRoundedRect(PAD, PAD, INNER, INNER, 6);

        // Subtle sunlight cone sweeping diagonally from West window
        const wTop = worldToMap(-6.4, -3.4);
        const wBot = worldToMap(-6.4, 1.0);
        const rTop = worldToMap(1.6, -1.6);
        const rBot = worldToMap(2.0, 2.8);
        bg.fillStyle(0xe89c56, 0.14);
        bg.beginPath();
        bg.moveTo(wTop.mx, wTop.my);
        bg.lineTo(rTop.mx, rTop.my);
        bg.lineTo(rBot.mx, rBot.my);
        bg.lineTo(wBot.mx, wBot.my);
        bg.closePath();
        bg.fillPath();

        // Woven rug footprint
        const rugTL = worldToMap(-2.45, -1.65);
        const rugBR = worldToMap(3.15, 2.75);
        bg.fillStyle(0x3a2c26, 0.85);
        bg.fillRect(rugTL.mx, rugTL.my, rugBR.mx - rugTL.mx, rugBR.my - rugTL.my);
        bg.lineStyle(1, 0x8f6246, 0.55);
        bg.strokeRect(rugTL.mx + 3, rugTL.my + 3, rugBR.mx - rugTL.mx - 6, rugBR.my - rugTL.my - 6);

        // Furniture architectural footprints
        const drawRect = (x1: number, z1: number, x2: number, z2: number, color: number) => {
          const p1 = worldToMap(x1, z1);
          const p2 = worldToMap(x2, z2);
          bg.fillStyle(color, 1);
          bg.fillRoundedRect(p1.mx, p1.my, p2.mx - p1.mx, p2.my - p1.my, 2);
          bg.lineStyle(1, 0x614b3e, 0.55);
          bg.strokeRoundedRect(p1.mx, p1.my, p2.mx - p1.mx, p2.my - p1.my, 2);
        };

        // Bed (NW)
        drawRect(-5.85, -6.05, -2.75, -3.65, 0x4b3b34);
        // Bookshelf (N)
        drawRect(-1.3, -6.15, 1.8, -5.55, 0x573b2d);
        // Desk (SW)
        drawRect(-5.75, 1.4, -4.35, 4.5, 0x573b2d);
        // Sofa (SE)
        drawRect(1.45, 1.72, 2.45, 4.18, 0x7a4734);
        // Coffee table
        drawRect(3.15, 2.25, 3.95, 3.65, 0x69594d);
        // TV Credenza (E)
        drawRect(5.5, 1.65, 6.08, 4.25, 0x4a3529);
        // Gallery Wall strip (E)
        drawRect(6.18, -4.2, 6.36, 0.6, 0xc99c5b);

        // Room perimeter wall
        bg.lineStyle(2, 0x806a5a, 0.72);
        bg.strokeRoundedRect(PAD, PAD, INNER, INNER, 6);

        // Glowing West Sunset Window bar
        bg.lineStyle(3.5, 0xf2ab63, 1);
        bg.beginPath();
        bg.moveTo(wTop.mx, wTop.my);
        bg.lineTo(wBot.mx, wBot.my);
        bg.strokePath();

        // Clickable Station Nodes (excluding entrance to keep clean)
        ROOM_STATIONS.filter((st) => st.id !== 'overview').forEach((st) => {
          const p = worldToMap(st.x, st.z);
          const dot = this.add.circle(p.mx, p.my, 4.5, 0xe8a45c, 0.92);
          dot.setStrokeStyle(1.5, 0x171210, 0.9);
          dot.setInteractive({ useHandCursor: true });

          const label = this.add.text(p.mx, p.my - 12, st.label, {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '9px',
            color: '#f2dec6',
            backgroundColor: 'rgba(20,15,13,0.9)',
            padding: { x: 4, y: 1.5 },
          });
          label.setOrigin(0.5, 0.5);
          label.setVisible(false);

          dot.on('pointerover', () => {
            this.activeHover = st.id;
            dot.setScale(1.35);
            label.setVisible(true);
          });
          dot.on('pointerout', () => {
            if (this.activeHover === st.id) this.activeHover = null;
            dot.setScale(1.0);
            label.setVisible(false);
          });
          dot.on('pointerdown', (
            _ptr: Phaser.Input.Pointer,
            _lx: number,
            _ly: number,
            event: Phaser.Types.Input.EventData
          ) => {
            event.stopPropagation();
            stationCbRef.current(st.id);
          });
        });

        // Click anywhere on open floor to walk directly there
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          if (this.activeHover) return;
          if (
            pointer.x >= PAD + 6 &&
            pointer.x <= SIZE - PAD - 6 &&
            pointer.y >= PAD + 6 &&
            pointer.y <= SIZE - PAD - 6
          ) {
            const { wx, wz } = mapToWorld(pointer.x, pointer.y);
            coordsCbRef.current(wx, wz);
          }
        });

        this.playerGfx = this.add.graphics();
      }

      update() {
        const pose = poseRef.current;
        const p = worldToMap(pose.x, pose.z);
        // Three.js yaw=0 looks toward -Z (up on minimap)
        const forwardAngle = Math.atan2(-Math.cos(pose.yaw), -Math.sin(pose.yaw));
        const halfFov = 0.5;
        const coneLen = 28;

        this.playerGfx.clear();
        // Field-of-view cone
        this.playerGfx.fillStyle(0xf5c284, 0.24);
        this.playerGfx.beginPath();
        this.playerGfx.moveTo(p.mx, p.my);
        this.playerGfx.arc(p.mx, p.my, coneLen, forwardAngle - halfFov, forwardAngle + halfFov, false);
        this.playerGfx.closePath();
        this.playerGfx.fillPath();

        // Player beacon
        this.playerGfx.fillStyle(0xfff0d9, 1);
        this.playerGfx.fillCircle(p.mx, p.my, 4.2);
        this.playerGfx.lineStyle(1.5, 0x171210, 0.9);
        this.playerGfx.strokeCircle(p.mx, p.my, 4.2);
      }
    }

    game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: SIZE,
      height: SIZE,
      parent: mountRef.current,
      transparent: true,
      banner: false,
      audio: { noAudio: true },
      scene: [MiniMapScene],
      scale: { mode: Phaser.Scale.NONE },
    });

    return () => {
      if (game) {
        game.destroy(true);
        game = null;
      }
    };
  }, [poseRef]);

  return (
    <div className="rounded-xl border border-[#f2d0a4]/20 bg-[#15100e]/90 p-2 shadow-2xl">
      <div className="flex items-center justify-between px-1.5 pb-1 text-[11px] text-[#cbb69e]">
        <span className="font-medium tracking-wide text-[#f0dec9]">Floorplan</span>
        <span className="font-mono-data text-[10px] opacity-75">Click to walk</span>
      </div>
      <div
        ref={mountRef}
        className="overflow-hidden rounded-lg"
        style={{ width: SIZE, height: SIZE }}
      />
    </div>
  );
}
