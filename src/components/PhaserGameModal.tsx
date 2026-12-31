import { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, RotateCcw } from 'lucide-react';
import type { GameCartridge } from '../data/portfolioData';
import { studioAudio } from '../engine/audio';

interface PhaserGameModalProps {
  games: GameCartridge[];
}

function CartridgeCoverArt({ game }: { game: GameCartridge }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const w = c.width;
    const h = c.height;

    // Dark matte printed label base matching reference cartridge contrast
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#222123');
    bg.addColorStop(1, '#151416');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle colored wash behind artwork
    const glow = ctx.createRadialGradient(w * 0.72, h * 0.42, 10, w * 0.72, h * 0.42, w * 0.56);
    glow.addColorStop(0, `${game.accentHex}44`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Engine-specific miniature sunset illustration on right side of label
    ctx.save();
    if (game.engine === 'pet') {
      // Cute bunny/cat silhouette on warm cushion
      ctx.fillStyle = '#3d2f2b';
      ctx.beginPath();
      ctx.ellipse(w * 0.72, h * 0.62, 66, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ede0d2';
      ctx.beginPath();
      ctx.ellipse(w * 0.69, h * 0.28, 8, 22, -0.14, 0, Math.PI * 2);
      ctx.ellipse(w * 0.75, h * 0.28, 8, 22, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.45, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e08d6c';
      ctx.beginPath();
      ctx.ellipse(w * 0.72, h * 0.31, 22, 8, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#231916';
      ctx.beginPath();
      ctx.arc(w * 0.695, h * 0.45, 2.6, 0, Math.PI * 2);
      ctx.arc(w * 0.745, h * 0.45, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (game.engine === 'farm') {
      // Rolling hills + tiny cottage + warm sun
      ctx.fillStyle = '#e8b97a';
      ctx.beginPath();
      ctx.arc(w * 0.79, h * 0.28, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#364d3e';
      ctx.beginPath();
      ctx.moveTo(w * 0.48, h * 0.64);
      ctx.quadraticCurveTo(w * 0.68, h * 0.38, w * 0.96, h * 0.58);
      ctx.lineTo(w * 0.96, h * 0.66);
      ctx.lineTo(w * 0.48, h * 0.66);
      ctx.fill();
      ctx.fillStyle = '#dfd1bc';
      ctx.fillRect(w * 0.63, h * 0.42, 34, 24);
      ctx.fillStyle = '#9c573c';
      ctx.beginPath();
      ctx.moveTo(w * 0.61, h * 0.43);
      ctx.lineTo(w * 0.68, h * 0.31);
      ctx.lineTo(w * 0.75, h * 0.43);
      ctx.fill();
      ctx.fillStyle = '#e9b66b';
      ctx.fillRect(w * 0.66, h * 0.5, 7, 7);
    } else if (game.engine === 'coin') {
      // Floating dusk platforms & glowing starcoins
      ctx.fillStyle = '#47362b';
      ctx.fillRect(w * 0.53, h * 0.56, 48, 8);
      ctx.fillRect(w * 0.68, h * 0.42, 54, 8);
      ctx.fillRect(w * 0.82, h * 0.29, 44, 8);
      ctx.fillStyle = '#f2bf68';
      [
        [0.58, 0.48],
        [0.73, 0.34],
        [0.79, 0.34],
        [0.88, 0.21],
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(w * px, h * py, 6.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#e88b5a';
      ctx.fillRect(w * 0.61, h * 0.46, 10, 10);
    } else if (game.engine === 'cook') {
      // Ceramic bento plate & garnish
      ctx.strokeStyle = '#9d7c62';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#efe5d6';
      ctx.beginPath();
      ctx.arc(w * 0.74, h * 0.45, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#739e6d';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.43, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d47f5d';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.48, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3d18d';
      ctx.beginPath();
      ctx.arc(w * 0.76, h * 0.35, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Twilight interceptor ship & stars
      ctx.fillStyle = 'rgba(242,217,184,0.65)';
      for (let i = 0; i < 14; i++) {
        ctx.fillRect(w * 0.48 + ((i * 29) % (w * 0.48)), 10 + ((i * 23) % (h * 0.56)), 2, 2);
      }
      ctx.fillStyle = '#e8a468';
      ctx.beginPath();
      ctx.moveTo(w * 0.74, h * 0.24);
      ctx.lineTo(w * 0.66, h * 0.58);
      ctx.lineTo(w * 0.74, h * 0.5);
      ctx.lineTo(w * 0.82, h * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffc380';
      ctx.fillRect(w * 0.735, h * 0.14, 3, 12);
    }
    ctx.restore();

    // Reference-style bottom pixel contribution/signal matrix across label bottom
    const cols = 38;
    const rows = 4;
    const cell = 6;
    const gap = 3;
    const gridW = cols * (cell + gap) - gap;
    const startX = (w - gridW) / 2;
    const startY = h - rows * (cell + gap) - 10;
    const seed = game.title.length * 13 + game.year.charCodeAt(3);

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const hash = Math.sin(seed + r * 37.3 + col * 19.7) * 43758.5453;
        const frac = hash - Math.floor(hash);
        const lit = frac > 0.86;
        ctx.fillStyle = lit ? game.accentHex : `rgba(255,255,255,${0.05 + frac * 0.08})`;
        ctx.fillRect(startX + col * (cell + gap), startY + r * (cell + gap), cell, cell);
      }
    }

    // Fine top-right metadata etched on label like reference
    ctx.fillStyle = 'rgba(242,232,218,0.68)';
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillText(`${game.genre.toUpperCase()}  ·  ${game.year}`, 18, 22);

    // Bold title mark left-aligned
    ctx.fillStyle = '#f5eee4';
    ctx.font = '700 22px "Fraunces", Georgia, serif';
    ctx.fillText(game.title, 18, 56);

    ctx.fillStyle = 'rgba(218,204,186,0.72)';
    ctx.font = '400 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(game.subtitle, 18, 76);
  }, [game]);

  return (
    <canvas
      ref={ref}
      width={380}
      height={178}
      className="h-full w-full rounded-[6px] object-cover"
    />
  );
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 0xff) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 0xff) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 0xff) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function PhaserGameModal({ games }: PhaserGameModalProps) {
  const [selected, setSelected] = useState<GameCartridge | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [restartKey, setRestartKey] = useState(0);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const wheelLockRef = useRef<number>(0);

  const stepFocus = useCallback(
    (delta: number) => {
      setFocusedIdx((prev) => {
        const next = Math.max(0, Math.min(games.length - 1, prev + delta));
        if (next !== prev) studioAudio.playPageFlip();
        return next;
      });
    },
    [games.length]
  );

  // Arrow keys browse cartridges; Escape inside an active game returns to the cartridge carousel
  useEffect(() => {
    if (selected) {
      const onEscGame = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          studioAudio.playPageFlip();
          setSelected(null);
        }
      };
      window.addEventListener('keydown', onEscGame, true);
      return () => window.removeEventListener('keydown', onEscGame, true);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepFocus(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepFocus(-1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        studioAudio.playInteract();
        setSelected(games[focusedIdx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, stepFocus, games, focusedIdx]);

  const handleWheel = (e: React.WheelEvent) => {
    const now = performance.now();
    if (now - wheelLockRef.current < 240) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) > 16) {
      wheelLockRef.current = now;
      stepFocus(delta > 0 ? 1 : -1);
    }
  };

  useEffect(() => {
    if (!selected || !canvasHostRef.current) return;

    const width = 640;
    const height = 380;

    // --- 1. Starcoin Dash (Phaser Platformer with Physics) ---
    class StarcoinScene extends Phaser.Scene {
      private player!: Phaser.GameObjects.Rectangle;
      private vy = 0;
      private onGround = false;
      private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
      private spaceKey!: Phaser.Input.Keyboard.Key;
      private coins: { obj: Phaser.GameObjects.Arc; got: boolean }[] = [];
      private score = 0;
      private scoreText!: Phaser.GameObjects.Text;
      private platforms = [
        { x: 320, y: 356, w: 640, h: 48 },
        { x: 165, y: 268, w: 128, h: 18 },
        { x: 345, y: 196, w: 136, h: 18 },
        { x: 525, y: 256, w: 120, h: 18 },
      ];

      create() {
        this.cameras.main.setBackgroundColor('#1f1a24');
        const bg = this.add.graphics();
        bg.fillStyle(0x3a2634, 1);
        bg.fillRect(0, 120, 640, 120);
        bg.fillStyle(0x7a4838, 1);
        bg.fillRect(0, 240, 640, 90);
        bg.fillStyle(0xf0b267, 0.35);
        bg.fillCircle(490, 225, 58);

        this.platforms.forEach((p) => {
          this.add.rectangle(p.x, p.y, p.w, p.h, 0x3b2c25).setStrokeStyle(1, 0x8f6b51);
        });

        this.coins = [
          { x: 135, y: 232 },
          { x: 195, y: 232 },
          { x: 315, y: 160 },
          { x: 375, y: 160 },
          { x: 525, y: 218 },
          { x: 575, y: 300 },
        ].map((c) => {
          const arc = this.add.circle(c.x, c.y, 10, 0xf2bf68).setStrokeStyle(2, 0x261a12);
          this.tweens.add({
            targets: arc,
            y: c.y - 6,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          return { obj: arc, got: false };
        });

        this.player = this.add.rectangle(64, 306, 26, 34, 0xe88b5a).setStrokeStyle(2, 0xf6dfc2);
        this.scoreText = this.add.text(20, 16, 'Coins: 0 / 6  ·  Arrows + Space', {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '13px',
          color: '#f5e4ce',
        });

        this.cursors = this.input.keyboard!.createCursorKeys();
        this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      }

      update(_t: number, delta: number) {
        const dt = Math.min(delta / 1000, 0.05);
        const speed = 230;
        if (this.cursors.left.isDown) this.player.x -= speed * dt;
        if (this.cursors.right.isDown) this.player.x += speed * dt;
        this.player.x = Phaser.Math.Clamp(this.player.x, 16, 624);

        if ((this.cursors.up.isDown || this.spaceKey.isDown) && this.onGround) {
          this.vy = -440;
          this.onGround = false;
        }

        this.vy += 1080 * dt;
        const prevBottom = this.player.y + 17;
        this.player.y += this.vy * dt;
        const nextBottom = this.player.y + 17;
        this.onGround = false;

        for (const p of this.platforms) {
          const left = p.x - p.w / 2;
          const right = p.x + p.w / 2;
          const top = p.y - p.h / 2;
          if (
            this.vy >= 0 &&
            this.player.x + 12 > left &&
            this.player.x - 12 < right &&
            prevBottom <= top + 10 &&
            nextBottom >= top
          ) {
            this.player.y = top - 17;
            this.vy = 0;
            this.onGround = true;
          }
        }

        this.coins.forEach((c) => {
          if (!c.got && Phaser.Math.Distance.Between(this.player.x, this.player.y, c.obj.x, c.obj.y) < 26) {
            c.got = true;
            c.obj.setVisible(false);
            this.score += 1;
            const suffix = this.score === this.coins.length ? '  ·  All collected!' : '  ·  Arrows + Space';
            this.scoreText.setText(`Coins: ${this.score} / ${this.coins.length}${suffix}`);
          }
        });
      }
    }

    // --- 2. Skywing Interceptor (Phaser Space/Dusk Freighter Shooter) ---
    class SkywingScene extends Phaser.Scene {
      private ship!: Phaser.GameObjects.Triangle;
      private bullets: Phaser.GameObjects.Rectangle[] = [];
      private enemies: { rect: Phaser.GameObjects.Rectangle; hp: number }[] = [];
      private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
      private spaceKey!: Phaser.Input.Keyboard.Key;
      private cooldown = 0;
      private spawnTimer = 0;
      private score = 0;
      private hud!: Phaser.GameObjects.Text;

      create() {
        this.cameras.main.setBackgroundColor('#161621');
        for (let i = 0; i < 42; i++) {
          this.add.circle(Math.random() * 640, Math.random() * 380, 1 + Math.random() * 1.4, 0xf2d9b8, 0.35 + Math.random() * 0.45);
        }
        this.ship = this.add.triangle(320, 330, 0, 28, 18, -8, 36, 28, 0xe8a468);
        this.hud = this.add.text(20, 16, 'Freighters: 0  ·  ← → Steer · Space Fire', {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '13px',
          color: '#f2e4d0',
        });
        this.cursors = this.input.keyboard!.createCursorKeys();
        this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      }

      update(_t: number, delta: number) {
        const dt = Math.min(delta / 1000, 0.05);
        if (this.cursors.left.isDown) this.ship.x = Math.max(24, this.ship.x - 280 * dt);
        if (this.cursors.right.isDown) this.ship.x = Math.min(616, this.ship.x + 280 * dt);

        this.cooldown = Math.max(0, this.cooldown - dt);
        if (this.spaceKey.isDown && this.cooldown === 0) {
          const b = this.add.rectangle(this.ship.x, this.ship.y - 20, 4, 14, 0xffc380);
          this.bullets.push(b);
          this.cooldown = 0.19;
        }

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 1.15;
          const r = this.add.rectangle(60 + Math.random() * 520, -24, 52, 26, 0x705c6e).setStrokeStyle(2, 0xd4a498);
          this.enemies.push({ rect: r, hp: 2 });
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
          const b = this.bullets[i];
          b.y -= 420 * dt;
          if (b.y < -20) {
            b.destroy();
            this.bullets.splice(i, 1);
          }
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          e.rect.y += 72 * dt;
          let hit = false;
          for (let j = this.bullets.length - 1; j >= 0; j--) {
            const b = this.bullets[j];
            if (Math.abs(b.x - e.rect.x) < 28 && Math.abs(b.y - e.rect.y) < 18) {
              b.destroy();
              this.bullets.splice(j, 1);
              e.hp -= 1;
              hit = true;
              if (e.hp <= 0) {
                e.rect.destroy();
                this.enemies.splice(i, 1);
                this.score += 1;
                this.hud.setText(`Freighters: ${this.score}  ·  ← → Steer · Space Fire`);
                break;
              }
            }
          }
          if (!hit && e.rect.y > 410) {
            e.rect.destroy();
            this.enemies.splice(i, 1);
          }
        }
      }
    }

    // --- 3. Pawfect Wardrobe (Interactive Phaser Dress-Up) ---
    class PetScene extends Phaser.Scene {
      private petIdx = 0;
      private hatIdx = 1;
      private scarfIdx = 1;
      private layer!: Phaser.GameObjects.Container;
      private caption!: Phaser.GameObjects.Text;
      private pets = ['Bunny', 'Calico Cat', 'Shiba Pup'];
      private hats = ['No Hat', 'Amber Beret', 'Twilight Cone', 'Gold Crown'];
      private scarves = ['Bare', 'Terracotta Knit', 'Slate Scarf', 'Cream Cape'];

      create() {
        this.cameras.main.setBackgroundColor('#241c1a');
        this.add.ellipse(320, 315, 290, 62, 0x45322c).setStrokeStyle(2, 0x8f6246);
        this.layer = this.add.container(320, 210);
        this.caption = this.add.text(320, 24, '', {
          fontFamily: 'Fraunces, Georgia, serif',
          fontSize: '18px',
          color: '#f5e2cb',
        }).setOrigin(0.5);

        const mkBtn = (x: number, label: string, onClick: () => void) => {
          const btn = this.add.text(x, 352, label, {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '12px',
            color: '#f5e6d3',
            backgroundColor: '#3a2b25',
            padding: { x: 12, y: 7 },
          }).setOrigin(0.5).setInteractive({ useHandCursor: true });
          btn.on('pointerover', () => btn.setBackgroundColor('#594034'));
          btn.on('pointerout', () => btn.setBackgroundColor('#3a2b25'));
          btn.on('pointerdown', onClick);
        };

        mkBtn(155, 'Switch Pet', () => { this.petIdx = (this.petIdx + 1) % this.pets.length; this.redraw(); });
        mkBtn(320, 'Change Hat', () => { this.hatIdx = (this.hatIdx + 1) % this.hats.length; this.redraw(); });
        mkBtn(485, 'Swap Scarf', () => { this.scarfIdx = (this.scarfIdx + 1) % this.scarves.length; this.redraw(); });

        this.tweens.add({ targets: this.layer, y: 202, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.redraw();
      }

      redraw() {
        this.layer.removeAll(true);
        const fur = this.petIdx === 2 ? 0xc9965e : 0xebe0d2;
        const g = this.add.graphics();
        g.fillStyle(fur, 1);
        g.lineStyle(3, 0x261a14);

        if (this.petIdx === 0) {
          g.fillEllipse(-26, -86, 22, 68);
          g.strokeEllipse(-26, -86, 22, 68);
          g.fillEllipse(26, -86, 22, 68);
          g.strokeEllipse(26, -86, 22, 68);
        } else {
          g.fillTriangle(-48, -32, -32, -82, -10, -48);
          g.fillTriangle(48, -32, 32, -82, 10, -48);
        }

        g.fillEllipse(0, 56, 94, 98);
        g.strokeEllipse(0, 56, 94, 98);
        g.fillCircle(0, -14, 52);
        g.strokeCircle(0, -14, 52);

        g.fillStyle(0x211714);
        g.fillCircle(-18, -18, 5);
        g.fillCircle(18, -18, 5);
        g.fillStyle(0xd98468, 0.7);
        g.fillEllipse(-30, -5, 16, 8);
        g.fillEllipse(30, -5, 16, 8);

        if (this.scarfIdx > 0) {
          const colors = [0, 0x9c5238, 0x4b5c6e, 0xd8c3a5];
          g.fillStyle(colors[this.scarfIdx], 1);
          g.fillRoundedRect(-44, 24, 88, 30, 12);
          g.fillRoundedRect(14, 42, 22, 42, 8);
        }

        if (this.hatIdx === 1) {
          g.fillStyle(0xd98a4a, 1);
          g.fillEllipse(0, -64, 72, 26);
        } else if (this.hatIdx === 2) {
          g.fillStyle(0x463d5c, 1);
          g.fillTriangle(-38, -58, 0, -118, 38, -58);
        } else if (this.hatIdx === 3) {
          g.fillStyle(0xe8bd6b, 1);
          g.fillTriangle(-28, -58, -16, -90, -2, -62);
          g.fillTriangle(-10, -58, 0, -96, 10, -58);
          g.fillTriangle(2, -62, 16, -90, 28, -58);
        }

        this.layer.add(g);
        this.caption.setText(`${this.pets[this.petIdx]} · ${this.hats[this.hatIdx]} · ${this.scarves[this.scarfIdx]}`);
      }
    }

    // --- 4. Sunpetal Valley (Cozy Farm + TV Shop in Phaser) ---
    class FarmScene extends Phaser.Scene {
      private gold = 120;
      private plots = Array.from({ length: 6 }, () => ({ state: 0, growth: 0 }));
      private animals = ['Clucky'];
      private hud!: Phaser.GameObjects.Text;
      private plotRects: Phaser.GameObjects.Arc[] = [];

      create() {
        this.cameras.main.setBackgroundColor('#242b23');
        this.add.rectangle(116, 150, 148, 108, 0xded2be);
        this.add.triangle(116, 72, 28, 96, 116, 30, 204, 96, 0x9c573c);
        this.add.rectangle(116, 178, 32, 52, 0x453127);

        this.plots.forEach((_p, idx) => {
          const x = 285 + (idx % 3) * 112;
          const y = 112 + Math.floor(idx / 3) * 112;
          const bed = this.add.rectangle(x, y, 88, 88, 0x4e392d).setStrokeStyle(2, 0x7d604b).setInteractive({ useHandCursor: true });
          const sprout = this.add.circle(x, y, 4, 0x6ea872).setVisible(false);
          this.plotRects.push(sprout);
          bed.on('pointerdown', () => {
            const p = this.plots[idx];
            if (p.state === 0) { p.state = 1; p.growth = 0; }
            else if (p.state === 2) { p.state = 0; this.gold += 45; }
            this.syncHud();
          });
        });

        this.hud = this.add.text(24, 294, '', {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          color: '#e8dec8',
        });

        const btn = (x: number, txt: string, fn: () => void) => {
          const t = this.add.text(x, 344, txt, {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '12px',
            color: '#f7ead6',
            backgroundColor: '#3f3529',
            padding: { x: 11, y: 7 },
          }).setOrigin(0.5).setInteractive({ useHandCursor: true });
          t.on('pointerdown', fn);
        };

        btn(116, 'Plant All Plots', () => {
          this.plots.forEach((p) => { if (p.state === 0) { p.state = 1; p.growth = 0; } });
        });
        btn(290, 'Harvest Ready', () => {
          this.plots.forEach((p) => { if (p.state === 2) { p.state = 0; this.gold += 45; } });
          this.syncHud();
        });
        btn(492, 'TV Animal Shop (60G)', () => {
          if (this.gold >= 60) {
            this.gold -= 60;
            const list = ['Strawberry Cow', 'Cloud Sheep', 'Pond Duck'];
            this.animals.push(list[this.animals.length % list.length]);
            this.syncHud();
          }
        });
        this.syncHud();
      }

      syncHud() {
        this.hud.setText(`Gold: ${this.gold}G  ·  Barn: ${this.animals.join(', ')}  ·  Click plots to tend`);
      }

      update(_t: number, delta: number) {
        const dt = delta / 1000;
        this.plots.forEach((p, idx) => {
          const s = this.plotRects[idx];
          if (p.state === 1) {
            p.growth += dt * 38;
            if (p.growth >= 100) p.state = 2;
            s.setVisible(true);
            s.setFillStyle(0x7cb077);
            s.setRadius(6 + (p.growth / 100) * 14);
          } else if (p.state === 2) {
            s.setVisible(true);
            s.setFillStyle(0xe88b5a);
            s.setRadius(22);
          } else {
            s.setVisible(false);
          }
        });
      }
    }

    // --- 5. Cozy Kitchen Rush (Artisan Plating Puzzle) ---
    class KitchenScene extends Phaser.Scene {
      private orders = [
        { name: 'Matcha Berry Bento', steps: ['Rice', 'Matcha', 'Berry'] },
        { name: 'Honey Lavender Tart', steps: ['Crust', 'Honey', 'Lavender'] },
      ];
      private oIdx = 0;
      private sIdx = 0;
      private plated = 0;
      private header!: Phaser.GameObjects.Text;
      private recipe!: Phaser.GameObjects.Text;
      private status!: Phaser.GameObjects.Text;

      create() {
        this.cameras.main.setBackgroundColor('#241c18');
        this.add.circle(320, 198, 76, 0xede2d2).setStrokeStyle(4, 0x8a6d56);
        this.add.circle(320, 198, 60, 0xf7f0e6).setStrokeStyle(1, 0xcab8a2);

        this.header = this.add.text(320, 28, '', { fontFamily: 'Fraunces, Georgia, serif', fontSize: '20px', color: '#f5e2c9' }).setOrigin(0.5);
        this.recipe = this.add.text(320, 62, '', { fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: '#d9b589' }).setOrigin(0.5);
        this.status = this.add.text(320, 198, 'Empty Plate', { fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '13px', color: '#4f3e34' }).setOrigin(0.5);

        const ings = ['Rice', 'Matcha', 'Berry', 'Crust', 'Honey', 'Lavender'];
        ings.forEach((ing, i) => {
          const x = 90 + i * 92;
          const b = this.add.text(x, 336, ing, {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '12px',
            color: '#f5e7d5',
            backgroundColor: '#3f2f28',
            padding: { x: 11, y: 8 },
          }).setOrigin(0.5).setInteractive({ useHandCursor: true });
          b.on('pointerdown', () => {
            const ord = this.orders[this.oIdx];
            if (ing === ord.steps[this.sIdx]) {
              this.sIdx += 1;
              if (this.sIdx >= ord.steps.length) {
                this.plated += 1;
                this.sIdx = 0;
                this.oIdx = (this.oIdx + 1) % this.orders.length;
              }
            } else {
              this.sIdx = 0;
            }
            this.sync();
          });
        });

        this.sync();
      }

      sync() {
        const ord = this.orders[this.oIdx];
        this.header.setText(`${ord.name}  ·  Plated: ${this.plated}`);
        this.recipe.setText(`Sequence: ${ord.steps.join('  →  ')}`);
        const added = ord.steps.slice(0, this.sIdx);
        this.status.setText(added.length ? added.join(' + ') : 'Empty Plate');
      }
    }

    const sceneMap: Record<GameCartridge['engine'], typeof Phaser.Scene> = {
      coin: StarcoinScene,
      jet: SkywingScene,
      pet: PetScene,
      farm: FarmScene,
      cook: KitchenScene,
    };

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      width,
      height,
      parent: canvasHostRef.current,
      banner: false,
      audio: { noAudio: true },
      scene: [sceneMap[selected.engine]],
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    });

    return () => {
      game.destroy(true);
    };
  }, [selected, restartKey]);

  if (!selected) {
    const active = games[focusedIdx];

    return (
      <div
        className="flex w-full max-w-[1060px] flex-col items-center justify-center gap-6 py-4"
        onWheel={handleWheel}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full-Width Transparent Horizontal 3D Cartridge Carousel Stage */}
        <div className="relative flex h-[310px] w-full items-center justify-center overflow-visible sm:h-[340px]">
          {/* Prev / Next Navigation Buttons */}
          <button
            type="button"
            disabled={focusedIdx === 0}
            onClick={() => stepFocus(-1)}
            aria-label="Previous cartridge"
            className="absolute left-2 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-[#f2d0a4]/25 bg-[#1a1310]/65 text-[#f2e2cf] transition-opacity hover:border-[#e8a45c]/75 disabled:opacity-20 sm:left-4"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={focusedIdx === games.length - 1}
            onClick={() => stepFocus(1)}
            aria-label="Next cartridge"
            className="absolute right-2 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-[#f2d0a4]/25 bg-[#1a1310]/65 text-[#f2e2cf] transition-opacity hover:border-[#e8a45c]/75 disabled:opacity-20 sm:right-4"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Perspective Rack */}
          <div
            className="relative flex h-full w-full items-center justify-center"
            style={{ perspective: '1300px' }}
          >
            {games.map((g, idx) => {
              const offset = idx - focusedIdx;
              const abs = Math.abs(offset);
              const isCenter = offset === 0;

              // Spread centered hero cartridge cleanly from edge-on side spines (matching reference)
              let tx = 0;
              if (offset !== 0) {
                const sign = offset > 0 ? 1 : -1;
                tx = sign * (240 + (abs - 1) * 76);
              }
              const rotY = offset === 0 ? 0 : offset < 0 ? 74 : -74;
              const scale = isCenter ? 1 : 0.94 - Math.min(abs - 1, 3) * 0.04;
              const tz = isCenter ? 55 : -40 - abs * 18;
              const zIndex = 30 - abs * 5;
              const opacity = abs > 3 ? 0 : 1;

              const shellMain = g.shellHex;
              const shellSide = shadeHex(g.shellHex, 0.72);
              const shellDark = shadeHex(g.shellHex, 0.56);
              const shellLight = shadeHex(g.shellHex, 1.12);

              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      studioAudio.playInteract();
                      setSelected(g);
                    } else {
                      studioAudio.playPageFlip();
                      setFocusedIdx(idx);
                    }
                  }}
                  aria-label={isCenter ? `Play ${g.title}` : `Focus ${g.title}`}
                  className="group absolute cursor-pointer select-none focus:outline-none"
                  style={{
                    width: '328px',
                    height: '220px',
                    transformStyle: 'preserve-3d',
                    transform: `translateX(${tx}px) translateZ(${tz}px) rotateY(${rotY}deg) scale(${scale})`,
                    transition: 'transform 0.56s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease',
                    zIndex,
                    opacity,
                  }}
                >
                  {/* FRONT FACE: Molded rounded-shoulder cartridge casing */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-between"
                    style={{
                      transform: 'translateZ(20px)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    {/* Upper broad cartridge body */}
                    <div
                      className="relative flex h-[196px] w-full flex-col items-center rounded-t-[16px] rounded-b-[10px] p-3.5 shadow-[0_22px_42px_rgba(0,0,0,0.55)]"
                      style={{
                        background: `linear-gradient(165deg, ${shellLight} 0%, ${shellMain} 35%, ${shellSide} 100%)`,
                        boxShadow: isCenter
                          ? `0 24px 48px rgba(0,0,0,0.62), inset 0 2px 1px rgba(255,255,255,0.28), inset 0 -3px 6px rgba(0,0,0,0.28)`
                          : `0 16px 32px rgba(0,0,0,0.45), inset 0 1px 1px rgba(255,255,255,0.18)`,
                      }}
                    >
                      {/* Side grip-rib notches flanking upper corners */}
                      <div
                        className="absolute left-0 top-7 h-20 w-[5px] rounded-r-sm opacity-45"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(to bottom, #000 0px, #000 2px, transparent 2px, transparent 4px)',
                        }}
                      />
                      <div
                        className="absolute right-0 top-7 h-20 w-[5px] rounded-l-sm opacity-45"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(to bottom, #000 0px, #000 2px, transparent 2px, transparent 4px)',
                        }}
                      />

                      {/* Recessed printed label bay */}
                      <div className="h-[154px] w-full overflow-hidden rounded-[8px] border border-black/45 bg-[#161517] shadow-[inset_0_2px_8px_rgba(0,0,0,0.7)] transition-transform duration-200 group-hover:scale-[1.012]">
                        <CartridgeCoverArt game={g} />
                      </div>

                      {/* Subtle bottom grip arrow bar */}
                      <div className="mt-1.5 h-[4px] w-14 rounded-full bg-black/18" />
                    </div>

                    {/* Narrower lower PCB collar lip */}
                    <div
                      className="relative -mt-1 flex h-[28px] w-[82%] items-end justify-center rounded-b-[7px]"
                      style={{
                        background: `linear-gradient(to bottom, ${shellSide}, ${shellDark})`,
                        boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.3)',
                      }}
                    >
                      {/* Tiny recessed dark slot hinting at green PCB pins */}
                      <div className="mb-1 flex h-[5px] w-[74%] items-center justify-center rounded-xs bg-[#111210]">
                        <div className="h-[2px] w-[82%] bg-[#2f6f3e]/80" />
                      </div>
                    </div>
                  </div>

                  {/* RIGHT SIDE SPINE (visible when rotated left of center!) */}
                  <div
                    className="absolute top-0 flex h-[220px] flex-col items-center justify-between"
                    style={{
                      width: '40px',
                      right: '-20px',
                      transform: 'rotateY(90deg)',
                      background: `linear-gradient(to right, ${shellLight}, ${shellSide} 45%, ${shellDark})`,
                      borderRadius: '4px 4px 6px 6px',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -2px 5px rgba(0,0,0,0.45)',
                    }}
                  >
                    {/* Molded ribbed grip bars matching mamuso.dev reference */}
                    <div
                      className="mt-5 h-24 w-[18px] rounded-[2px] opacity-60"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(to bottom, rgba(0,0,0,0.68) 0px, rgba(0,0,0,0.68) 2px, rgba(255,255,255,0.14) 2px, rgba(255,255,255,0.14) 4.5px)',
                      }}
                    />
                    {/* Stepped lower collar + dark recess with green PCB strip */}
                    <div
                      className="mb-0 flex h-[34px] w-[32px] flex-col items-center justify-end rounded-b-[4px] border-t border-black/30 pb-1.5"
                      style={{ backgroundColor: shellDark }}
                    >
                      <div className="flex h-[18px] w-[14px] items-center justify-center rounded-[2px] bg-[#0e0f0e]">
                        <div className="h-[13px] w-[3px] rounded-full bg-[#367a44]" />
                      </div>
                    </div>
                  </div>

                  {/* LEFT SIDE SPINE (visible when rotated right of center!) */}
                  <div
                    className="absolute top-0 flex h-[220px] flex-col items-center justify-between"
                    style={{
                      width: '40px',
                      left: '-20px',
                      transform: 'rotateY(-90deg)',
                      background: `linear-gradient(to left, ${shellLight}, ${shellSide} 45%, ${shellDark})`,
                      borderRadius: '4px 4px 6px 6px',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -2px 5px rgba(0,0,0,0.45)',
                    }}
                  >
                    <div
                      className="mt-5 h-24 w-[18px] rounded-[2px] opacity-60"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(to bottom, rgba(0,0,0,0.68) 0px, rgba(0,0,0,0.68) 2px, rgba(255,255,255,0.14) 2px, rgba(255,255,255,0.14) 4.5px)',
                      }}
                    />
                    <div
                      className="mb-0 flex h-[34px] w-[32px] flex-col items-center justify-end rounded-b-[4px] border-t border-black/30 pb-1.5"
                      style={{ backgroundColor: shellDark }}
                    >
                      <div className="flex h-[18px] w-[14px] items-center justify-center rounded-[2px] bg-[#0e0f0e]">
                        <div className="h-[13px] w-[3px] rounded-full bg-[#367a44]" />
                      </div>
                    </div>
                  </div>

                  {/* TOP EDGE */}
                  <div
                    className="absolute left-0 right-0"
                    style={{
                      height: '40px',
                      top: '-20px',
                      transform: 'rotateX(90deg)',
                      background: `linear-gradient(to bottom, ${shellDark}, ${shellLight})`,
                      borderRadius: '8px',
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Floating Focused Cartridge Caption directly over transparent backdrop */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div>
            <div className="font-display text-2xl font-semibold text-[#fbf2e6] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-[28px]">
              {active.title}
            </div>
            <div className="mt-0.5 font-mono-data text-xs text-[#ecd6ba] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              {active.year} · {active.genre} · {active.status}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              studioAudio.playInteract();
              setSelected(active);
            }}
            className="mt-1 inline-flex items-center gap-2 rounded-lg bg-[#e6a259] px-5 py-2 text-xs font-semibold text-[#1a120d] shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-colors hover:bg-[#f0b471]"
          >
            Insert Cartridge & Play
          </button>

          <div className="mt-1.5 flex items-center gap-2">
            {games.map((g, i) => (
              <button
                key={g.id}
                type="button"
                aria-label={`Jump to ${g.title}`}
                onClick={() => {
                  studioAudio.playPageFlip();
                  setFocusedIdx(i);
                }}
                className={`h-1.5 rounded-full shadow-sm transition-all ${
                  i === focusedIdx ? 'w-6 bg-[#e6a259]' : 'w-1.5 bg-white/40 hover:bg-white/65'
                }`}
              />
            ))}
          </div>

          <p className="text-[11px] tracking-wide text-[#f0e0cc]/80 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            Scroll or press ← → to browse · Enter to play · Esc to exit
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex w-full max-w-[740px] flex-col gap-3 rounded-2xl border border-[#f2d0a4]/22 bg-[#16100e]/94 p-4 shadow-[0_32px_90px_rgba(0,0,0,0.8)] sm:p-5"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#f2d0a4]/20 bg-[#241b17] px-3 py-1.5 text-xs font-medium text-[#f2e2cf] hover:border-[#e8a45c]/60"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Cartridges
        </button>

        <div className="text-center">
          <div className="font-display text-lg text-[#f7e8d6]">{selected.title}</div>
          <div className="text-xs text-[#bfa891]">{selected.genre} · {selected.subtitle}</div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRestartKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2d0a4]/20 bg-[#241b17] px-3 py-1.5 text-xs font-medium text-[#f2e2cf] hover:border-[#e8a45c]/60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <a
            href={selected.itchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8a45c]/40 bg-[#3a2618] px-3 py-1.5 text-xs font-medium text-[#f6cf9d] hover:bg-[#4c321e]"
          >
            itch.io
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#f2d0a4]/18 bg-[#120d0b] p-2">
        <div
          ref={canvasHostRef}
          className="mx-auto aspect-[640/380] w-full max-w-[680px] overflow-hidden rounded-lg"
        />
      </div>

      <p className="text-center text-[11px] text-[#cbb6a0]/75">
        Press Esc to return to cartridges
      </p>
    </div>
  );
}
