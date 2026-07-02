'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { mat4, quat, vec2, vec3 } from 'gl-matrix';

/* ═══════════════════════════════════════════════════════════
   Types
   ═══════════════════════════════════════════════════════════ */

interface InfiniteMenuItem {
  image: string;
  link?: string;
  title?: string;
  description?: string;
}

interface InfiniteMenuProps {
  items?: InfiniteMenuItem[];
  scale?: number;
}

/* ═══════════════════════════════════════════════════════════
   GLSL Shaders (WebGL 2)
   ═══════════════════════════════════════════════════════════ */

const DISC_VERT = `#version 300 es

uniform mat4 uWorldMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;
uniform vec3 uCameraPosition;
uniform vec4 uRotationAxisVelocity;

in vec3 aModelPosition;
in vec3 aModelNormal;
in vec2 aModelUvs;
in mat4 aInstanceMatrix;

out vec2 vUvs;
out float vAlpha;
flat out int vInstanceId;

#define PI 3.141593

void main() {
    vec4 worldPosition = uWorldMatrix * aInstanceMatrix * vec4(aModelPosition, 1.);

    vec3 centerPos = (uWorldMatrix * aInstanceMatrix * vec4(0., 0., 0., 1.)).xyz;
    float radius = length(centerPos.xyz);

    if (gl_VertexID > 0) {
        vec3 rotationAxis = uRotationAxisVelocity.xyz;
        float rotationVelocity = min(.15, uRotationAxisVelocity.w * 15.);
        vec3 stretchDir = normalize(cross(centerPos, rotationAxis));
        vec3 relativeVertexPos = normalize(worldPosition.xyz - centerPos);
        float strength = dot(stretchDir, relativeVertexPos);
        float invAbsStrength = min(0., abs(strength) - 1.);
        strength = rotationVelocity * sign(strength) * abs(invAbsStrength * invAbsStrength * invAbsStrength + 1.);
        worldPosition.xyz += stretchDir * strength;
    }

    worldPosition.xyz = radius * normalize(worldPosition.xyz);

    gl_Position = uProjectionMatrix * uViewMatrix * worldPosition;

    vAlpha = smoothstep(0.5, 1., normalize(worldPosition.xyz).z) * .9 + .1;
    vUvs = aModelUvs;
    vInstanceId = gl_InstanceID;
}
`;

const DISC_FRAG = `#version 300 es
precision highp float;

uniform sampler2D uTex;
uniform int uItemCount;
uniform int uAtlasSize;

out vec4 outColor;

in vec2 vUvs;
in float vAlpha;
flat in int vInstanceId;

void main() {
    int itemIndex = vInstanceId % uItemCount;
    int cellsPerRow = uAtlasSize;
    int cellX = itemIndex % cellsPerRow;
    int cellY = itemIndex / cellsPerRow;
    vec2 cellSize = vec2(1.0) / vec2(float(cellsPerRow));
    vec2 cellOffset = vec2(float(cellX), float(cellY)) * cellSize;

    ivec2 texSize = textureSize(uTex, 0);
    float imageAspect = float(texSize.x) / float(texSize.y);
    float containerAspect = 1.0;

    float scale = max(imageAspect / containerAspect,
                     containerAspect / imageAspect);

    vec2 st = vec2(vUvs.x, 1.0 - vUvs.y);
    st = (st - 0.5) * scale + 0.5;

    st = clamp(st, 0.0, 1.0);

    st = st * cellSize + cellOffset;

    outColor = texture(uTex, st);
    outColor.a *= vAlpha;
}
`;

/* ═══════════════════════════════════════════════════════════
   Geometry Classes
   ═══════════════════════════════════════════════════════════ */

class Face {
  a: number;
  b: number;
  c: number;
  constructor(a: number, b: number, c: number) {
    this.a = a;
    this.b = b;
    this.c = c;
  }
}

class Vertex {
  position: vec3;
  normal: vec3;
  uv: vec2;
  constructor(x: number, y: number, z: number) {
    this.position = vec3.fromValues(x, y, z);
    this.normal = vec3.create();
    this.uv = vec2.create();
  }
}

interface GeoData {
  vertices: Float32Array;
  indices: Uint16Array;
  normals: Float32Array;
  uvs: Float32Array;
}

class Geometry {
  vertices: Vertex[] = [];
  faces: Face[] = [];

