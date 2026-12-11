import { SEGMENT_LENGTH, PIT_LANE_LENGTH } from './config.js';
import { getCategoryTracks } from './tracks.js';
import { gameState } from './state.js';

// Datos geométricos de la pista activa (se regeneran al cambiar de circuito)
export const trackGeometry = {
  centerX: [],
  centerY: [],
  curvatures: [],
  rawAngles: [],
  banking: [],
  decorations: [],
  drsZones: [],
  elevations: [],
  pitExits: [],
  auxExits: [],
  bridgeSegments: []
};

function wrapSegmentIndex(segmentIndex, totalSegments = gameState.totalSegments) {
  return ((segmentIndex % totalSegments) + totalSegments) % totalSegments;
}

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function isInTunnel(segmentIndex) {
  const tunnelRange = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex]?.tunnelRange;
  if (!tunnelRange) return false;
  const wrapped = wrapSegmentIndex(segmentIndex);
  return wrapped >= tunnelRange[0] && wrapped <= tunnelRange[1];
}

/**
 * Clasifica un segmento respecto al puente de la pista (cruce en 8 o viaducto costero).
 */
export function getBridgeSegmentInfo(segmentIndex, track = getCategoryTracks(gameState.activeCategoryIndex)[gameState.trackIndex]) {
  const totalSegments = gameState.totalSegments;
  const wrapped = wrapSegmentIndex(segmentIndex, totalSegments);
  const elevation = trackGeometry.elevations[wrapped] || 0;

  // Caso 1: Puente por tramo explícito (ej. Pista 17 Acantilado del Túnel, Pista 18 Marina Nocturna)
  if (track?.bridgeSpan && track?.bridgeHeight) {
    const { start, end, rampLength = 150 } = track.bridgeSpan;
    const center = Math.floor((start + end) / 2);
    const halfSpan = Math.floor((end - start) / 2);
    const inOpenSpan = wrapped >= start && wrapped <= end;
    const inEntryRamp = wrapped >= start - rampLength && wrapped < start;
    const inExitRamp = wrapped > end && wrapped <= end + rampLength;
    const distFromCenter = Math.abs(wrapped - center);

    return {
      hasBridge: true,
      isOpenSpan: inOpenSpan,
      isRamp: inEntryRamp || inExitRamp,
      isCenterTower: inOpenSpan && wrapped === center,
      isPortalTower: inOpenSpan && (wrapped === start + 14 || wrapped === end - 14),
      distFromCenter,
      halfSpan,
      centerSegment: center,
      crossoverUnderSegment: null
    };
  }

  // Caso 2: Puente por cruce en figura 8 (ej. Pista 11 Colinas doradas / Suzuka)
  if (gameState.bridgeCrossover && track?.bridgeHeight) {
    const rawDist = wrapSegmentIndex(wrapped - gameState.bridgeCrossover.hi, totalSegments);
    const signedDist = rawDist > totalSegments / 2 ? rawDist - totalSegments : rawDist;
    const absDist = Math.abs(signedDist);
    const isOpenSpan = absDist <= 170 && elevation > 200;
    const isRamp = !isOpenSpan && elevation > 40;

    return {
      hasBridge: true,
      isOpenSpan,
      isRamp,
      isCenterTower: isOpenSpan && absDist === 0,
      isPortalTower: isOpenSpan && absDist === 155,
      distFromCenter: absDist,
      halfSpan: 170,
      centerSegment: gameState.bridgeCrossover.hi,
      crossoverUnderSegment: gameState.bridgeCrossover.lo
    };
  }

  return {
    hasBridge: false,
    isOpenSpan: false,
    isRamp: false,
    isCenterTower: false,
    isPortalTower: false,
    distFromCenter: 9999,
    halfSpan: 0,
    centerSegment: 0,
    crossoverUnderSegment: null
  };
}

