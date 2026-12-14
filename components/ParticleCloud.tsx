"use client";

import { closureShader } from "../lib/closureShader";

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
import { TIMELINE_MARKERS } from "../lib/cinematicTimeline";
import type { ParticleFormation } from "../lib/formationTypes";

const M = TIMELINE_MARKERS;
const f = (n: number) => n.toFixed(3);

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

${closureShader}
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
  // PHASE 01-02 (0.0s - BLACKOUT): Infinite Void -> Complete Disappearance
  // Zero portrait silhouette during dialogue lines 1 & 2.
  // =====================================================================
  vec3 voidDrift = vec3(
    sin(uTime * 0.22 + seed * 41.7 + aVoidPos.y * 0.7),
    cos(uTime * 0.18 + seed * 37.3 + aVoidPos.x * 0.6),
    sin(uTime * 0.16 + seed * 53.1 + aVoidPos.z * 0.5)
  ) * (0.14 + 0.18 * voidDepth) * uMotionScale;

  vec3 voidPos = aVoidPos + voidDrift;
  float voidVis = 1.0 - smoothstep(${f(M.voidFadeStart)} + seed * 0.42, ${f(M.voidFadeEnd)}, uTimeline);

  // =====================================================================
  // PHASE 04-05: Edge Entry from All Sides -> Complete Portrait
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

  float eStart = max(${f(M.edgeEntryStart + 0.05)}, mix(${f(M.edgeEntryStart + 0.1)}, ${f(M.edgeEntryStart + 1.55)}, hierarchy) + (seed - 0.5) * 0.42);
  float eEnd   = max(eStart + 1.75, mix(${f(M.portraitFormStart)}, ${f(M.portraitHoldStart - 0.25)}, hierarchy) + (seed - 0.5) * 0.35);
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
  // PHASE 07: Chiseled 3D Sculptural Portrait Fracture
  // Particles separate into cohesive Voronoi fragments with subtle tilt.
  // =====================================================================
  float fracStart = ${f(M.portraitFractureStart)} + shardDelay * 0.98;
  float fracT = smoothstep(fracStart, ${f(M.fragmentUnravelStart - 0.05)}, uTimeline);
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
  // PHASE 08-09: Fragment Unravel -> Flowing Threads -> The Mind
  // =====================================================================
  float unravelStart = ${f(M.fragmentUnravelStart - 0.1)} + shardSeed * 0.75;
  float unravelEnd   = ${f(M.mindFormStart)} + seed * 0.55;
  float unravelT = smoothstep(unravelStart, unravelEnd, uTimeline);

  float mindStart = mix(${f(M.mindFormStart + 0.1)}, ${f(M.mindFormStart - 0.7)}, coreWeight);
  float mindEnd   = mix(${f(M.mindHoldStart)}, ${f(M.mindHoldStart - 0.9)}, coreWeight);
  float mindT = smoothstep(mindStart, mindEnd, uTimeline);

  // Flowing 3D neural thread ribbon offset bridging fractured shards into Mind splines
  float threadBell = sin(smoothstep(${f(M.fragmentUnravelStart - 0.1)}, ${f(M.mindHoldStart)}, uTimeline) * 3.14159265);
  float streamId = floor(arcU * 18.0);
  float ribbonAngle = streamId * 0.628 + unravelT * 3.6 + shardSeed * 4.2;
  vec3 threadOffset = vec3(
    sin(ribbonAngle + aTargetPos.y * 1.5) * 0.44,
    cos(ribbonAngle * 0.9 + aTargetPos.x * 1.6) * 0.32 + 0.05,
    sin(streamId * 1.9 + mindT * 4.0) * 0.38
  ) * threadBell * (1.0 - 0.25 * coreWeight);

  vec3 mindFlowPos = mix(fracturedPos, aTargetPos, mindT) + threadOffset;

  // =====================================================================
  // SCENE 3: Exploration — Technology Solar System
  // =====================================================================
  float releaseStart = max(${f(M.neuralExpansionStart)}, mix(${f(M.neuralExpansionStart + 1.15)}, ${f(M.neuralExpansionStart + 0.15)}, 1.0 - coreWeight) + (seed - 0.5) * 0.36);
  float expandT = smoothstep(releaseStart, ${f(M.infiniteExplorationStart + 0.7)}, uTimeline) * uHasExploration;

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

  float inUniverse = smoothstep(${f(M.neuralExpansionStart + 0.7)}, ${f(M.infiniteExplorationStart + 0.7)}, uTimeline) * (1.0 - smoothstep(${f(M.explorationDiscoveryStart + 0.3)}, ${f(M.explorationCuriosityStart - 0.4)}, uTimeline)) * uHasExploration;
  vec3 universeDrift = vec3(
    sin(uTime * 0.19 + seed * 17.3 + streamTarget.y * 0.8),
    cos(uTime * 0.16 + seed * 13.9 + streamTarget.x * 0.7),
    sin(uTime * 0.14 + seed * 23.1 + streamTarget.z * 0.5)
  ) * (0.14 + 0.14 * layerDepth) * uMotionScale * inUniverse;

  vec3 universePos = mix(mindFlowPos, streamTarget, expandT) + expandArc + universeDrift;

  float clusterStart = (clusterId < 0.1)
    ? ${f(M.explorationDiscoveryStart - 1.1)} + seed * 1.3
    : mix(${f(M.explorationDiscoveryStart - 0.2)}, ${f(M.explorationDiscoveryStart + 3.2)}, (clusterId - 0.25) / 0.75) + (seed - 0.5) * 0.7;
  float clusterEnd = clusterStart + mix(2.7, 3.4, seed);
  float clusterT = smoothstep(clusterStart, clusterEnd, uTimeline) * uHasExploration;

  vec3 settleArc = vec3(
    cos(seed * 23.4 + clusterId * 6.28),
    sin(seed * 17.9 + layerDepth * 3.14),
    cos(seed * 31.1)
  ) * 0.34 * sin(clusterT * 3.14159265) * uMotionScale;

  float orbitSpeed = 0.018;
  if (clusterId > 0.18 && clusterId < 0.32) {
    orbitSpeed = 0.042;
  } else if (clusterId >= 0.32 && clusterId < 0.48) {
    orbitSpeed = 0.135;
  } else if (clusterId >= 0.48 && clusterId < 0.64) {
    orbitSpeed = 0.098;
  } else if (clusterId >= 0.64 && clusterId < 0.79) {
    orbitSpeed = 0.072;
  } else if (clusterId >= 0.79 && clusterId < 0.93) {
    orbitSpeed = 0.052;
  } else if (clusterId >= 0.93) {
    orbitSpeed = 0.036;
  }

  float calmForConnect = 1.0 - smoothstep(${f(M.connectionRealizationStart - 0.65)}, ${f(M.connectionRealizationStart + 2.2)}, uTimeline);
  float orbitPhase = smoothstep(${f(M.explorationDiscoveryStart - 0.4)}, ${f(M.explorationCuriosityStart)}, uTimeline) * (uTime * 0.52 + uTimeline * 0.10) * orbitSpeed * uMotionScale * calmForConnect;
  vec3 solarWorldPos = solarToWorld(aExplorePos, orbitPhase);

  float curiosityLive = smoothstep(${f(M.explorationDiscoveryStart + 4.8)}, ${f(M.explorationCuriosityStart + 1.8)}, uTimeline) * uHasExploration * uMotionScale * calmForConnect;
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
  // SCENE 4: Connection
  // =====================================================================
  float connStart = max(${f(M.connectionRealizationStart + 0.15)}, mix(${f(M.connectionRealizationStart + 0.4)}, ${f(M.connectionPurposeStart + 0.4)}, revealOrder) + (seed - 0.5) * 0.55);
  float connEnd   = connStart + mix(2.7, 2.3, revealOrder);
  float connT = smoothstep(connStart, connEnd, uTimeline) * uHasConnection;

  float realignCalm = smoothstep(${f(M.connectionRealizationStart)}, ${f(M.connectionRealizationStart + 2.4)}, uTimeline);
  vec3 calmedExplorePos = mix(exploreFinalPos, solarWorldPos, realignCalm * uHasConnection);

  vec3 connArcDir = normalize(cross(normalize(aConnectPos - calmedExplorePos + vec3(0.0001)), vec3(0.18, 0.92, 0.34)) + vec3(0.0001));
  vec3 connArc = connArcDir * length(aConnectPos - calmedExplorePos) * 0.14 * sin(connT * 3.14159265) * uMotionScale;

  float connLive = smoothstep(${f(M.connectionRealizationStart + 1.8)}, ${f(M.connectionPurposeStart + 0.2)}, uTimeline) * uHasConnection * uMotionScale;
  vec3 connBreath = vec3(
    sin(uTime * 0.44 + seed * 15.7 + aConnectPos.y * 2.1),
    cos(uTime * 0.38 + seed * 11.3 + aConnectPos.x * 2.0),
    sin(uTime * 0.40 + seed * 19.1)
  ) * (0.006 + 0.012 * (1.0 - flowU)) * connLive;

  vec3 connectFinalPos = mix(calmedExplorePos, aConnectPos + connBreath, connT) + connArc;

  // =====================================================================
  // SCENE 5: Creation
  // =====================================================================
  float createStart = max(${f(M.creationExperimentsStart + 0.15)}, mix(${f(M.creationExperimentsStart + 0.3)}, ${f(M.creationLearnIterateStart + 0.5)}, buildOrder) + (seed - 0.5) * 0.45);
  float createEnd   = createStart + mix(2.7, 2.3, buildOrder);
  float createT = smoothstep(createStart, createEnd, uTimeline) * uHasCreation;

  float isFailWing = step(0.78, moduleRole) * (1.0 - step(0.92, moduleRole));
  float failBell = sin(smoothstep(${f(M.creationLearnIterateStart + 0.8)}, ${f(M.creationLearnIterateStart + 2.8)}, uTimeline) * 3.14159265) * isFailWing * uHasCreation;
  float improveSettle = smoothstep(${f(M.creationLearnIterateStart + 2.2)}, ${f(M.sparkLearningStart - 1.5)}, uTimeline) * uHasCreation;

  vec3 failOffset = vec3(
    sin(seed * 23.1 + 0.4),
    cos(seed * 17.7 + 0.8) * 0.7 + 0.3,
    sin(seed * 31.3)
  ) * (0.14 + 0.12 * seed) * failBell;

  vec3 createArcDir = normalize(cross(normalize(aCreatePos - connectFinalPos + vec3(0.0001)), vec3(-0.22, 0.90, 0.38)) + vec3(0.0001));
  vec3 createArc = createArcDir * length(aCreatePos - connectFinalPos) * 0.11 * sin(createT * 3.14159265) * uMotionScale;

  float createLive = smoothstep(${f(M.creationProjectsStart + 1.5)}, ${f(M.creationLearnIterateStart + 2.4)}, uTimeline) * uHasCreation * uMotionScale;
  vec3 createBreath = vec3(
    sin(uTime * 0.36 + seed * 14.3 + aCreatePos.y * 2.2),
    cos(uTime * 0.32 + seed * 10.9 + aCreatePos.x * 2.1),
    sin(uTime * 0.34 + seed * 18.7)
  ) * 0.005 * createLive;

  vec3 createFinalPos = mix(connectFinalPos, aCreatePos + failOffset + createBreath, createT) + createArc;

  // =====================================================================
  // SCENE 6: The Next Spark
  // Continuous release -> Open reflection -> Spiral return -> Single luminous particle
  // =====================================================================
  float isFinalSpark = 1.0 - step(0.0001, seed);
  float sparkReleaseStart = max(${f(M.sparkLearningStart + 0.1)}, mix(${f(M.sparkLearningStart + 0.45)}, ${f(M.sparkCuriosityStart + 0.8)}, 1.0 - buildOrder) + (seed - 0.5) * 0.42);
  float sparkReleaseT = smoothstep(sparkReleaseStart, sparkReleaseStart + 3.4, uTimeline) * uHasCreation;

  vec3 sparkReleaseTarget = aCreatePos * vec3(1.48 + seed * 0.42, 1.28 + (seed - 0.35) * 0.48, 1.35)
    + vec3(
      (fract(seed * 17.31) - 0.5) * 1.45,
      (fract(seed * 23.79) - 0.38) * 0.95,
      (seed - 0.5) * 1.65
    );
  float openDriftMask = sparkReleaseT * (1.0 - smoothstep(${f(M.sparkJourneyStart - 0.8)}, ${f(M.sparkIdentityStart - 0.3)}, uTimeline)) * uMotionScale;
  vec3 sparkOpenDrift = vec3(
    sin(uTime * 0.16 + seed * 19.3),
    cos(uTime * 0.13 + seed * 14.7),
    sin(uTime * 0.14 + seed * 23.1)
  ) * (0.13 + 0.09 * seed) * openDriftMask;

  vec3 sparkLoosePos = mix(createFinalPos, sparkReleaseTarget, sparkReleaseT) + sparkOpenDrift;

  float convergeStart = max(${f(M.sparkTomorrowStart + 1.2)}, mix(${f(M.sparkTomorrowStart + 1.4)}, ${f(M.sparkJourneyStart + 0.6)}, seed));
  float convergeT = smoothstep(convergeStart, convergeStart + 5.6, uTimeline) * uHasCreation;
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
  // PHASE F: Particle Closing & Main Page Hero Formation
  // Only begins after "Is just the beginning." finishes cleanly.
  // =====================================================================
  float inPageForm = smoothstep(${f(M.pageFormationStart - 0.05)}, ${f(M.pageFormationStart + 0.15)}, uTimeline) * uHasPortrait * uHasCreation;
  float closeInT = smoothstep(${f(M.pageFormationStart)}, ${f(M.pageFormationStart + 1.05)}, uTimeline) * uHasPortrait * uHasCreation;
  float closeRingR = 0.06 + 0.14 * fract(seed * 37.3);
  float closeAng = seed * 31.4159;
  vec3 closedSeedPos = sparkFocalCenter + vec3(
    cos(closeAng) * closeRingR,
    sin(closeAng * 0.7) * closeRingR * 0.7,
    sin(seed * 19.7) * 0.08
  );

  float pageFormStart = ${f(M.pageFormationStart + 0.9)} + seed * 0.8;
  float pageFormT = smoothstep(pageFormStart, min(${f(M.totalDuration - 0.15)}, pageFormStart + 2.9), uTimeline) * uHasPortrait * uHasCreation;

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

  float heroStillBreath = sin(uTime * 0.48 + seed * 9.4247 + position.y * 1.1) * 0.0014 * uMotionScale * pageFormT;
  heroPageTarget.z += heroStillBreath;

  vec3 closedOrSeedPos = mix(sparkFinalPos, closedSeedPos, closeInT);
  vec3 pageFormationPos = mix(closedOrSeedPos, heroPageTarget, pageFormT) + heroSweepArc;

  // Select Void vs Portrait->Mind->Exploration->Connection->Creation->NextSpark->PageFormation seamlessly
  float postBlackout = step(${f(M.identityFadeEnd - 0.08)}, uTimeline);
  float inExplore = smoothstep(${f(M.neuralExpansionStart - 0.08)}, ${f(M.neuralExpansionStart + 0.04)}, uTimeline) * uHasExploration;
  float inConnect = smoothstep(${f(M.connectionRealizationStart - 0.08)}, ${f(M.connectionRealizationStart + 0.08)}, uTimeline) * uHasConnection;
  float inCreate  = smoothstep(${f(M.creationExperimentsStart - 0.08)}, ${f(M.creationExperimentsStart + 0.08)}, uTimeline) * uHasCreation;
  float inSpark   = smoothstep(${f(M.sparkLearningStart - 0.08)}, ${f(M.sparkLearningStart + 0.08)}, uTimeline) * uHasCreation;
  vec3 scene3OrEarlier = mix(mindFlowPos, exploreFinalPos, inExplore);
  vec3 scene4OrEarlier = mix(scene3OrEarlier, connectFinalPos, inConnect);
  vec3 scene5OrEarlier = mix(scene4OrEarlier, createFinalPos, inCreate);
  vec3 scene6OrEarlier = mix(scene5OrEarlier, sparkFinalPos, inSpark);
  vec3 postBlackoutPos = mix(scene6OrEarlier, pageFormationPos, inPageForm);
  vec3 pos = mix(voidPos, postBlackoutPos, postBlackout);

  // =====================================================================
  // Ambient Micro-Motion (settled Portrait & Mind Hold)
  // =====================================================================
  float settledPortrait = smoothstep(0.85, 1.0, entryT) * (1.0 - smoothstep(${f(M.portraitFractureStart)}, ${f(M.portraitFractureStart + 1.1)}, uTimeline));
  float mindState = smoothstep(${f(M.mindFormStart + 1.4)}, ${f(M.mindHoldStart)}, uTimeline) * (1.0 - smoothstep(${f(M.neuralExpansionStart - 0.1)}, ${f(M.neuralExpansionStart + 2.0)}, uTimeline));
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
  gl_Position.xy = mix(gl_Position.xy, closurePosition(seed, uAspect).xy * gl_Position.w, closeInT);

  float dist = max(0.75, -mvPosition.z);
  float perspectiveScale = uRefDist / dist;

  float targetSize = mix(size1, size2 * 0.84, mindT);
  float exploreSize = mix(0.62 + 0.34 * layerDepth, size3 * 0.92, clusterT);
  targetSize = mix(targetSize, exploreSize, expandT);
  targetSize = mix(targetSize, size4 * 0.94, connT);
  targetSize = mix(targetSize, size5 * 0.96, createT);
  float sparkOpenSize = mix(0.55, 0.95, 1.0 - seed);
  targetSize = mix(targetSize, sparkOpenSize, sparkReleaseT);
  float finalSparkHoldT = smoothstep(${f(M.sparkIdentityStart - 0.75)}, ${f(M.sparkIdentityStart + 1.85)}, uTimeline) * uHasCreation;
  targetSize = mix(targetSize, mix(0.32, 2.55, isFinalSpark), finalSparkHoldT);
  targetSize = mix(targetSize, mix(size1 * 0.92, 0.56, isHeroBg), pageFormT);
  float activeSize = mix(voidSize, targetSize, postBlackout);
  float flowShrink = 1.0 - 0.2 * threadBell;

  // 4-tier optical size stratification (micro-grain, fine ambient, medium structural, crisp focal accents)
  float focalTier = smoothstep(0.935, 0.995, fract(seed * 17.89));
  float refinedSize = pow(clamp(activeSize, 0.22, 1.85), 1.24) * (1.0 + 0.14 * focalTier);
  float basePx = mix(0.92, 2.86, clamp(refinedSize * 0.60, 0.0, 1.25)) * uPixelRatio * uPointScale * flowShrink;
  gl_PointSize = clamp(basePx * perspectiveScale, 0.9, 7.2);

  // =====================================================================
  // Luminance & Strict Blackout Visibility
  // =====================================================================
  float voidFadeIn = 0.78 + 0.22 * smoothstep(0.0, 0.45, uTimeline);
  float preBlackoutLum = voidLum * voidVis * voidFadeIn;

  float basePortraitLum = lum1 * entryVis;
  float crackGlow = crackProx * smoothstep(${f(M.portraitFractureStart)}, ${f(M.portraitFractureStart + 0.85)}, uTimeline) * (1.0 - smoothstep(${f(M.fragmentUnravelStart - 0.6)}, ${f(M.fragmentUnravelStart + 0.8)}, uTimeline)) * 0.24;
  float signalPulse = mindState * smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.35 + seed * 25.13)) * 0.24 * uMotionScale;
  float threadSpark = threadBell * (0.08 + 0.14 * smoothstep(0.7, 1.0, sin(seed * 31.4 + uTime * 1.8))) * uMotionScale;
  float mindAndPortraitLum = mix(basePortraitLum + crackGlow, lum2 + signalPulse, mindT) + threadSpark;

  float universeLum = mix(0.20, 0.64, layerDepth) * (0.72 + 0.28 * sin(seed * 41.2));
  float solarPulse = (clusterId >= 0.20)
    ? smoothstep(0.76, 1.0, sin(uTime * 1.25 - length(aExplorePos) * 6.5 + clusterId * 18.85)) * 0.16 * uMotionScale
    : 0.0;
  float exploreTargetLum = mix(universeLum, lum3 + solarPulse, clusterT);

  float connPurpose = smoothstep(${f(M.connectionPurposeStart)}, ${f(M.creationExperimentsStart - 0.9)}, uTimeline) * uHasConnection;
  float connPulse = smoothstep(0.72, 1.0, sin(flowU * 8.4 - uTime * mix(1.3, 2.1, connPurpose) + seed * 25.13)) * (0.14 + 0.14 * connPurpose * revealOrder) * uMotionScale;
  float nexusGlow = smoothstep(0.78, 1.0, revealOrder) * connPurpose * 0.14;
  float connectTargetLum = lum4 + connPulse + nexusGlow;

  float createPulse = smoothstep(0.70, 1.0, sin(aCreatePos.y * 5.0 - uTime * 1.55 + seed * 18.85)) * (0.10 + 0.12 * improveSettle) * uMotionScale;
  float createTargetLum = lum5 * (1.0 - 0.42 * failBell) + createPulse;

  float upToExploreLum = mix(mindAndPortraitLum, exploreTargetLum, expandT);
  float upToConnectLum = mix(upToExploreLum, connectTargetLum, connT);
  float upToCreateLum = mix(upToConnectLum, createTargetLum, createT);

  float sparkAmbientLum = mix(0.18, 0.62, 1.0 - seed);
  float nonSparkFade = 1.0 - smoothstep(${f(M.sparkJourneyStart + 2.6)}, ${f(M.sparkIdentityStart + 0.8)}, uTimeline);
  float finalSparkGlow = (0.94 + 0.06 * sin(uTime * 1.45) * uMotionScale) * isFinalSpark;
  float sparkTargetLum = mix(
    mix(upToCreateLum, sparkAmbientLum, sparkReleaseT * 0.72) * nonSparkFade,
    finalSparkGlow,
    finalSparkHoldT * isFinalSpark
  );

  float closeSeedPulse = sin(smoothstep(${f(M.pageFormationStart)}, ${f(M.pageFormationStart + 1.2)}, uTimeline) * 3.14159265) * 0.34 * (1.0 - step(0.18, seed));
  float heroEdgeDist = length(vec2(position.x / 1.48, (position.y + 0.04) / 0.88));
  float heroEdgeMask = 1.0 - smoothstep(0.76, 1.08, heroEdgeDist);
  float heroPortraitLum = lum1 * heroEdgeMask * 0.94;
  float heroBgLum = mix(0.09, 0.32, fract(seed * 53.7));
  float heroFinalLum = mix(heroPortraitLum, heroBgLum, isHeroBg);
  float pageLum = mix(
    sparkTargetLum + closeSeedPulse,
    heroFinalLum,
    pageFormT
  );
  float postBlackoutLum = mix(upToCreateLum, mix(sparkTargetLum, pageLum, inPageForm), inSpark);

  float depthClarity = mix(0.84, 1.06, clamp(1.0 - (dist - uRefDist) * 0.16, 0.0, 1.0));
  float shimmer = 1.0 + (0.022 + 0.04 * focalTier) * sin(uTime * 1.08 + seed * 19.3) * uMotionScale;
  float focalBoost = 1.0 + 0.08 * focalTier;
  float assemblyHandoffOut = 1.0 - smoothstep(${f(M.pageFormationStart + 0.45)}, ${f(M.pageFormationStart + 1.35)}, uTimeline) * inPageForm;
  float finalLum = mix(preBlackoutLum, postBlackoutLum * shimmer * focalBoost, postBlackout) * depthClarity * assemblyHandoffOut;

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

  // High-definition 3-tier optical profile: crisp specular pinpoint core + clean silver disc + whisper corona
  float pinpoint = exp(-r * r * 14.5) * 0.92;
  float disc = exp(-r * r * 4.8) * 0.34;
  float corona = exp(-r * r * 1.95) * 0.13;
  float edge = 1.0 - smoothstep(0.72, 1.0, r);
  float spot = min(1.0, (pinpoint + disc + corona) * edge);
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

  float pinpoint = exp(-r * r * 14.5) * 0.92;
  float disc = exp(-r * r * 4.8) * 0.34;
  float corona = exp(-r * r * 1.95) * 0.13;
  float edge = 1.0 - smoothstep(0.72, 1.0, r);
  float spot = min(1.0, (pinpoint + disc + corona) * edge);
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