  addVertex(...args: number[]): this {
    for (let i = 0; i < args.length; i += 3) {
      this.vertices.push(new Vertex(args[i], args[i + 1], args[i + 2]));
    }
    return this;
  }

  addFace(...args: number[]): this {
    for (let i = 0; i < args.length; i += 3) {
      this.faces.push(new Face(args[i], args[i + 1], args[i + 2]));
    }
    return this;
  }

  get lastVertex(): Vertex {
    return this.vertices[this.vertices.length - 1];
  }

  subdivide(divisions = 1): this {
    const midPointCache: Record<string, number> = {};
    let f = this.faces;

    for (let div = 0; div < divisions; ++div) {
      const newFaces: Face[] = new Array(f.length * 4);

      f.forEach((face, ndx) => {
        const mAB = this.getMidPoint(face.a, face.b, midPointCache);
        const mBC = this.getMidPoint(face.b, face.c, midPointCache);
        const mCA = this.getMidPoint(face.c, face.a, midPointCache);

        const i = ndx * 4;
        newFaces[i + 0] = new Face(face.a, mAB, mCA);
        newFaces[i + 1] = new Face(face.b, mBC, mAB);
        newFaces[i + 2] = new Face(face.c, mCA, mBC);
        newFaces[i + 3] = new Face(mAB, mBC, mCA);
      });

      f = newFaces;
    }

    this.faces = f;
    return this;
  }

  spherize(radius = 1): this {
    this.vertices.forEach((vertex) => {
      vec3.normalize(vertex.normal, vertex.position);
      vec3.scale(vertex.position, vertex.normal, radius);
    });
    return this;
  }

  get data(): GeoData {
    return {
      vertices: new Float32Array(this.vertices.flatMap((v) => Array.from(v.position))),
      indices: new Uint16Array(this.faces.flatMap((f) => [f.a, f.b, f.c])),
      normals: new Float32Array(this.vertices.flatMap((v) => Array.from(v.normal))),
      uvs: new Float32Array(this.vertices.flatMap((v) => Array.from(v.uv))),
    };
  }

  getMidPoint(ndxA: number, ndxB: number, cache: Record<string, number>): number {
    const cacheKey = ndxA < ndxB ? `k_${ndxB}_${ndxA}` : `k_${ndxA}_${ndxB}`;
    if (Object.prototype.hasOwnProperty.call(cache, cacheKey)) {
      return cache[cacheKey];
    }
    const a = this.vertices[ndxA].position;
    const b = this.vertices[ndxB].position;
    const ndx = this.vertices.length;
    cache[cacheKey] = ndx;
    this.addVertex((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
    return ndx;
  }
}

class IcosahedronGeometry extends Geometry {
  constructor() {
    super();
    const t = Math.sqrt(5) * 0.5 + 0.5;
    this.addVertex(
      -1, t, 0,   1, t, 0,   -1, -t, 0,  1, -t, 0,
      0, -1, t,   0, 1, t,   0, -1, -t,  0, 1, -t,
      t, 0, -1,   t, 0, 1,   -t, 0, -1,  -t, 0, 1,
    ).addFace(
      0,11,5,  0,5,1,  0,1,7,  0,7,10,  0,10,11,
      1,5,9,  5,11,4,  11,10,2,  10,7,6,  7,1,8,
      3,9,4,  3,4,2,  3,2,6,  3,6,8,  3,8,9,
      4,9,5,  2,4,11,  6,2,10,  8,6,7,  9,8,1,
    );
  }
}

class DiscGeometry extends Geometry {
  constructor(steps = 4, radius = 1) {
    super();
    steps = Math.max(4, steps);

    const alpha = (2 * Math.PI) / steps;

    this.addVertex(0, 0, 0);
    this.lastVertex.uv[0] = 0.5;
    this.lastVertex.uv[1] = 0.5;

    for (let i = 0; i < steps; ++i) {
      const x = Math.cos(alpha * i);
      const y = Math.sin(alpha * i);
      this.addVertex(radius * x, radius * y, 0);
      this.lastVertex.uv[0] = x * 0.5 + 0.5;
      this.lastVertex.uv[1] = y * 0.5 + 0.5;

      if (i > 0) {
        this.addFace(0, i, i + 1);
      }
    }
    this.addFace(0, steps, 1);
  }
}

/* ═══════════════════════════════════════════════════════════
   WebGL Helper Functions
   ═══════════════════════════════════════════════════════════ */

function createShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  const success = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (success) {
    return shader;
  }
  console.error('InfiniteMenu shader error:', gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

function createProgram(
  gl: WebGL2RenderingContext,
  shaderSources: [string, string],
  transformFeedbackVaryings: string[] | null,
  attribLocations: Record<string, number> | null,
): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;

  const vs = createShader(gl, gl.VERTEX_SHADER, shaderSources[0]);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, shaderSources[1]);
  if (vs) gl.attachShader(program, vs);
  if (fs) gl.attachShader(program, fs);

  if (transformFeedbackVaryings) {
    gl.transformFeedbackVaryings(program, transformFeedbackVaryings, gl.SEPARATE_ATTRIBS);
  }

  if (attribLocations) {
    for (const attrib in attribLocations) {
      gl.bindAttribLocation(program, attribLocations[attrib], attrib);
    }
  }

  gl.linkProgram(program);
  const success = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (success) {
    return program;
  }
  console.error('InfiniteMenu program error:', gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

function makeVertexArray(
  gl: WebGL2RenderingContext,
  bufLocNumElmPairs: [WebGLBuffer, number, number][],
  indices: Uint16Array | null,
): WebGLVertexArrayObject {
  const va = gl.createVertexArray()!;
  gl.bindVertexArray(va);

  for (const [buffer, loc, numElem] of bufLocNumElmPairs) {
    if (loc === -1) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, numElem, gl.FLOAT, false, 0, 0);
  }

  if (indices) {
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  }

  gl.bindVertexArray(null);
  return va;
}

function resizeCanvasToDisplaySize(canvas: HTMLCanvasElement): boolean {
  const dpr = Math.min(2, window.devicePixelRatio);
  const displayWidth = Math.round(canvas.clientWidth * dpr);
  const displayHeight = Math.round(canvas.clientHeight * dpr);
  const needResize = canvas.width !== displayWidth || canvas.height !== displayHeight;
  if (needResize) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }
  return needResize;
}

function makeBuffer(gl: WebGL2RenderingContext, sizeOrData: Float32Array, usage: number): WebGLBuffer {
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, sizeOrData, usage);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return buf;
}

