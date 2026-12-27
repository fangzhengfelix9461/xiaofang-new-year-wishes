(() => {
  'use strict';

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100;background:transparent';
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    window.wishFX = { spark() {}, reveal() {}, celebrate() {} };
    return;
  }
  document.body.append(canvas);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const random = (min, max) => min + Math.random() * (max - min);
  const colors = ['#ed391c', '#ffac00', '#ff6860', '#ffdb49', '#c91e28'];
  let events = [];
  let frame = null;
  let width, height;

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3600000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
  }
  resize();
  window.addEventListener('resize', resize);

  // Each animation runs on elapsed time. A slow frame never leaves a backlog of particles.
  function animate(duration, paint, delay = 0) {
    if (motion.matches || document.hidden) return;
    events.push({ start: performance.now() + delay, duration, paint });
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    ctx.clearRect(0, 0, width + 1, height + 1);
    events = events.filter(({ start, duration, paint }) => {
      const t = (now - start) / duration;
      if (t >= 0 && t < 1) paint(t);
      return t < 1;
    });
    frame = events.length ? requestAnimationFrame(draw) : null;
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    events = [];
    ctx.clearRect(0, 0, width + 1, height + 1);
  }
  document.addEventListener('visibilitychange', stop);
  motion.addEventListener?.('change', stop);

  // A warm translucent halo stays visible even over the cream background.
  function glow(x, y, radius, opacity) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, '#fff');
    light.addColorStop(.18, '#fffdb6');
    light.addColorStop(.45, '#ffbc27b8');
    light.addColorStop(1, '#ff8c0000');
    ctx.globalAlpha = opacity;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function star(x, y, size, opacity, color) {
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x, y, x + size * .75, y);
    ctx.quadraticCurveTo(x, y, x, y + size);
    ctx.quadraticCurveTo(x, y, x - size * .75, y);
    ctx.quadraticCurveTo(x, y, x, y - size);
    ctx.fill();
    ctx.fillStyle = '#fffce3';
    ctx.beginPath();
    ctx.arc(x, y, size * .21, 0, tau);
    ctx.fill();
  }

  function burst(x, y, radius, count, duration, delay = 0, ink = '#ff9800') {
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = tau * (i + Math.random()) / count;
      const reach = radius * random(.48, 1.16);
      return {
        dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach,
        life: random(.62, 1), size: random(1.6, 3.5), phase: random(0, tau)
      };
    });
    animate(duration, t => {
      if (t < .36) glow(x, y, radius * .34, 1 - t / .36);
      sparks.forEach(({ dx, dy, life, size, phase }, i) => {
        const age = t / life;
        if (age >= 1) return;
        const fade = Math.min(1, (1 - age) * 3);
        const distance = 1 - (1 - age) ** 3;
        const px = x + dx * distance;
        const py = y + dy * distance + radius * .46 * age * age;
        const tail = .23 * (1 - age) ** 2;
        ctx.globalAlpha = fade * (.8 + .2 * Math.sin(phase + 26 * age));
        ctx.beginPath();
        ctx.moveTo(px - dx * tail, py - dy * tail - radius * .05 * age);
        ctx.lineTo(px, py);
        ctx.lineWidth = size * (1.2 - .6 * age);
        ctx.strokeStyle = i % 3 ? ink : '#ffcb28';
        ctx.stroke();
        ctx.lineWidth *= .46;
        ctx.strokeStyle = '#fffddd';
        ctx.stroke();
        if (i % 3 === 0) {
          star(px, py, size * (2.5 + Math.sin(phase + 18 * age)), fade, ink);
        }
      });
    }, delay);
  }

  function spark(x, y, targetX = x, targetY = y, cardWidth = 180) {
    if (motion.matches || document.hidden) return;
    burst(x, y, 63, 24, 460);
    burst(x, y, 86, 17, 420, 110);
    // The glowing tip sweeps from the tap to the center of the turning card.
    // Each spark keeps flying from its own point along that arc.
    const bow = Math.min(cardWidth * .43, 130) * (x > targetX ? 1 : -1);
    const point = t => ({
      x: x + (targetX - x) * t + bow * Math.sin(t * Math.PI),
      y: y + (targetY - y) * t - Math.abs(bow) * .52 * Math.sin(t * Math.PI)
    });
    const flecks = Array.from({ length: 85 }, (_, i) => {
      const birth = i / 85;
      const angle = Math.random() * tau;
      const speed = random(14, 66);
      return { ...point(birth), birth, life: random(.3, .93),
        dx: speed * Math.cos(angle), dy: speed * Math.sin(angle) };
    });
    animate(600, t => {
      const progress = t * 2;
      const end = Math.min(progress, 1);
      const tip = point(end);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const pos = point(Math.max(0, end - (24 - i) / 48));
        ctx.lineTo(pos.x, pos.y);
      }
      for (const [size, color, opacity] of [[11, '#ff9d00', .38], [5, '#ffcf22', .9], [2, '#fffde0', 1]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.globalAlpha = opacity * Math.min(1, (1 - t) * 2);
        ctx.stroke();
      }
      for (const f of flecks) {
        const age = (progress - f.birth) / f.life;
        if (age < 0 || age >= 1) continue;
        const px = f.x + age * f.dx;
        const py = f.y + age * f.dy + age * age * 18;
        ctx.globalAlpha = 1 - age;
        ctx.strokeStyle = '#ff9500';
        ctx.lineWidth = 2.7;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - f.dx * .18, py - f.dy * .18);
        ctx.stroke();
        ctx.strokeStyle = '#fffee1';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      glow(tip.x, tip.y, 46, Math.min(1, (1 - t) * 2));
      star(tip.x, tip.y, 25 + Math.sin(52 * t) * 8, 1 - t, '#fff');
    });
  }

  function reveal(x, y, cardWidth) {
    const radius = Math.min(Math.max(cardWidth * .92, 115), 370);
    const rays = Array.from({ length: 22 }, () => random(.45, 1));
    animate(460, t => {
      const reach = radius * (.35 + .85 * (1 - (1 - t) ** 4));
      const opacity = (1 - t) ** 1.55;
      glow(x, y, reach, opacity);
      ctx.save();
      ctx.translate(x, y);
      const gold = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
      gold.addColorStop(0, '#fff');
      gold.addColorStop(.48, '#ffdc56');
      gold.addColorStop(1, '#ffa40000');
      ctx.globalAlpha = opacity;
      ctx.fillStyle = gold;
      for (const length of rays) {
        ctx.rotate(tau / rays.length);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(reach * length, -reach * .045);
        ctx.lineTo(reach * length, reach * .045);
        ctx.fill();
      }
      for (const scale of [1.15, 1.8]) {
        ctx.rotate(Math.PI / 2);
        const beam = reach * scale;
        const shine = ctx.createLinearGradient(-beam, 0, beam, 0);
        shine.addColorStop(0, '#ffbc0000');
        shine.addColorStop(.5, '#fff');
        shine.addColorStop(1, '#ffbc0000');
        ctx.fillStyle = shine;
        ctx.beginPath();
        ctx.moveTo(-beam, 0);
        ctx.lineTo(0, -reach * .072);
        ctx.lineTo(beam, 0);
        ctx.lineTo(0, reach * .072);
        ctx.fill();
      }
      ctx.restore();
    });
    burst(x, y, radius, 48, 1290);
    burst(x, y, radius * .77, 26, 940, 120, '#ffa412');
  }

  function celebrate() {
    const radius = Math.min(width * .2, height * .24, 210);
    for (const side of [1, -1]) {
      const x = width * (.5 - side * .31);
      const y = height * (side > 0 ? .22 : .28);
      const delay = side > 0 ? 0 : 260;
      burst(x, y, radius, 45, 1230, delay, '#f24523');
      burst(x, y, radius * .73, 32, 1120, delay + 110);
      const paper = Array.from({ length: width < 600 ? 33 : 54 }, (_, i) => ({
        dx: random(-.22, .65) * side * width, dy: random(.05, .57) * height,
        phase: random(0, tau), speed: random(.85, 1.27), color: colors[i % colors.length]
      }));
      animate(2350, t => {
        for (const { dx, dy, phase, speed, color } of paper) {
          const age = t * speed;
          const turn = phase + age * 16;
          const px = x + dx * (1 - (1 - age) ** 3) + Math.sin(turn) * 14;
          const py = y - dy * age * 3 + height * 2.26 * age * age;
          if (py > height + 12 || py < -12) continue;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(turn * .6);
          ctx.globalAlpha = Math.min(1, (1 - t) * 4);
          ctx.fillStyle = color;
          ctx.scale(Math.cos(turn), 1);
          ctx.fillRect(-3.5, -6, 7, 12);
          ctx.restore();
        }
      }, delay + 60);
    }
  }

  let last = -Infinity;
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || event.timeStamp - last < 28) return;
    last = event.timeStamp;
    const { clientX: x, clientY: y } = event;
    const dx = random(-18, 18);
    const dy = random(-22, 8);
    animate(320, t => {
      const px = x + dx * t;
      const py = y + dy * t + 26 * t * t;
      glow(px, py, 12, .58 * (1 - t));
      star(px, py, 7 - 5 * t, 1 - t, '#ff9500');
    });
  }, { passive: true });
  window.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary) {
      burst(event.clientX, event.clientY, 28, 9, 280);
    }
  }, { passive: true });

  window.wishFX = { spark, reveal, celebrate };
})();
