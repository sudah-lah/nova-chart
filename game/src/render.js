// Everything the eye sees: the star chart, the ship, the planets, and the
// whole interface — fuel, hull, credits, samples, the mission clock, the
// minimap and the discovery log. The renderer only paints state; it never
// changes it. The logical view is 1280x720 and the canvas scales to fit.

import { VIEW, WORLD, PALETTE, FONT, SHIP, MISSION_DAYS } from './config.js';
import { SITE_KIND } from './map.js';
import { kindLabel } from './planets.js';
import { finalScore, rankTitle } from './resources.js';
import { LOG_KIND } from './log.js';
import { currentScanRadius } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Create a renderer bound to `canvas`. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  return { draw(state, screen, best) { drawGame(ctx, state, screen, best); } };
}

function cameraFor(state) {
  const ship = state.ship;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2)),
  };
}

function drawGame(ctx, state, screen, best) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = cameraFor(state);
  drawStars(ctx, state, cam);
  drawNebulae(ctx, state, cam);
  drawChart(ctx, state, cam);
  drawShip(ctx, state, cam);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (screen === SCREEN_OVER) drawDebrief(ctx, state, best);
  if (screen !== SCREEN_TITLE) {
    drawHud(ctx, state);
    drawLogPanel(ctx, state);
    drawMinimap(ctx, state);
    drawContextHint(ctx, state);
  }
}