function createAndSetupTexture(
  gl: WebGL2RenderingContext,
  minFilter: number,
  magFilter: number,
  wrapS: number,
  wrapT: number,
): WebGLTexture {
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, magFilter);
  return texture;
}

/* ═══════════════════════════════════════════════════════════
   Arcball Control
   ═══════════════════════════════════════════════════════════ */

class ArcballControl {
  isPointerDown = false;
  orientation = quat.create();
  pointerRotation = quat.create();
  rotationVelocity = 0;
  rotationAxis = vec3.fromValues(1, 0, 0);
  snapDirection = vec3.fromValues(0, 0, -1);
  snapTargetDirection: vec3 | undefined;

  private EPSILON = 0.1;
  private IDENTITY_QUAT = quat.create();
  private canvas: HTMLCanvasElement;
  private pointerPos = vec2.create();
  private previousPointerPos = vec2.create();
  private _rotationVelocity = 0;
  private _combinedQuat = quat.create();
  private updateCallback: (dt: number) => void;

  constructor(canvas: HTMLCanvasElement, updateCallback: (dt: number) => void) {
    this.canvas = canvas;
    this.updateCallback = updateCallback || (() => null);

    this.canvas.addEventListener('pointerdown', (e) => {
      vec2.set(this.pointerPos, e.clientX, e.clientY);
      vec2.copy(this.previousPointerPos, this.pointerPos);
      this.isPointerDown = true;
    });
    this.canvas.addEventListener('pointerup', () => {
      this.isPointerDown = false;
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.isPointerDown = false;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isPointerDown) {
        vec2.set(this.pointerPos, e.clientX, e.clientY);
      }
    });

