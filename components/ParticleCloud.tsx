"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  MaxEquation,
  NormalBlending,
  OneFactor,
  ShaderMaterial,
  ZeroFactor,
} from "three";
import type { CinematicController } from "../lib/cinematicController";
import type { ParticleFormation } from "../lib/formationTypes";

export interface ParticleCloudProps {
  voidFormation: ParticleFormation;
  portraitFormation?: ParticleFormation;
  mindFormation?: ParticleFormation;
  explorationFormation?: ParticleFormation;
  connectionFormation?: ParticleFormation;
  creationFormation?: ParticleFormation;
  controller: CinematicController;
  referenceDistance: number;
  reducedMotion: boolean;
  pointSizeScale?: number;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aMeta;
attribute vec3 aVoidPos;
attribute vec4 aVoidMeta;
attribute vec3 aShardPivot;
attribute vec4 aShardMeta;
attribute vec3 aTargetPos;
attribute vec4 aTargetMeta;
attribute vec3 aExplorePos;
attribute vec4 aExploreMeta;
attribute vec3 aConnectPos;
attribute vec4 aConnectMeta;
attribute vec3 aCreatePos;
attribute vec4 aCreateMeta;

uniform float uTime;
uniform float uTimeline;
uniform float uHasPortrait;
uniform float uHasExploration;
uniform float uHasConnection;
uniform float uHasCreation;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uRefDist;
uniform float uAspect;

varying float vIntensity;

vec3 rotateAroundAxis(vec3 v, vec3 axis, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
}

vec3 solarToWorld(vec3 sp, float rotAngle) {
  // 1. Spin smoothly around solar polar Y-axis
  float cy = cos(rotAngle);
  float sy = sin(rotAngle);
  vec3 spun = vec3(sp.x * cy - sp.z * sy, sp.y, sp.x * sy + sp.z * cy);
  // 2. Apply clean 32-degree architectural 3D orbital tilt toward camera
  float tiltX = 0.56;
  float cx = cos(tiltX);
  float sx = sin(tiltX);
  vec3 tiltedX = vec3(spun.x, spun.y * cx - spun.z * sx, spun.y * sx + spun.z * cx);
  float tiltZ = -0.14;
  float cz = cos(tiltZ);
  float sz = sin(tiltZ);
  return vec3(
    tiltedX.x * cz - tiltedX.y * sz + 0.04,
    tiltedX.x * sz + tiltedX.y * cz + 0.03,
    tiltedX.z
  );
}

void main() {
  float voidLum = aVoidMeta.x;
  float voidSize = aVoidMeta.y;
  float voidDepth = aVoidMeta.z;
  float seed = aVoidMeta.w;

  float lum1 = aMeta.x;
  float size1 = aMeta.y;
  float escape1 = aMeta.z;
  float hierarchy = aMeta.w;

  float shardSeed = aShardMeta.x;
  float crackProx = aShardMeta.y;
  float shardDelay = aShardMeta.z;

  float lum2 = aTargetMeta.x;
  float size2 = aTargetMeta.y;
  float coreWeight = aTargetMeta.z;
  float arcU = aTargetMeta.w;

  float lum3 = aExploreMeta.x;
  float size3 = aExploreMeta.y;
  float clusterId = aExploreMeta.z;
  float layerDepth = aExploreMeta.w;

  float lum4 = aConnectMeta.x;
  float size4 = aConnectMeta.y;
  float revealOrder = aConnectMeta.z;
  float flowU = aConnectMeta.w;

  float lum5 = aCreateMeta.x;
  float size5 = aCreateMeta.y;
  float moduleRole = aCreateMeta.z;
  float buildOrder = aCreateMeta.w;

  // =====================================================================
  // PHASE 01-02 (0.0s - 10.2s): Infinite Void -> Complete Disappearance
  // Zero portrait silhouette during dialogue lines 1 & 2.
  // =====================================================================
  vec3 voidDrift = vec3(
    sin(uTime * 0.22 + seed * 41.7 + aVoidPos.y * 0.7),
    cos(uTime * 0.18 + seed * 37.3 + aVoidPos.x * 0.6),
    sin(uTime * 0.16 + seed * 53.1 + aVoidPos.z * 0.5)
  ) * (0.14 + 0.18 * voidDepth) * uMotionScale;

  vec3 voidPos = aVoidPos + voidDrift;
  float voidVis = 1.0 - smoothstep(7.85 + seed * 0.45, 9.05, uTimeline);

  // =====================================================================
  // PHASE 04-05 (14.1s - 20.8s): Edge Entry from All Sides -> Portrait
  // Particles originate just outside top, bottom, left, right & 4 corners.
  // =====================================================================
  float zone = floor(fract(seed * 13.71) * 8.0);
  float along = fract(seed * 37.39) * 2.0 - 1.0;
  float along2 = fract(seed * 91.13);
  float edgeZ = (fract(seed * 71.97) - 0.5) * 2.8;
  float over = 1.05 + fract(seed * 53.17) * 0.45;

  vec3 edgeOrigin;
  if (zone < 1.0) {
    edgeOrigin = vec3(along * 2.65, 1.95 * over, edgeZ);
  } else if (zone < 2.0) {
    edgeOrigin = vec3(along * 2.65, -1.95 * over, edgeZ);
  } else if (zone < 3.0) {
    edgeOrigin = vec3(-2.85 * over, along * 1.85, edgeZ);
  } else if (zone < 4.0) {
    edgeOrigin = vec3(2.85 * over, along * 1.85, edgeZ);
  } else {
    float sx = (zone < 6.0) ? -1.0 : 1.0;
    float sy = (mod(zone, 2.0) < 0.5) ? -1.0 : 1.0;
    edgeOrigin = vec3(sx * (2.65 + abs(along) * 0.95), sy * (1.85 + along2 * 0.75), edgeZ);
  }

  float eStart = max(14.12, mix(14.18, 15.65, hierarchy) + (seed - 0.5) * 0.42);
  float eEnd   = max(eStart + 1.8, mix(16.9, 20.45, hierarchy) + (seed - 0.5) * 0.35);
  float entryT = smoothstep(eStart, eEnd, uTimeline) * uHasPortrait;
  float entryVis = smoothstep(eStart - 0.04, eStart + 0.25, uTimeline) * uHasPortrait;

  vec3 toPortrait = position - edgeOrigin;
  vec3 curveAxis = normalize(vec3(
    sin(seed * 17.31) * 0.55,
    cos(seed * 11.93) * 0.65 + 0.4,
    sin(seed * 29.17) * 0.55
  ));
  vec3 perpDir = normalize(cross(normalize(toPortrait + vec3(0.0001)), curveAxis) + vec3(0.0001));
  vec3 entryArc = perpDir * length(toPortrait) * (0.14 + 0.16 * seed) * sin(entryT * 3.14159265) * uMotionScale;
  vec3 portraitEntryPos = mix(edgeOrigin, position, entryT) + entryArc;

  // =====================================================================
  // PHASE 07 (29.8s - 33.0s): Chiseled 3D Sculptural Portrait Fracture
  // Particles separate into 28 cohesive Voronoi fragments with subtle tilt.
  // =====================================================================
  float fracStart = 29.8 + shardDelay * 1.1;
  float fracT = smoothstep(fracStart, 32.95, uTimeline);
  float fracAngle = fracT * (0.16 + 0.26 * shardSeed) * (shardSeed > 0.5 ? 1.0 : -1.0) * uMotionScale;
  vec3 rotAxis = normalize(vec3(
    sin(shardSeed * 19.3 + 0.5),
    cos(shardSeed * 27.1 + 0.3),
    sin(shardSeed * 41.7)
  ));
  vec3 localShardOffset = portraitEntryPos - aShardPivot;
  vec3 rotatedOffset = rotateAroundAxis(localShardOffset, rotAxis, fracAngle);
  vec3 sepDir = normalize(aShardPivot - vec3(0.0, 0.04, -0.38) + vec3(0.0, 0.0, 0.0001));
  vec3 sepPush = sepDir * (0.44 + 0.52 * (1.0 - shardDelay)) * fracT;
  vec3 fracturedPos = aShardPivot + rotatedOffset + sepPush;

  // =====================================================================
  // PHASE 08-09 (33.0s - 39.8s): Fragment Unravel -> Flowing Threads -> Mind
  // =====================================================================
  float unravelStart = 32.9 + shardSeed * 0.85;
  float unravelEnd   = 36.2 + seed * 0.65;
  float unravelT = smoothstep(unravelStart, unravelEnd, uTimeline);

  float mindStart = mix(36.3, 35.4, coreWeight);
  float mindEnd   = mix(39.8, 38.6, coreWeight);
  float mindT = smoothstep(mindStart, mindEnd, uTimeline);

  // Flowing 3D neural thread ribbon offset bridging fractured shards into Mind splines
  float threadBell = sin(smoothstep(32.9, 39.8, uTimeline) * 3.14159265);
  float streamId = floor(arcU * 18.0);
  float ribbonAngle = streamId * 0.628 + unravelT * 3.6 + shardSeed * 4.2;
  vec3 threadOffset = vec3(
    sin(ribbonAngle + aTargetPos.y * 1.5) * 0.44,
    cos(ribbonAngle * 0.9 + aTargetPos.x * 1.6) * 0.32 + 0.05,
    sin(streamId * 1.9 + mindT * 4.0) * 0.38
  ) * threadBell * (1.0 - 0.25 * coreWeight);

  vec3 mindFlowPos = mix(fracturedPos, aTargetPos, mindT) + threadOffset;

  // =====================================================================
  // SCENE 3 (48.2s - 74.0s): Exploration — Technology Solar System
  // Phase B Neural Expansion -> Phase C Infinite Space ->
  // Phase D Discovery (Heliocentric Tech Domains) -> Phase E Curiosity Hold
  // =====================================================================
  float releaseStart = max(48.25, mix(49.8, 48.45, 1.0 - coreWeight) + (seed - 0.5) * 0.42);
  float expandT = smoothstep(releaseStart, 53.8, uTimeline) * uHasExploration;

  float streamAngle = seed * 12.566 + layerDepth * 6.283 + arcU * 3.14159;
  vec3 streamTarget = vec3(
    cos(streamAngle) * (1.85 + 1.25 * layerDepth) + (aExplorePos.x * 0.25),
    sin(streamAngle * 0.85 + seed * 4.3) * (1.05 + 0.65 * (1.0 - coreWeight)),
    (layerDepth - 0.5) * 3.8 + sin(streamAngle * 1.4 + seed * 7.1) * 0.55
  );
  vec3 expandArc = vec3(
    sin(seed * 19.1 + arcU * 6.283),
    cos(seed * 13.7 + arcU * 4.18),
    sin(seed * 27.3)
  ) * 0.42 * sin(expandT * 3.14159265) * uMotionScale;

  float inUniverse = smoothstep(49.2, 53.8, uTimeline) * (1.0 - smoothstep(59.4, 66.2, uTimeline)) * uHasExploration;
  vec3 universeDrift = vec3(
    sin(uTime * 0.19 + seed * 17.3 + streamTarget.y * 0.8),
    cos(uTime * 0.16 + seed * 13.9 + streamTarget.x * 0.7),
    sin(uTime * 0.14 + seed * 23.1 + streamTarget.z * 0.5)
  ) * (0.14 + 0.14 * layerDepth) * uMotionScale * inUniverse;

  vec3 universePos = mix(mindFlowPos, streamTarget, expandT) + expandArc + universeDrift;

  float clusterStart = (clusterId < 0.1)
    ? 57.6 + seed * 1.6
    : mix(58.8, 63.1, (clusterId - 0.25) / 0.75) + (seed - 0.5) * 0.85;
  float clusterEnd = clusterStart + mix(3.3, 4.1, seed);
  float clusterT = smoothstep(clusterStart, clusterEnd, uTimeline) * uHasExploration;

  vec3 settleArc = vec3(
    cos(seed * 23.4 + clusterId * 6.28),
    sin(seed * 17.9 + layerDepth * 3.14),
    cos(seed * 31.1)
  ) * 0.34 * sin(clusterT * 3.14159265) * uMotionScale;

  // Authentic smooth Keplerian orbital speeds per solar ring (inner rings glide faster than outer)
  float orbitSpeed = 0.018;
  if (clusterId > 0.18 && clusterId < 0.32) {
    orbitSpeed = 0.042; // Central Sun gyroscopic turn
  } else if (clusterId >= 0.32 && clusterId < 0.48) {
    orbitSpeed = 0.135; // Orbit 1: Chip Satellite
  } else if (clusterId >= 0.48 && clusterId < 0.64) {
    orbitSpeed = 0.098; // Orbit 2: AI Cluster
  } else if (clusterId >= 0.64 && clusterId < 0.79) {
    orbitSpeed = 0.072; // Orbit 3: Modular Stack
  } else if (clusterId >= 0.79 && clusterId < 0.93) {
    orbitSpeed = 0.052; // Orbit 4: Harmonic Telemetry
  } else if (clusterId >= 0.93) {
    orbitSpeed = 0.036; // Orbit 5: Geodesic Innovation Lens
  }

  // Calmly settle orbital phase before Scene 4 Connection begins so transitions stay silky smooth
  float calmForConnect = 1.0 - smoothstep(73.2, 76.8, uTimeline);
  float orbitPhase = smoothstep(58.5, 64.5, uTimeline) * (uTime * 0.52 + uTimeline * 0.10) * orbitSpeed * uMotionScale * calmForConnect;
  vec3 solarWorldPos = solarToWorld(aExplorePos, orbitPhase);

  // Subtle ambient telemetry shimmer inside Sun & orbital dust without chaotic jitter
  float curiosityLive = smoothstep(64.5, 69.0, uTimeline) * uHasExploration * uMotionScale * calmForConnect;
  vec3 solarMicroMotion = vec3(0.0);
  if (clusterId < 0.1) {
    solarMicroMotion = vec3(0.0, sin(uTime * 0.35 + seed * 18.0) * 0.012, 0.0) * curiosityLive;
  } else if (clusterId < 0.32) {
    solarMicroMotion = normalize(solarWorldPos + vec3(0.0001)) * sin(uTime * 0.85 + seed * 12.0) * 0.004 * curiosityLive;
  } else {
    solarMicroMotion = vec3(0.0, sin(uTime * 0.55 + clusterId * 12.56) * 0.006, 0.0) * curiosityLive;
  }

  vec3 exploreFinalPos = mix(universePos, solarWorldPos + solarMicroMotion, clusterT) + settleArc;

  // =====================================================================
  // SCENE 4 (74.0s - 93.0s): Connection
  // Phase A Realization -> Phase B Connecting Ideas -> Phase C Purpose
  // =====================================================================
  float connStart = max(74.15, mix(74.55, 86.9, revealOrder) + (seed - 0.5) * 0.72);
  float connEnd   = connStart + mix(4.2, 3.4, revealOrder);
  float connT = smoothstep(connStart, connEnd, uTimeline) * uHasConnection;

  // Quiet Exploration motion as Connection realization stabilizes into purposeful direction
  float realignCalm = smoothstep(74.0, 77.5, uTimeline);
  vec3 calmedExplorePos = mix(exploreFinalPos, solarWorldPos, realignCalm * uHasConnection);

  vec3 connArcDir = normalize(cross(normalize(aConnectPos - calmedExplorePos + vec3(0.0001)), vec3(0.18, 0.92, 0.34)) + vec3(0.0001));
  vec3 connArc = connArcDir * length(aConnectPos - calmedExplorePos) * 0.14 * sin(connT * 3.14159265) * uMotionScale;

  float connLive = smoothstep(76.5, 84.0, uTimeline) * uHasConnection * uMotionScale;
  vec3 connBreath = vec3(
    sin(uTime * 0.44 + seed * 15.7 + aConnectPos.y * 2.1),
    cos(uTime * 0.38 + seed * 11.3 + aConnectPos.x * 2.0),
    sin(uTime * 0.40 + seed * 19.1)
  ) * (0.006 + 0.012 * (1.0 - flowU)) * connLive;

  vec3 connectFinalPos = mix(calmedExplorePos, aConnectPos + connBreath, connT) + connArc;

  // =====================================================================
  // SCENE 5 (93.0s - 114.5s): Creation
  // Phase A Experiments -> Phase B Projects -> Phase C Learn / Fail / Improve / Create
  // =====================================================================
  float createStart = max(93.15, mix(93.45, 102.2, buildOrder) + (seed - 0.5) * 0.65);
  float createEnd   = createStart + mix(3.8, 3.2, buildOrder);
  float createT = smoothstep(createStart, createEnd, uTimeline) * uHasCreation;

  float isFailWing = step(0.78, moduleRole) * (1.0 - step(0.92, moduleRole));
  float failBell = sin(smoothstep(106.1, 108.5, uTimeline) * 3.14159265) * isFailWing * uHasCreation;
  float improveSettle = smoothstep(107.6, 111.0, uTimeline) * uHasCreation;

  vec3 failOffset = vec3(
    sin(seed * 23.1 + 0.4),
    cos(seed * 17.7 + 0.8) * 0.7 + 0.3,
    sin(seed * 31.3)
  ) * (0.14 + 0.12 * seed) * failBell;

  vec3 createArcDir = normalize(cross(normalize(aCreatePos - connectFinalPos + vec3(0.0001)), vec3(-0.22, 0.90, 0.38)) + vec3(0.0001));
  vec3 createArc = createArcDir * length(aCreatePos - connectFinalPos) * 0.11 * sin(createT * 3.14159265) * uMotionScale;

  float createLive = smoothstep(101.0, 108.5, uTimeline) * uHasCreation * uMotionScale;
  vec3 createBreath = vec3(
    sin(uTime * 0.36 + seed * 14.3 + aCreatePos.y * 2.2),
    cos(uTime * 0.32 + seed * 10.9 + aCreatePos.x * 2.1),
    sin(uTime * 0.34 + seed * 18.7)
  ) * 0.005 * createLive;

  vec3 createFinalPos = mix(connectFinalPos, aCreatePos + failOffset + createBreath, createT) + createArc;

  // =====================================================================
  // SCENE 6 (114.5s - 158.0s): The Next Spark
  // Continuous release -> Open reflection -> Spiral return -> Single luminous particle
  // =====================================================================
  float isFinalSpark = 1.0 - step(0.0001, seed);
  float sparkReleaseStart = max(114.6, mix(115.2, 121.4, 1.0 - buildOrder) + (seed - 0.5) * 0.55);
  float sparkReleaseT = smoothstep(sparkReleaseStart, sparkReleaseStart + 4.4, uTimeline) * uHasCreation;

  vec3 sparkReleaseTarget = aCreatePos * vec3(1.48 + seed * 0.42, 1.28 + (seed - 0.35) * 0.48, 1.35)
    + vec3(
      (fract(seed * 17.31) - 0.5) * 1.45,
      (fract(seed * 23.79) - 0.38) * 0.95,
      (seed - 0.5) * 1.65
    );
  float openDriftMask = sparkReleaseT * (1.0 - smoothstep(139.0, 146.5, uTimeline)) * uMotionScale;
  vec3 sparkOpenDrift = vec3(
    sin(uTime * 0.16 + seed * 19.3),
    cos(uTime * 0.13 + seed * 14.7),
    sin(uTime * 0.14 + seed * 23.1)
  ) * (0.13 + 0.09 * seed) * openDriftMask;

  vec3 sparkLoosePos = mix(createFinalPos, sparkReleaseTarget, sparkReleaseT) + sparkOpenDrift;

  float convergeStart = max(131.5, mix(131.8, 139.8, seed));
  float convergeT = smoothstep(convergeStart, convergeStart + 7.2, uTimeline) * uHasCreation;
  vec3 sparkFocalCenter = vec3(0.0, 0.06, 0.0);
  vec3 toCenter = sparkFocalCenter - sparkLoosePos;
  vec3 spiralTan = normalize(cross(normalize(toCenter + vec3(0.0001)), vec3(0.0, 1.0, 0.25)) + vec3(0.0001));
  vec3 convergeArc = spiralTan * length(toCenter) * 0.22 * sin(convergeT * 3.14159265) * uMotionScale * (1.0 - isFinalSpark);
  vec3 finalSparkHover = vec3(
    sin(uTime * 0.52) * 0.004 * uMotionScale * isFinalSpark,
    sin(uTime * 0.86) * 0.007 * uMotionScale * isFinalSpark,
    0.0
  );
  vec3 sparkFinalPos = mix(sparkLoosePos, sparkFocalCenter + finalSparkHover, convergeT) + convergeArc;

  // =====================================================================
  // PHASE F (155.3s - 161.2s): Particle Closing & Main Page Hero Formation
  // Only begins after "Is just the beginning." (ends 155.0s) is completely finished.
  // =====================================================================
  float inPageForm = smoothstep(155.25, 155.45, uTimeline) * uHasPortrait * uHasCreation;
  float closeInT = smoothstep(155.3, 156.5, uTimeline) * uHasPortrait * uHasCreation;
  float closeRingR = 0.06 + 0.14 * fract(seed * 37.3);
  float closeAng = seed * 31.4159;
  vec3 closedSeedPos = sparkFocalCenter + vec3(
    cos(closeAng) * closeRingR,
    sin(closeAng * 0.7) * closeRingR * 0.7,
    sin(seed * 19.7) * 0.08
  );

  float pageFormStart = 156.4 + seed * 0.95;
  float pageFormT = smoothstep(pageFormStart, min(161.0, pageFormStart + 3.4), uTimeline) * uHasPortrait * uHasCreation;

  float isHeroBg = step(0.86, seed);
  float isDesktopAspect = step(1.0, uAspect);
  float heroScale = mix(0.66, 0.72, isDesktopAspect);
  vec3 heroShift = mix(vec3(0.0, 0.56, 0.0), vec3(0.88, -0.02, 0.0), isDesktopAspect);
  vec3 heroPortraitTarget = position * heroScale + heroShift;
  vec3 heroBgTarget = aVoidPos * vec3(1.18, 0.96, 0.45);
  vec3 heroPageTarget = mix(heroPortraitTarget, heroBgTarget, isHeroBg);

  vec3 heroSweepArc = vec3(
    cos(seed * 21.3 + position.y * 2.0),
    sin(seed * 17.9 + position.x * 2.0),
    sin(seed * 29.1)
  ) * 0.22 * sin(pageFormT * 3.14159265) * uMotionScale;

  // Match settled portrait micro-life ("moving particles, still portrait")
  float heroStillBreath = sin(uTime * 0.48 + seed * 9.4247 + position.y * 1.1) * 0.0014 * uMotionScale * pageFormT;
  heroPageTarget.z += heroStillBreath;

  vec3 closedOrSeedPos = mix(sparkFinalPos, closedSeedPos, closeInT);
  vec3 pageFormationPos = mix(closedOrSeedPos, heroPageTarget, pageFormT) + heroSweepArc;

  // Select Void vs Portrait->Mind->Exploration->Connection->Creation->NextSpark->PageFormation seamlessly
  float postBlackout = step(14.0, uTimeline);
  float inExplore = smoothstep(48.15, 48.25, uTimeline) * uHasExploration;
  float inConnect = smoothstep(73.95, 74.15, uTimeline) * uHasConnection;
  float inCreate  = smoothstep(93.0, 93.15, uTimeline) * uHasCreation;
  float inSpark   = smoothstep(114.45, 114.65, uTimeline) * uHasCreation;
  vec3 scene3OrEarlier = mix(mindFlowPos, exploreFinalPos, inExplore);
  vec3 scene4OrEarlier = mix(scene3OrEarlier, connectFinalPos, inConnect);
  vec3 scene5OrEarlier = mix(scene4OrEarlier, createFinalPos, inCreate);
  vec3 scene6OrEarlier = mix(scene5OrEarlier, sparkFinalPos, inSpark);
  vec3 postBlackoutPos = mix(scene6OrEarlier, pageFormationPos, inPageForm);
  vec3 pos = mix(voidPos, postBlackoutPos, postBlackout);

  // =====================================================================
  // Ambient Micro-Motion (settled Portrait & Mind Hold)
  // =====================================================================
  float settledPortrait = smoothstep(0.85, 1.0, entryT) * (1.0 - smoothstep(29.8, 31.0, uTimeline));
  float mindState = smoothstep(38.4, 39.8, uTimeline) * (1.0 - smoothstep(48.1, 50.5, uTimeline));
  float coreBreath = sin(uTime * 0.55 + pos.y * 1.7 + seed * 6.2831) * 0.0026 * uMotionScale * max(settledPortrait, mindState);
  float escapeDrift = settledPortrait * escape1 * (
    0.012 * sin(uTime * 0.75 + seed * 12.566) +
    0.008 * cos(uTime * 0.45 + seed * 9.42)
  ) * uMotionScale;
  float mindDrift = mindState * 0.0032 * sin(uTime * 0.65 + arcU * 6.2831 + seed * 12.566) * uMotionScale;

  pos.x += sign(pos.x + 0.0001) * escapeDrift * 0.65 + mindDrift * 0.7;
  pos.y += coreBreath + escapeDrift * 0.45 + mindDrift * 0.5;
  pos.z += coreBreath * 0.85 + mindDrift;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = max(0.75, -mvPosition.z);
  float perspectiveScale = uRefDist / dist;

  float targetSize = mix(size1, size2 * 0.84, mindT);
  float exploreSize = mix(0.62 + 0.34 * layerDepth, size3 * 0.92, clusterT);
  targetSize = mix(targetSize, exploreSize, expandT);
  targetSize = mix(targetSize, size4 * 0.94, connT);
  targetSize = mix(targetSize, size5 * 0.96, createT);
  float sparkOpenSize = mix(0.55, 0.95, 1.0 - seed);
  targetSize = mix(targetSize, sparkOpenSize, sparkReleaseT);
  float finalSparkHoldT = smoothstep(145.5, 148.8, uTimeline) * uHasCreation;
  targetSize = mix(targetSize, mix(0.32, 2.55, isFinalSpark), finalSparkHoldT);
  targetSize = mix(targetSize, mix(size1 * 0.92, 0.56, isHeroBg), pageFormT);
  float activeSize = mix(voidSize, targetSize, postBlackout);
  float flowShrink = 1.0 - 0.2 * threadBell;
  // High-definition size stratification: whisper-fine ambient grain (~0.95px) vs luminous focal points (~2.9px+)
  float refinedSize = pow(clamp(activeSize, 0.22, 1.85), 1.24);
  float basePx = mix(0.96, 2.96, clamp(refinedSize * 0.62, 0.0, 1.25)) * uPixelRatio * uPointScale * flowShrink;
  gl_PointSize = clamp(basePx * perspectiveScale, 0.9, 7.6);

  // =====================================================================
  // Luminance & Strict Blackout Visibility
  // =====================================================================
  float voidFadeIn = 0.78 + 0.22 * smoothstep(0.0, 0.45, uTimeline);
  float preBlackoutLum = voidLum * voidVis * voidFadeIn;

  float basePortraitLum = lum1 * entryVis;
  float crackGlow = crackProx * smoothstep(29.8, 30.7, uTimeline) * (1.0 - smoothstep(32.2, 33.8, uTimeline)) * 0.24;
  float signalPulse = mindState * smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.35 + seed * 25.13)) * 0.24 * uMotionScale;
  float threadSpark = threadBell * (0.08 + 0.14 * smoothstep(0.7, 1.0, sin(seed * 31.4 + uTime * 1.8))) * uMotionScale;
  float mindAndPortraitLum = mix(basePortraitLum + crackGlow, lum2 + signalPulse, mindT) + threadSpark;

  float universeLum = mix(0.20, 0.64, layerDepth) * (0.72 + 0.28 * sin(seed * 41.2));
  // Subtle Keplerian sun/node telemetry pulse across Solar System orbits
  float solarPulse = (clusterId >= 0.20)
    ? smoothstep(0.76, 1.0, sin(uTime * 1.25 - length(aExplorePos) * 6.5 + clusterId * 18.85)) * 0.16 * uMotionScale
    : 0.0;
  float exploreTargetLum = mix(universeLum, lum3 + solarPulse, clusterT);

  // Directed inward luminous signal traveling toward central focal nexus in Scene 4
  float connPurpose = smoothstep(86.2, 91.5, uTimeline) * uHasConnection;
  float connPulse = smoothstep(0.72, 1.0, sin(flowU * 8.4 - uTime * mix(1.3, 2.1, connPurpose) + seed * 25.13)) * (0.14 + 0.14 * connPurpose * revealOrder) * uMotionScale;
  float nexusGlow = smoothstep(0.78, 1.0, revealOrder) * connPurpose * 0.14;
  float connectTargetLum = lum4 + connPulse + nexusGlow;

  // Scene 5 architectural vertical pulse & fail/improve modulation
  float createPulse = smoothstep(0.70, 1.0, sin(aCreatePos.y * 5.0 - uTime * 1.55 + seed * 18.85)) * (0.10 + 0.12 * improveSettle) * uMotionScale;
  float createTargetLum = lum5 * (1.0 - 0.42 * failBell) + createPulse;

  float upToExploreLum = mix(mindAndPortraitLum, exploreTargetLum, expandT);
  float upToConnectLum = mix(upToExploreLum, connectTargetLum, connT);
  float upToCreateLum = mix(upToConnectLum, createTargetLum, createT);

  // Scene 6 fade down smoothly to pure silence + ONE single restrained white/silver spark
  float sparkAmbientLum = mix(0.18, 0.62, 1.0 - seed);
  float nonSparkFade = 1.0 - smoothstep(142.8 + seed * 3.1, 148.5, uTimeline);
  float finalSparkGlow = (0.92 + 0.07 * sin(uTime * 1.45) * uMotionScale) * isFinalSpark;
  float sparkTargetLum = mix(
    mix(upToCreateLum, sparkAmbientLum, sparkReleaseT * 0.72) * nonSparkFade,
    finalSparkGlow,
    finalSparkHoldT * isFinalSpark
  );

  // Page Formation Luminance (155.3s - 161.2s): subtle seed condensation -> calm Hero Portrait + quiet Hero space
  float closeSeedPulse = sin(smoothstep(155.3, 156.7, uTimeline) * 3.14159265) * 0.34 * (1.0 - step(0.18, seed));
  float heroEdgeDist = length(vec2(position.x / 1.48, (position.y + 0.04) / 0.88));
  float heroEdgeMask = 1.0 - smoothstep(0.76, 1.08, heroEdgeDist);
  float heroPortraitLum = lum1 * heroEdgeMask * 0.92;
  float heroBgLum = mix(0.08, 0.28, fract(seed * 53.7));
  float heroFinalLum = mix(heroPortraitLum, heroBgLum, isHeroBg);
  float pageLum = mix(
    sparkTargetLum + closeSeedPulse,
    heroFinalLum,
    pageFormT
  );
  float postBlackoutLum = mix(upToCreateLum, mix(sparkTargetLum, pageLum, inPageForm), inSpark);

  // Subtle depth attenuation + gentle restrained shimmer for crisp high-definition polish
  float depthClarity = mix(0.84, 1.06, clamp(1.0 - (dist - uRefDist) * 0.16, 0.0, 1.0));
  float shimmer = 1.0 + 0.018 * sin(uTime * 1.05 + seed * 19.3) * uMotionScale;
  float finalLum = mix(preBlackoutLum, postBlackoutLum * shimmer, postBlackout) * depthClarity;

  vIntensity = clamp(finalLum, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
varying float vIntensity;

void main() {
  if (vIntensity <= 0.002) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float r = length(centered) * 2.0;
  if (r >= 1.0) discard;

  // Dual-zone high-definition optical point profile: crisp pinpoint core + ultra-clean anti-aliased falloff
  float core = exp(-r * r * 8.2);
  float corona = exp(-r * r * 2.15) * 0.24;
  float edge = 1.0 - smoothstep(0.68, 1.0, r);
  float spot = (core + corona) * edge;
  float silver = vIntensity * spot;

  gl_FragColor = vec4(silver, silver, silver, 1.0);
}
`;

const FRAGMENT_SHADER_FALLBACK = /* glsl */ `
varying float vIntensity;

void main() {
  if (vIntensity <= 0.002) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float r = length(centered) * 2.0;
  if (r >= 1.0) discard;

  float core = exp(-r * r * 8.2);
  float corona = exp(-r * r * 2.15) * 0.24;
  float edge = 1.0 - smoothstep(0.68, 1.0, r);
  float spot = (core + corona) * edge;
  gl_FragColor = vec4(vec3(vIntensity), spot * vIntensity);
}
`;

export function ParticleCloud({
  voidFormation,
  portraitFormation,
  mindFormation,
  explorationFormation,
  connectionFormation,
  creationFormation,
  controller,
  referenceDistance,
  reducedMotion,
  pointSizeScale = 1,
}: ParticleCloudProps) {
  const { gl, size } = useThree();
  const materialRef = useRef<ShaderMaterial>(null);

  const supportsMaxBlend = useMemo(() => {
    return gl.capabilities.isWebGL2 || Boolean(gl.extensions.get("EXT_blend_minmax"));
  }, [gl]);

  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    const portrait = portraitFormation ?? voidFormation;
    const mind = mindFormation ?? portrait;
    const exploration = explorationFormation ?? mind;
    const connection = connectionFormation ?? exploration;
    const creation = creationFormation ?? connection;
    const pivots = portrait.shardPivots ?? voidFormation.positions;
    const shardMeta = portrait.shardMeta ?? voidFormation.meta;

    geo.setAttribute("position", new BufferAttribute(portrait.positions, 3));
    geo.setAttribute("aMeta", new BufferAttribute(portrait.meta, 4));
    geo.setAttribute("aVoidPos", new BufferAttribute(voidFormation.positions, 3));
    geo.setAttribute("aVoidMeta", new BufferAttribute(voidFormation.meta, 4));
    geo.setAttribute("aShardPivot", new BufferAttribute(pivots, 3));
    geo.setAttribute("aShardMeta", new BufferAttribute(shardMeta, 4));
    geo.setAttribute("aTargetPos", new BufferAttribute(mind.positions, 3));
    geo.setAttribute("aTargetMeta", new BufferAttribute(mind.meta, 4));
    geo.setAttribute("aExplorePos", new BufferAttribute(exploration.positions, 3));
    geo.setAttribute("aExploreMeta", new BufferAttribute(exploration.meta, 4));
    geo.setAttribute("aConnectPos", new BufferAttribute(connection.positions, 3));
    geo.setAttribute("aConnectMeta", new BufferAttribute(connection.meta, 4));
    geo.setAttribute("aCreatePos", new BufferAttribute(creation.positions, 3));
    geo.setAttribute("aCreateMeta", new BufferAttribute(creation.meta, 4));
    geo.computeBoundingSphere();
    return geo;
  }, [
    voidFormation,
    portraitFormation,
    mindFormation,
    explorationFormation,
    connectionFormation,
    creationFormation,
  ]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTimeline: { value: 0 },
      uHasPortrait: { value: portraitFormation ? 1 : 0 },
      uHasExploration: { value: explorationFormation ? 1 : 0 },
      uHasConnection: { value: connectionFormation ? 1 : 0 },
      uHasCreation: { value: creationFormation ? 1 : 0 },
      uMotionScale: { value: reducedMotion ? 0 : 1 },
      uPixelRatio: { value: gl.getPixelRatio() },
      uPointScale: { value: pointSizeScale },
      uRefDist: { value: referenceDistance },
      uAspect: { value: size.width / Math.max(1, size.height) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gl]
  );

  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = controller.getAnimTimeSec();
    mat.uniforms.uTimeline.value = controller.getTimelineSec();
    mat.uniforms.uHasPortrait.value = portraitFormation ? 1 : 0;
    mat.uniforms.uHasExploration.value = explorationFormation ? 1 : 0;
    mat.uniforms.uHasConnection.value = connectionFormation ? 1 : 0;
    mat.uniforms.uHasCreation.value = creationFormation ? 1 : 0;
    mat.uniforms.uMotionScale.value = reducedMotion ? 0 : 1;
    mat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    mat.uniforms.uPointScale.value = pointSizeScale;
    mat.uniforms.uRefDist.value = referenceDistance;
    mat.uniforms.uAspect.value = size.width / Math.max(1, size.height);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={supportsMaxBlend ? FRAGMENT_SHADER : FRAGMENT_SHADER_FALLBACK}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
        transparent={!supportsMaxBlend}
        blending={supportsMaxBlend ? CustomBlending : NormalBlending}
        blendEquation={supportsMaxBlend ? MaxEquation : AddEquation}
        blendSrc={OneFactor}
        blendDst={OneFactor}
        blendEquationAlpha={AddEquation}
        blendSrcAlpha={OneFactor}
        blendDstAlpha={ZeroFactor}
      />
    </points>
  );
}