function drawStars(ctx, state, cam) {
  const t = state.time;
  for (const star of state.chart.stars) {
    const x = star.x - cam.x;
    const y = star.y - cam.y;
    if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + star.twinkle);
    ctx.globalAlpha = tw * (star.size === 1 ? 0.6 : 1);
    ctx.fillStyle = star.size === 3 ? PALETTE.star : PALETTE.starDim;
    ctx.fillRect(x, y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, state, cam) {
  for (const nebula of state.chart.nebulae) {
    const x = nebula.x - cam.x;
    const y = nebula.y - cam.y;
    const grad = ctx.createRadialGradient(x, y, 10, x, y, nebula.radius);
    grad.addColorStop(0, 'rgba(94, 84, 142, 0.30)');
    grad.addColorStop(1, 'rgba(94, 84, 142, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function systemColor(system) {
  const hash = [...system.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return ['#ffd166', '#ff9f7a', '#9ee6ff', '#ffb3c6'][hash % 4];
}

function siteColor(site) {
  switch (site.kind) {
    case SITE_KIND.OCEAN: return PALETTE.planetOcean;
    case SITE_KIND.GAS: return PALETTE.planetGas;
    case SITE_KIND.ICE: return PALETTE.planetIce;
    case SITE_KIND.DESERT: return PALETTE.planetDesert;
    case SITE_KIND.STATION: return PALETTE.station;
    case SITE_KIND.DERELICT: return '#c9ced6';
    case SITE_KIND.ANOMALY: return PALETTE.anomaly;
    case SITE_KIND.BEACON: return '#ffe66d';
    default: return PALETTE.planetRock;
  }
}

function drawChart(ctx, state, cam) {
  const chart = state.chart;
  // Asteroid fields first, under everything else.
  for (const field of chart.fields) {
    const fx = field.x - cam.x;
    const fy = field.y - cam.y;
    ctx.strokeStyle = 'rgba(239, 71, 111, 0.25)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(fx, fy, field.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#6b7280';
    for (const rock of field.rocks) {
      const rx = fx + rock.dx + Math.sin(state.time * rock.spin + rock.phase) * 4;
      const ry = fy + rock.dy + Math.cos(state.time * rock.spin + rock.phase) * 4;
      ctx.beginPath();
      ctx.arc(rx, ry, rock.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const system of chart.systems) {
    if (system.hidden && !system.revealed) continue;
    const sx = system.x - cam.x;
    const sy = system.y - cam.y;
    if (sx < -260 || sx > VIEW.width + 260 || sy < -260 || sy > VIEW.height + 260) continue;
    const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 46);
    glow.addColorStop(0, systemColor(system));
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = systemColor(system);
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(139, 147, 184, 0.35)';
    ctx.beginPath();
    ctx.arc(sx, sy, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = system.charted ? PALETTE.text : PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(system.name + (system.charted ? ' ✓' : ''), sx + 14, sy - 12);
    for (const site of system.sites) {
      const x = site.x - cam.x;
      const y = site.y - cam.y;
      if (site.kind === SITE_KIND.GAS) {
        ctx.strokeStyle = siteColor(site);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, site.radius + 10, (site.radius + 10) * 0.35, -0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      ctx.fillStyle = siteColor(site);
      ctx.beginPath();
      ctx.arc(x, y, site.radius, 0, Math.PI * 2);
      ctx.fill();
      if (site.kind === SITE_KIND.STATION) {
        ctx.strokeStyle = PALETTE.station;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 12, y - 12, 24, 24);
        ctx.lineWidth = 1;
      }
      if (site.surveyed) {
        ctx.strokeStyle = PALETTE.logGood;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, site.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      } else if (site.scanned) {
        ctx.strokeStyle = 'rgba(238, 241, 245, 0.6)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(x, y, site.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(site.name, x + site.radius + 5, y + 4);
    }
  }
  // Autopilot route line.
  const ship = state.ship;
  if (ship.target) {
    ctx.strokeStyle = PALETTE.route;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    ctx.lineTo(ship.target.x - cam.x, ship.target.y - cam.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.route;
    ctx.beginPath();
    ctx.arc(ship.target.x - cam.x, ship.target.y - cam.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scan pulse ring.
  const scanR = currentScanRadius(state);
  if (scanR > 0) {
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x - cam.x, ship.y - cam.y, scanR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawShip(ctx, state, cam) {
  const ship = state.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  const blink = state.invulnerableNow && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting && !blink) {
    ctx.fillStyle = PALETTE.thrust;
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius, -6);
    ctx.lineTo(-SHIP.radius - 16 - Math.random() * 8, 0);
    ctx.lineTo(-SHIP.radius, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = blink ? 'rgba(255, 209, 102, 0.35)' : PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius, -10);
  ctx.lineTo(-SHIP.radius + 5, 0);
  ctx.lineTo(-SHIP.radius, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a0e1e';
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Survey hold ring.
  if (ship.surveyTarget) {
    const t = ship.surveyTarget;
    const tx = t.x - cam.x;
    const ty = t.y - cam.y;
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tx, ty, t.radius + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (ship.surveyProgress / 2.5));
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x, y, w, h);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 5);
  ctx.textAlign = 'left';
}

function drawHud(ctx, state) {
  const res = state.res;
  const x = 16;
  let y = 30;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(8, 8, 268, 158);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(8, 8, 268, 158);
  bar(ctx, x, y, 252, 12, res.fuel / res.fuelMax, PALETTE.fuel, 'FUEL', `${Math.ceil(res.fuel)} / ${res.fuelMax}`);
  y += 34;
  bar(ctx, x, y, 252, 12, res.hull / res.hullMax, PALETTE.hull, 'HULL', `${Math.ceil(res.hull)} / ${res.hullMax}`);
  y += 36;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`Credits  ${res.credits} cr`, x, y);
  ctx.fillText(`Samples  ${res.samples}`, x + 140, y);
  y += 26;
  const dayLeft = Math.max(0, MISSION_DAYS - res.day + 1);
  const dayShown = Math.min(res.day, MISSION_DAYS);
  ctx.fillStyle = dayLeft <= 2 ? PALETTE.logBad : PALETTE.text;
  ctx.fillText(`Day ${dayShown} / ${MISSION_DAYS}  •  ${dayLeft} day${dayLeft === 1 ? '' : 's'} left`, x, y);
  y += 24;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`Systems charted ${res.systemsCharted}  •  Discoveries ${res.discoveries}`, x, y);
}

function drawLogPanel(ctx, state) {
  const x = VIEW.width - 308;
  const y = 8;
  const w = 300;
  const h = 300;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x, y, w, h);
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  ctx.font = `13px ${FONT}`;
  let ly = y + 42;
  for (const entry of state.log.entries) {
    if (ly > y + h - 18) break;
    const color =
      entry.kind === LOG_KIND.GOOD ? PALETTE.logGood
      : entry.kind === LOG_KIND.BAD ? PALETTE.logBad
      : entry.kind === LOG_KIND.WARN ? PALETTE.logWarn
      : PALETTE.muted;
    ctx.fillStyle = color;
    ctx.fillText(`D${entry.day}`, x + 12, ly);
    ctx.fillStyle = PALETTE.text;
    const wrapped = wrapText(ctx, entry.text, w - 52);
    for (const line of wrapped.slice(0, 2)) {
      ctx.fillText(line, x + 48, ly);
      ly += 16;
    }
    ly += 4;
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawMinimap(ctx, state) {
  const w = 190;
  const h = 126;
  const x = VIEW.width - w - 8;
  const y = VIEW.height - h - 8;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x, y, w, h);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  for (const system of state.chart.systems) {
    if (system.hidden && !system.revealed) continue;
    ctx.fillStyle = system.charted ? '#ffd166' : '#8b93a3';
    ctx.beginPath();
    ctx.arc(x + system.x * sx, y + system.y * sy, system.charted ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('CHART', x + 6, y + 13);
}

function drawContextHint(ctx, state) {
  const res = state.res;
  let hint = 'WASD / arrows thrust  •  Click to autopilot  •  Space scan  •  E survey  •  P pause';
  const near = state.nearSite;
  if (near) {
    const d = Math.hypot(near.x - state.ship.x, near.y - state.ship.y);
    if (near.kind === SITE_KIND.STATION && d < 220) {
      hint = `${near.name} — ${kindLabel(near.kind)}  •  F buy fuel (2 cr)  •  R repair hull (3 cr)`;
    } else if (near.surveyed) {
      hint = `${near.name} — surveyed ✓  •  ${kindLabel(near.kind)}`;
    } else if (near.scanned) {
      hint = `${near.name} — ${kindLabel(near.kind)}  •  ${near.kind === 'gas' ? 'Fly close to scoop fuel' : 'Hold E beside it to survey'}`;
    } else {
      hint = `${near.name} — unscanned  •  Space to scan it from afar`;
    }
  } else if (state.scanHintText) {
    hint = `Scan: ${state.scanHintText}`;
  }
  if (res.stranded) hint = 'OUT OF FUEL — rescue tug inbound…';
  if (state.inNebula) hint = 'Nebula — heavy drag, stars dim. Push through or steer around.';
  ctx.font = `600 14px ${FONT}`;
  const w = ctx.measureText(hint).width + 24;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect((VIEW.width - w) / 2, VIEW.height - 34, w, 26);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect((VIEW.width - w) / 2, VIEW.height - 34, w, 26);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW.width / 2, VIEW.height - 16);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ship;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('NOVA CHART', VIEW.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 22px ${FONT}`;
  ctx.fillText('Chart the uncharted. Mind your fuel. Be home by day 12.', VIEW.width / 2, 292);
  ctx.font = `400 16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WASD / arrows — thrust    •    Click — autopilot    •    Space — scan    •    E — survey    •    F / R — trade at depots', VIEW.width / 2, 340);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('Press Enter or click to launch', VIEW.width / 2, 396);
  if (best > 0) {
    ctx.font = `400 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best charter: ${best} points`, VIEW.width / 2, 428);
  }
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  ctx.font = `400 17px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P or Enter to keep flying', VIEW.width / 2, VIEW.height / 2 + 34);
  ctx.textAlign = 'left';
}

function drawDebrief(ctx, state, best) {
  const res = state.res;
  const score = state.score;
  ctx.fillStyle = 'rgba(5, 7, 15, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ship;
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText(state.endReason === 'hull' ? 'HULL BREACHED' : 'CHARTER COMPLETE', VIEW.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(rankTitle(score), VIEW.width / 2, 196);
  ctx.font = `800 40px ${FONT}`;
  ctx.fillStyle = PALETTE.logGood;
  ctx.fillText(`${score} points`, VIEW.width / 2, 250);
  ctx.font = `400 18px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(
    `${res.discoveries} discoveries  •  ${res.samples} samples  •  ${res.credits} credits  •  ${res.systemsCharted} systems charted`,
    VIEW.width / 2, 292,
  );
  ctx.font = `400 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Best charter: ${Math.max(best, score)} points`, VIEW.width / 2, 324);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('Press Enter to fly again', VIEW.width / 2, 372);
  ctx.textAlign = 'left';
}