    this.canvas.style.touchAction = 'none';
  }

  update(deltaTime: number, targetFrameDuration = 16): void {
    const timeScale = deltaTime / targetFrameDuration + 0.00001;
    let angleFactor = timeScale;
    let snapRotation = quat.create();

    if (this.isPointerDown) {
      const INTENSITY = 0.3 * timeScale;
      const ANGLE_AMPLIFICATION = 5 / timeScale;

      const midPointerPos = vec2.sub(vec2.create(), this.pointerPos, this.previousPointerPos);
      vec2.scale(midPointerPos, midPointerPos, INTENSITY);

      if (vec2.sqrLen(midPointerPos) > this.EPSILON) {
        vec2.add(midPointerPos, this.previousPointerPos, midPointerPos);

        const p = this.project(midPointerPos);
        const q = this.project(this.previousPointerPos);
        const a = vec3.normalize(vec3.create(), p);
        const b = vec3.normalize(vec3.create(), q);

        vec2.copy(this.previousPointerPos, midPointerPos);

        angleFactor *= ANGLE_AMPLIFICATION;

        this.quatFromVectors(a, b, this.pointerRotation, angleFactor);
      } else {
        quat.slerp(this.pointerRotation, this.pointerRotation, this.IDENTITY_QUAT, INTENSITY);
      }
    } else {
      const INTENSITY = 0.1 * timeScale;
      quat.slerp(this.pointerRotation, this.pointerRotation, this.IDENTITY_QUAT, INTENSITY);

      if (this.snapTargetDirection) {
        const SNAPPING_INTENSITY = 0.2;
        const a = this.snapTargetDirection;
        const b = this.snapDirection;
        const sqrDist = vec3.squaredDistance(a, b);
        const distanceFactor = Math.max(0.1, 1 - sqrDist * 10);
        angleFactor *= SNAPPING_INTENSITY * distanceFactor;
        this.quatFromVectors(a, b, snapRotation, angleFactor);
      }
    }

    const combinedQuat = quat.multiply(quat.create(), snapRotation, this.pointerRotation);
    this.orientation = quat.multiply(quat.create(), combinedQuat, this.orientation);
    quat.normalize(this.orientation, this.orientation);

    const RA_INTENSITY = 0.8 * timeScale;
    quat.slerp(this._combinedQuat, this._combinedQuat, combinedQuat, RA_INTENSITY);
    quat.normalize(this._combinedQuat, this._combinedQuat);

    const rad = Math.acos(this._combinedQuat[3]) * 2.0;
    const s = Math.sin(rad / 2.0);
    let rv = 0;
    if (s > 0.000001) {
      rv = rad / (2 * Math.PI);
      this.rotationAxis[0] = this._combinedQuat[0] / s;
      this.rotationAxis[1] = this._combinedQuat[1] / s;
      this.rotationAxis[2] = this._combinedQuat[2] / s;
    }

    const RV_INTENSITY = 0.5 * timeScale;
    this._rotationVelocity += (rv - this._rotationVelocity) * RV_INTENSITY;
    this.rotationVelocity = this._rotationVelocity / timeScale;

    this.updateCallback(deltaTime);
  }

  private quatFromVectors(a: vec3, b: vec3, out: quat, angleFactor = 1): { q: quat; axis: vec3; angle: number } {
    const axis = vec3.cross(vec3.create(), a, b);
    vec3.normalize(axis, axis);
    const d = Math.max(-1, Math.min(1, vec3.dot(a, b)));
    const angle = Math.acos(d) * angleFactor;
    quat.setAxisAngle(out, axis, angle);
    return { q: out, axis, angle };
  }

  private project(pos: vec2): vec3 {
    const r = 2;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const s = Math.max(w, h) - 1;

    const x = (2 * pos[0] - w - 1) / s;
    const y = (2 * pos[1] - h - 1) / s;
    let z = 0;
    const xySq = x * x + y * y;
    const rSq = r * r;

    if (xySq <= rSq / 2.0) {
      z = Math.sqrt(rSq - xySq);
    } else {
      z = rSq / Math.sqrt(xySq);
    }
    return vec3.fromValues(-x, y, z);
  }
}

/* ═══════════════════════════════════════════════════════════
   InfiniteGridMenu – Core 3D Engine
   ═══════════════════════════════════════════════════════════ */

interface CameraSetup {
  matrix: mat4;
  near: number;
  far: number;
  fov: number;
  aspect: number;
  position: vec3;
  up: vec3;
  matrices: {
    view: mat4;
    projection: mat4;
    inversProjection: mat4;
  };
}

class InfiniteGridMenu {
  private TARGET_FRAME_DURATION = 1000 / 60;
  private SPHERE_RADIUS = 2;

  private time = 0;
  private deltaTime = 0;
  private deltaFrames = 0;
  private frames = 0;

  canvas: HTMLCanvasElement;
  items: InfiniteMenuItem[];
  private onActiveItemChange: (index: number) => void;
  private onMovementChange: (moving: boolean) => void;
  private scaleFactor: number;