function interpolateCatmullRom(controlPoints, subdivisions = 60) {
  const splinePoints = [];
  const count = controlPoints.length;

  for (let i = 0; i < count; i++) {
    const p0 = controlPoints[(i - 1 + count) % count];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % count];
    const p3 = controlPoints[(i + 2) % count];

    for (let step = 0; step < subdivisions; step++) {
      const t = step / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const point = [0, 1].map(axis =>
        0.5 * (
          2 * p1[axis] +
          (-p0[axis] + p2[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2 +
          (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * t3
        )
      );
      splinePoints.push(point);
    }
  }

  splinePoints.push(splinePoints[0]);
  return splinePoints;
}

function findCrossoverBridge(totalSegments) {
  const { centerX, centerY } = trackGeometry;
  const step = 4;
  const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);

  for (let i = 0; i < totalSegments; i += step) {
    const a = i;
    const b = (i + step) % totalSegments;
    for (let j = i + 250; j < totalSegments - 250; j += step) {
      const c = j;
      const d = (j + step) % totalSegments;
      const intersects =
        ccw(centerX[a], centerY[a], centerX[c], centerY[c], centerX[d], centerY[d]) !==
          ccw(centerX[b], centerY[b], centerX[c], centerY[c], centerX[d], centerY[d]) &&
        ccw(centerX[a], centerY[a], centerX[b], centerY[b], centerX[c], centerY[c]) !==
          ccw(centerX[a], centerY[a], centerX[b], centerY[b], centerX[d], centerY[d]);

      if (intersects) return { lo: i + 2, hi: j + 2 };
    }
  }
  return null;
}

export function buildTrackGeometry(trackIndex) {
  const track = getCategoryTracks(gameState.activeCategoryIndex)[trackIndex];
  const totalSegments = track.lengthSegments;
  const maxCurvature = track.maxCurvature;

  gameState.totalSegments = totalSegments;
  gameState.trackLength = totalSegments * SEGMENT_LENGTH;
  gameState.pitEntrySegment = totalSegments - 140;

  const {
    centerX,
    centerY,
    curvatures,
    rawAngles,
    banking,
    elevations,
    drsZones,
    pitExits,
    auxExits,
    decorations
  } = trackGeometry;

  centerX.length = 0;
  centerY.length = 0;
  curvatures.length = 0;
  rawAngles.length = 0;
  banking.length = 0;

  // 1. Remuestreo uniforme de la spline Catmull-Rom
  const splinePoints = interpolateCatmullRom(track.controlPoints);
  const cumulativeDist = [0];
  for (let i = 1; i < splinePoints.length; i++) {
    const dx = splinePoints[i][0] - splinePoints[i - 1][0];
    const dy = splinePoints[i][1] - splinePoints[i - 1][1];
    cumulativeDist.push(cumulativeDist[i - 1] + Math.hypot(dx, dy));
  }

  const totalSplineLength = cumulativeDist[cumulativeDist.length - 1];
  gameState.mapMetersPerSeg = totalSplineLength / totalSegments;

  let sampleIdx = 0;
  for (let i = 0; i < totalSegments; i++) {
    const targetDist = (totalSplineLength * i) / totalSegments;
    while (cumulativeDist[sampleIdx + 1] < targetDist) sampleIdx++;
    const segSpan = cumulativeDist[sampleIdx + 1] - cumulativeDist[sampleIdx] || 1;
    const frac = (targetDist - cumulativeDist[sampleIdx]) / segSpan;
    centerX.push(splinePoints[sampleIdx][0] + (splinePoints[sampleIdx + 1][0] - splinePoints[sampleIdx][0]) * frac);
    centerY.push(splinePoints[sampleIdx][1] + (splinePoints[sampleIdx + 1][1] - splinePoints[sampleIdx][1]) * frac);
  }

  // 2. Curvatura suavizada y peralte
  const headings = [];
  for (let i = 0; i < totalSegments; i++) {
    const next = (i + 1) % totalSegments;
    headings.push(Math.atan2(centerY[next] - centerY[i], centerX[next] - centerX[i]));
  }

  const deltaAngles = headings.map((angle, i) => {
    let diff = angle - headings[(i - 1 + totalSegments) % totalSegments];
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    return diff;
  });

  const smoothedCurvatures = deltaAngles.map((_, i) => {
    let sum = 0;
    for (let offset = -20; offset <= 20; offset++) {
      sum += deltaAngles[(i + offset + totalSegments) % totalSegments];
    }
    return sum / 41;
  });

  let maxAbsoluteCurvature = 0;
  for (let i = 0; i < smoothedCurvatures.length; i++) {
    const absCurvature = Math.abs(smoothedCurvatures[i]);
    if (absCurvature > maxAbsoluteCurvature) maxAbsoluteCurvature = absCurvature;
  }
  const curvatureScale = maxCurvature / maxAbsoluteCurvature;
  smoothedCurvatures.forEach(curv => {
    curvatures.push(curv * curvatureScale);
    rawAngles.push(curv);
  });

  const bankingMultiplier = track.banked ? 0.24 : 0.04;
  for (let i = 0; i < totalSegments; i++) {
    banking.push(Math.max(-0.32, Math.min(0.32, curvatures[i] * bankingMultiplier)));
  }

  // 3. Elevaciones y puentes (viaductos por tramo o cruces en 8)
  elevations.length = 0;
  gameState.bridgeCrossover = null;
  for (let i = 0; i < totalSegments; i++) {
    elevations.push(track.elevationFn ? track.elevationFn(i / totalSegments) : 0);
  }

  if (track.bridgeSpan && track.bridgeHeight) {
    const { start, end, rampLength = 150 } = track.bridgeSpan;
    for (let i = 0; i < totalSegments; i++) {
      let blend = 0;
      if (i >= start && i <= end) {
        blend = 1;
      } else if (i >= start - rampLength && i < start) {
        blend = smoothstep(start - rampLength, start, i);
      } else if (i > end && i <= end + rampLength) {
        blend = 1 - smoothstep(end, end + rampLength, i);
      }
      if (blend > 0) {
        // Suave arco extra en el centro del puente colgante
        const spanCenter = (start + end) * 0.5;
        const spanHalf = (end - start) * 0.5;
        const archRatio = Math.max(0, 1 - Math.pow((i - spanCenter) / Math.max(1, spanHalf), 2));
        const bridgeTargetHeight = track.bridgeHeight + 1100 * archRatio * blend;
        elevations[i] = elevations[i] * (1 - blend) + bridgeTargetHeight * blend;
      }
    }
  } else if (track.bridgeHeight) {
    const crossover = findCrossoverBridge(totalSegments);
    if (crossover) {
      gameState.bridgeCrossover = crossover;
      for (let i = 0; i < totalSegments; i++) {
        let distFromBridge = Math.abs(i - crossover.hi);
        distFromBridge = Math.min(distFromBridge, totalSegments - distFromBridge);
        const rampFactor = Math.max(0, Math.min(1, (distFromBridge - 110) / 320));
        elevations[i] = track.bridgeHeight * (1 - rampFactor * rampFactor * (3 - 2 * rampFactor));
      }
    }
  }

  // 4. Zonas DRS (las 2 rectas más largas)
  drsZones.length = 0;
  const straightThreshold = 0.1 * maxCurvature + 0.05;
  const straightRuns = [];
  let runStart = -1;
  for (let i = 0; i <= totalSegments; i++) {
    const isStraight = i < totalSegments && Math.abs(curvatures[i]) < straightThreshold;
    if (isStraight && runStart < 0) runStart = i;
    if (!isStraight && runStart >= 0) {
      if (i - runStart >= 70) straightRuns.push([runStart + 8, i - 8]);
      runStart = -1;
    }
  }
  straightRuns.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  straightRuns.slice(0, 2).forEach(zone => drsZones.push(zone));

  pitExits.length = 0;

  // 4b. Salidas auxiliares de escape para autos con daños leves (no son boxes)
  auxExits.length = 0;
  const auxLength = 42;
  const tunnelRange = track.tunnelRange;
  const isValidAuxStart = startSeg => {
    for (let k = -8; k <= auxLength + 8; k++) {
      const segIdx = wrapSegmentIndex(startSeg + k, totalSegments);
      const bridgeInfo = getBridgeSegmentInfo(segIdx, track);
      if (bridgeInfo.isOpenSpan || bridgeInfo.isRamp || Math.abs(elevations[segIdx] || 0) > 650) return false;
      if (tunnelRange && segIdx >= tunnelRange[0] - 15 && segIdx <= tunnelRange[1] + 15) return false;
      const pitOff = wrapSegmentIndex(segIdx - gameState.pitEntrySegment, totalSegments);
      if (pitOff < PIT_LANE_LENGTH + 35 || pitOff > totalSegments - 35) return false;
    }
    return true;
  };
  for (const fraction of [0.2, 0.42, 0.64, 0.82]) {
    const targetSeg = Math.floor(totalSegments * fraction);
    for (let step = 0; step < 360; step += 12) {
      let placed = false;
      for (const dir of [1, -1]) {
        const candidate = wrapSegmentIndex(targetSeg + dir * step, totalSegments);
        if (isValidAuxStart(candidate)) {
          const overlaps = auxExits.some(ex => Math.abs(ex.start - candidate) < 160);
          if (!overlaps) {
            auxExits.push({
              start: candidate,
              end: (candidate + auxLength) % totalSegments,
              length: auxLength,
              side: auxExits.length % 2 === 0 ? 1 : -1
            });
            placed = true;
            break;
          }
        }
      }
      if (placed) break;
    }
  }

  // 5. Lista de segmentos de puente y decoración lateral (evitando túneles, puentes altos y entradas a boxes)
  const bridgeSegments = trackGeometry.bridgeSegments;
  bridgeSegments.length = 0;
  decorations.length = 0;
  for (let i = 0; i < totalSegments; i++) {
    const items = [];
    const nearTunnel = tunnelRange && i >= tunnelRange[0] - 14 && i <= tunnelRange[1] + 14;
    const bridgeInfo = getBridgeSegmentInfo(i, track);
    const nearBridge = bridgeInfo.isOpenSpan || bridgeInfo.isRamp;
    if (nearBridge && elevations[i] > 20) bridgeSegments.push(i);

    let nearCrossoverUnder = false;
    if (gameState.bridgeCrossover) {
      const distUnder = Math.abs(wrapSegmentIndex(i - gameState.bridgeCrossover.lo, totalSegments));
      nearCrossoverUnder = Math.min(distUnder, totalSegments - distUnder) <= 18;
    }

    if (!nearTunnel && !nearBridge && !nearCrossoverUnder && i % 5 === 0 && elevations[i] < 1900) {
      const hash1 = ((i * 2654435761) >>> 0) / 4294967296;
      const hash2 = (((i * 40503 + 7) >>> 0) % 1000) / 1000;
      const side = i % 10 === 0 ? -1 : 1;
      items.push({ x: side * (1.45 + hash1 * 0.9), type: Math.floor(hash2 * 3) });
      if (hash2 > 0.55) {
        items.push({ x: -side * (1.6 + hash1 * 0.8), type: Math.floor(hash1 * 3) });
      }
    }

    if (!nearTunnel && !nearBridge && (i < 50 || i >= totalSegments - 30) && i % 4 === 0) {
      items.push({ x: 2.05, type: 9 }, { x: -2.05, type: 9 });
    }

    const pitOffset = wrapSegmentIndex(i - gameState.pitEntrySegment, totalSegments);
    const isPitZone = pitOffset < PIT_LANE_LENGTH + 12 || pitOffset > totalSegments - 16;
    const inPitExit = pitExits.some(ex => wrapSegmentIndex(i - ex.start, totalSegments) < ex.length + 8);
    decorations.push((isPitZone || inPitExit) ? items.filter(dec => dec.x < 0) : items);
  }
}

export function sampleTrackAt(segmentFloat, lateralOffset) {
  const totalSegments = gameState.totalSegments;
  const { centerX, centerY } = trackGeometry;
  const baseIdx = Math.floor(segmentFloat);
  const frac = segmentFloat - baseIdx;
  const idxA = wrapSegmentIndex(baseIdx, totalSegments);
  const idxB = (idxA + 1) % totalSegments;
  const tangent = Math.atan2(centerY[idxB] - centerY[idxA], centerX[idxB] - centerX[idxA]);
  const halfWidth = 10 * gameState.mapMetersPerSeg;

  return [
    centerX[idxA] + (centerX[idxB] - centerX[idxA]) * frac - Math.sin(tangent) * lateralOffset * halfWidth,
    centerY[idxA] + (centerY[idxB] - centerY[idxA]) * frac + Math.cos(tangent) * lateralOffset * halfWidth,
    tangent
  ];
}

export function getTrackTangent(trackPos) {
  const totalSegments = gameState.totalSegments;
  const { centerX, centerY } = trackGeometry;
  const idxA = Math.floor(trackPos / SEGMENT_LENGTH) % totalSegments;
  const idxB = (idxA + 1) % totalSegments;
  return Math.atan2(centerY[idxB] - centerY[idxA], centerX[idxB] - centerX[idxA]);
}