  nearestVertexIndex: number | null = null;
  smoothRotationVelocity = 0;
  movementActive = false;

  private gl: WebGL2RenderingContext;
  private discProgram: WebGLProgram;
  private discLocations: Record<string, WebGLUniformLocation | null>;
  private discGeo: Geometry;
  private discBuffers: GeoData;
  private discVAO: WebGLVertexArrayObject;
  private discInstances: {
    matricesArray: Float32Array;
    matrices: Float32Array[];
    buffer: WebGLBuffer;
  };
  private instancePositions: vec3[];
  private DISC_INSTANCE_COUNT: number;
  private worldMatrix: mat4;
  private tex: WebGLTexture;
  private atlasSize: number;
  private control: ArcballControl;
  private _raf = 0;

  camera: CameraSetup;

  constructor(
    canvas: HTMLCanvasElement,
    items: InfiniteMenuItem[],
    onActiveItemChange: (index: number) => void,
    onMovementChange: (moving: boolean) => void,
    onInit: ((sk: InfiniteGridMenu) => void) | null,
    scale: number,
  ) {
    this.canvas = canvas;
    this.items = items || [];
    this.onActiveItemChange = onActiveItemChange || (() => {});
    this.onMovementChange = onMovementChange || (() => {});
    this.scaleFactor = scale;

    this.camera = {
      matrix: mat4.create(),
      near: 0.1,
      far: 40,
      fov: Math.PI / 4,
      aspect: 1,
      position: vec3.fromValues(0, 0, 3 * scale),
      up: vec3.fromValues(0, 1, 0),
      matrices: {
        view: mat4.create(),
        projection: mat4.create(),
        inversProjection: mat4.create(),
      },
    };

    // Initialize WebGL
    this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false })!;
    if (!this.gl) {
      throw new Error('InfiniteMenu: No WebGL 2 context available');
    }

    // Create shader program
    this.discProgram = createProgram(
      this.gl,
      [DISC_VERT, DISC_FRAG],
      null,
      {
        aModelPosition: 0,
        aModelNormal: 1,
        aModelUvs: 2,
        aInstanceMatrix: 3,
      },
    )!;

    // Get all uniform locations
    this.discLocations = {
      aModelPosition: this.gl.getAttribLocation(this.discProgram, 'aModelPosition'),
      aModelUvs: this.gl.getAttribLocation(this.discProgram, 'aModelUvs'),
      aInstanceMatrix: this.gl.getAttribLocation(this.discProgram, 'aInstanceMatrix'),
      uWorldMatrix: this.gl.getUniformLocation(this.discProgram, 'uWorldMatrix'),
      uViewMatrix: this.gl.getUniformLocation(this.discProgram, 'uViewMatrix'),
      uProjectionMatrix: this.gl.getUniformLocation(this.discProgram, 'uProjectionMatrix'),
      uCameraPosition: this.gl.getUniformLocation(this.discProgram, 'uCameraPosition'),
      uScaleFactor: this.gl.getUniformLocation(this.discProgram, 'uScaleFactor'),
      uRotationAxisVelocity: this.gl.getUniformLocation(this.discProgram, 'uRotationAxisVelocity'),
      uTex: this.gl.getUniformLocation(this.discProgram, 'uTex'),
      uFrames: this.gl.getUniformLocation(this.discProgram, 'uFrames'),
      uItemCount: this.gl.getUniformLocation(this.discProgram, 'uItemCount'),
      uAtlasSize: this.gl.getUniformLocation(this.discProgram, 'uAtlasSize'),
    };

    // Build disc geometry
    this.discGeo = new DiscGeometry(56, 1);
    this.discBuffers = this.discGeo.data;
    this.discVAO = makeVertexArray(
      this.gl,
      [
        [makeBuffer(this.gl, this.discBuffers.vertices, this.gl.STATIC_DRAW), this.discLocations.aModelPosition ?? 0, 3],
        [makeBuffer(this.gl, this.discBuffers.uvs, this.gl.STATIC_DRAW), this.discLocations.aModelUvs ?? 2, 2],
      ],
      this.discBuffers.indices,
    );

    // Build icosahedron sphere for instance positions
    const icoGeo = new IcosahedronGeometry();
    icoGeo.subdivide(1).spherize(this.SPHERE_RADIUS);
    this.instancePositions = icoGeo.vertices.map((v) => v.position);
    this.DISC_INSTANCE_COUNT = icoGeo.vertices.length;

    // Initialize disc instances
    this.discInstances = this.initDiscInstances(this.DISC_INSTANCE_COUNT);

    // World matrix
    this.worldMatrix = mat4.create();

    // Texture atlas
    this.tex = this.initTexture();

    // Arcball control
    this.control = new ArcballControl(this.canvas, (deltaTime) => this.onControlUpdate(deltaTime));

    // Camera setup
    this.updateCameraMatrix();
    this.updateProjectionMatrix();
    this.resize();

    if (onInit) onInit(this);
  }

  resize(): void {
    const gl = this.gl;
    const needsResize = resizeCanvasToDisplaySize(gl.canvas);
    if (needsResize) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    this.updateProjectionMatrix();
  }

  run = (time = 0): void => {
    this.deltaTime = Math.min(32, time - this.time);
    this.time = time;
    this.deltaFrames = this.deltaTime / this.TARGET_FRAME_DURATION;
    this.frames += this.deltaFrames;

    this.animate(this.deltaTime);
    this.render();

    this._raf = requestAnimationFrame((t) => this.run(t));
  };

  destroy(): void {
    if (this._raf) cancelAnimationFrame(this._raf);
  }

  /* ── Texture Atlas ─────────────────────────────────── */

  private initTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = createAndSetupTexture(gl, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);

    const itemCount = Math.max(1, this.items.length);
    this.atlasSize = Math.ceil(Math.sqrt(itemCount));
    const cellSize = 512;

    const atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = this.atlasSize * cellSize;
    atlasCanvas.height = this.atlasSize * cellSize;
    const ctx = atlasCanvas.getContext('2d')!;

    // Fill with black initially
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, atlasCanvas.width, atlasCanvas.height);

    Promise.all(
      this.items.map(
        (item) =>
          new Promise<HTMLImageElement>((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(img);
            img.src = item.image;
          }),
      ),
    ).then((images) => {
      images.forEach((img, i) => {
        const x = (i % this.atlasSize) * cellSize;
        const y = Math.floor(i / this.atlasSize) * cellSize;
        ctx.drawImage(img, x, y, cellSize, cellSize);
      });

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
      gl.generateMipmap(gl.TEXTURE_2D);
    });

    return tex;
  }

  /* ── Instance Buffers ──────────────────────────────── */

  private initDiscInstances(count: number): { matricesArray: Float32Array; matrices: Float32Array[]; buffer: WebGLBuffer } {
    const gl = this.gl;
    const matricesArray = new Float32Array(count * 16);
    const matrices: Float32Array[] = [];
    const buffer = gl.createBuffer()!;

    for (let i = 0; i < count; ++i) {
      const instanceMatrixArray = new Float32Array(matricesArray.buffer, i * 16 * 4, 16);
      instanceMatrixArray.set(mat4.create());
      matrices.push(instanceMatrixArray);
    }

    gl.bindVertexArray(this.discVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, matricesArray.byteLength, gl.DYNAMIC_DRAW);

    const mat4AttribSlotCount = 4;
    const bytesPerMatrix = 16 * 4;
    for (let j = 0; j < mat4AttribSlotCount; ++j) {
      const loc = (this.discLocations.aInstanceMatrix ?? 3) + j;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, bytesPerMatrix, j * 4 * 4);
      gl.vertexAttribDivisor(loc, 1);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindVertexArray(null);

    return { matricesArray, matrices, buffer };
  }

  /* ── Animation Loop ────────────────────────────────── */

  private animate(deltaTime: number): void {
    const gl = this.gl;
    this.control.update(deltaTime, this.TARGET_FRAME_DURATION);

    const positions = this.instancePositions.map((p) =>
      vec3.transformQuat(vec3.create(), p, this.control.orientation),
    );

    const scale = 0.25;
    const SCALE_INTENSITY = 0.6;

    positions.forEach((p, ndx) => {
      const s = (Math.abs(p[2]) / this.SPHERE_RADIUS) * SCALE_INTENSITY + (1 - SCALE_INTENSITY);
      const finalScale = s * scale;

      const matrix = mat4.create();
      const neg = vec3.negate(vec3.create(), p);
      const tmpA = mat4.create();
      const tmpB = mat4.create();
      const tmpC = mat4.create();
      const tmpD = mat4.create();

      mat4.multiply(matrix, mat4.fromTranslation(tmpA, neg), mat4.targetTo(tmpB, [0, 0, 0], p, [0, 1, 0]));
      mat4.multiply(matrix, matrix, mat4.fromScaling(tmpC, [finalScale, finalScale, finalScale]));
      mat4.multiply(matrix, matrix, mat4.fromTranslation(tmpD, [0, 0, -this.SPHERE_RADIUS]));

      mat4.copy(this.discInstances.matrices[ndx], matrix);
    });

    gl.bindBuffer(gl.ARRAY_BUFFER, this.discInstances.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.discInstances.matricesArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    this.smoothRotationVelocity = this.control.rotationVelocity;
  }

  /* ── Render ────────────────────────────────────────── */

  private render(): void {
    const gl = this.gl;
    gl.useProgram(this.discProgram);

    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.uniformMatrix4fv(this.discLocations.uWorldMatrix!, false, this.worldMatrix);
    gl.uniformMatrix4fv(this.discLocations.uViewMatrix!, false, this.camera.matrices.view);
    gl.uniformMatrix4fv(this.discLocations.uProjectionMatrix!, false, this.camera.matrices.projection);
    gl.uniform3f(
      this.discLocations.uCameraPosition!,
      this.camera.position[0],
      this.camera.position[1],
      this.camera.position[2],
    );
    gl.uniform4f(
      this.discLocations.uRotationAxisVelocity!,
      this.control.rotationAxis[0],
      this.control.rotationAxis[1],
      this.control.rotationAxis[2],
      this.smoothRotationVelocity * 1.1,
    );

    gl.uniform1i(this.discLocations.uItemCount!, this.items.length);
    gl.uniform1i(this.discLocations.uAtlasSize!, this.atlasSize);
    gl.uniform1f(this.discLocations.uFrames!, this.frames);
    gl.uniform1f(this.discLocations.uScaleFactor!, this.scaleFactor);
    gl.uniform1i(this.discLocations.uTex!, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);

    gl.bindVertexArray(this.discVAO);
    gl.drawElementsInstanced(
      gl.TRIANGLES,
      this.discBuffers.indices.length,
      gl.UNSIGNED_SHORT,
      0,
      this.DISC_INSTANCE_COUNT,
    );
  }

  /* ── Camera ────────────────────────────────────────── */

  private updateCameraMatrix(): void {
    mat4.targetTo(this.camera.matrix, this.camera.position, [0, 0, 0], this.camera.up);
    mat4.invert(this.camera.matrices.view, this.camera.matrix);
  }

  private updateProjectionMatrix(): void {
    const gl = this.gl;
    this.camera.aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
    const height = this.SPHERE_RADIUS * 0.35;
    const distance = this.camera.position[2];

    if (this.camera.aspect > 1) {
      this.camera.fov = 2 * Math.atan(height / distance);
    } else {
      this.camera.fov = 2 * Math.atan(height / this.camera.aspect / distance);
    }

    mat4.perspective(
      this.camera.matrices.projection,
      this.camera.fov,
      this.camera.aspect,
      this.camera.near,
      this.camera.far,
    );
    mat4.invert(this.camera.matrices.inversProjection, this.camera.matrices.projection);
  }

  /* ── Control Callback ──────────────────────────────── */

  private onControlUpdate(deltaTime: number): void {
    const timeScale = deltaTime / this.TARGET_FRAME_DURATION + 0.0001;
    let damping = 5 / timeScale;
    let cameraTargetZ = 3 * this.scaleFactor;

    const isMoving = this.control.isPointerDown || Math.abs(this.smoothRotationVelocity) > 0.01;

    if (isMoving !== this.movementActive) {
      this.movementActive = isMoving;
      this.onMovementChange(isMoving);
    }

    if (!this.control.isPointerDown) {
      const nearestVertexIndex = this.findNearestVertexIndex();
      const itemIndex = nearestVertexIndex % Math.max(1, this.items.length);
      this.onActiveItemChange(itemIndex);
      const snapDirection = vec3.normalize(vec3.create(), this.getVertexWorldPosition(nearestVertexIndex));
      this.control.snapTargetDirection = snapDirection;
    } else {
      cameraTargetZ += this.control.rotationVelocity * 80 + 2.5;
      damping = 7 / timeScale;
    }

    this.camera.position[2] += (cameraTargetZ - this.camera.position[2]) / damping;
    this.updateCameraMatrix();
  }

  private findNearestVertexIndex(): number {
    const n = this.control.snapDirection;
    const inversOrientation = quat.conjugate(quat.create(), this.control.orientation);
    const nt = vec3.transformQuat(vec3.create(), n, inversOrientation);

    let maxD = -1;
    let nearestVertexIndex = 0;
    for (let i = 0; i < this.instancePositions.length; ++i) {
      const d = vec3.dot(nt, this.instancePositions[i]);
      if (d > maxD) {
        maxD = d;
        nearestVertexIndex = i;
      }
    }
    return nearestVertexIndex;
  }

  private getVertexWorldPosition(index: number): vec3 {
    const nearestVertexPos = this.instancePositions[index];
    return vec3.transformQuat(vec3.create(), nearestVertexPos, this.control.orientation);
  }
}

/* ═══════════════════════════════════════════════════════════
   React Component
   ═══════════════════════════════════════════════════════════ */

const DEFAULT_ITEMS: InfiniteMenuItem[] = [
  {
    image: 'https://picsum.photos/900/900?grayscale',
    link: 'https://google.com/',
    title: '',
    description: '',
  },
];

export default function InfiniteMenu({ items = [], scale = 1.0 }: InfiniteMenuProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeItem, setActiveItem] = useState<InfiniteMenuItem | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  const handleActiveItem = useCallback(
    (index: number) => {
      const itemIndex = index % Math.max(1, items.length);
      setActiveItem(items[itemIndex] ?? null);
    },
    [items],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let sketch: InfiniteGridMenu | null = null;

    try {
      sketch = new InfiniteGridMenu(
        canvas,
        items.length ? items : DEFAULT_ITEMS,
        handleActiveItem,
        setIsMoving,
        (sk) => sk.run(),
        scale,
      );
    } catch (err) {
      console.error('InfiniteMenu initialization failed:', err);
    }

    const handleResize = () => {
      if (sketch) {
        sketch.resize();
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sketch) {
        sketch.destroy();
      }
    };
  }, [items, scale, handleActiveItem]);

  const handleButtonClick = () => {
    if (!activeItem?.link) return;
    if (activeItem.link.startsWith('http')) {
      window.open(activeItem.link, '_blank');
    }
  };

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="cursor-grab w-full h-full overflow-hidden relative outline-none active:cursor-grabbing"
        style={{ touchAction: 'none' }}
      />

      {activeItem && (
        <>
          <h2
            className={`
              select-none
              absolute
              font-black
              text-white
              [font-size:4rem]
              left-[1.6em]
              top-1/2
              transform
              translate-x-[20%]
              -translate-y-1/2
              transition-all
              ease-[cubic-bezier(0.25,0.1,0.25,1.0)]
              ${
                isMoving
                  ? 'opacity-0 pointer-events-none duration-[100ms]'
                  : 'opacity-100 pointer-events-auto duration-[500ms]'
              }
            `}
          >
            {activeItem.title}
          </h2>

          <p
            className={`
              select-none
              absolute
              max-w-[10ch]
              text-[1.5rem]
              text-white/70
              top-1/2
              right-[1%]
              transition-all
              ease-[cubic-bezier(0.25,0.1,0.25,1.0)]
              ${
                isMoving
                  ? 'opacity-0 pointer-events-none duration-[100ms] translate-x-[-60%] -translate-y-1/2'
                  : 'opacity-100 pointer-events-auto duration-[500ms] translate-x-[-90%] -translate-y-1/2'
              }
            `}
          >
            {activeItem.description}
          </p>

          {activeItem.link && (
            <div
              onClick={handleButtonClick}
              className={`
                absolute
                left-1/2
                z-10
                w-[60px]
                h-[60px]
                grid
                place-items-center
                bg-[#00ffff]
                border-[5px]
                border-black
                rounded-full
                cursor-pointer
                transition-all
                ease-[cubic-bezier(0.25,0.1,0.25,1.0)]
                ${
                  isMoving
                    ? 'bottom-[-80px] opacity-0 pointer-events-none duration-[100ms] scale-0 -translate-x-1/2'
                    : 'bottom-[3.8em] opacity-100 pointer-events-auto duration-[500ms] scale-100 -translate-x-1/2'
                }
              `}
            >
              <span className="select-none relative text-[#120F17] top-[2px] text-[26px] leading-none">
                &#x2197;
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}