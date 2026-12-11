import { onCleanup, onMount } from "solid-js";

import styles from "./RootringArtwork.module.css";

const VERTEX = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_size;
uniform vec3 u_color;
uniform float u_strength;
uniform float u_grain;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 blend = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), blend.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0)), blend.x),
    blend.y
  );
}

float pulp(vec2 p) {
  float value = 0.0;
  float weight = 0.5;
  for (int i = 0; i < 4; i++) {
    value += weight * noise(p);
    p = mat2(1.6, -1.2, 1.2, 1.6) * p + vec2(8.7, 3.1);
    weight *= 0.5;
  }
  return value;
}

float surface(vec2 p) {
  vec2 warp = vec2(pulp(p * 1.7 + 7.3), pulp(p * 1.7 - 5.2));
  return pulp(p * 4.0 + warp * 2.5);
}

void main() {
  vec2 p = v_uv * u_size / 60.0 + vec2(13.9, 4.7);
  float height = surface(p);
  float slope = surface(p + vec2(0.025, 0.018)) - height;
  float fibers = noise(vec2(p.x * 2.8, p.y * 170.0 + height * 8.0));
  float crossFibers = noise(vec2(p.x * 110.0, p.y * 3.2));
  float grain = hash(floor(v_uv * u_size) + vec2(19.0, 31.0)) - 0.5;
  vec2 edgeDistance = min(v_uv, 1.0 - v_uv) * u_size;
  float edge = 1.0 - smoothstep(0.0, min(12.0, u_size.y * 0.2),
    min(edgeDistance.x, edgeDistance.y));
  float stains = smoothstep(0.43, 0.72, pulp(p * 1.3 + height));
  float relief = (height - 0.46) * 0.12 + slope * 0.55;
  float texture = (fibers - 0.5) * 0.035
    + (crossFibers - 0.5) * 0.018 + grain * u_grain;
  vec3 color = u_color * (1.0 + u_strength * (relief + texture));
  color -= u_strength * (edge * 0.46 + stains * 0.3)
    * vec3(0.055, 0.095, 0.14);
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

interface Props {
  width: number;
  height: number;
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not allocate parchment shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message ?? "Could not compile parchment shader");
  }
  return shader;
}

export function Parchment(props: Props) {
  let canvas!: HTMLCanvasElement;

  onMount(() => {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      canvas.dataset.parchmentStatus = "fallback";
      return;
    }
    const lostContext = () => {
      canvas.dataset.parchmentStatus = "fallback";
    };
    canvas.addEventListener("webglcontextlost", lostContext);
    onCleanup(() => {
      canvas.removeEventListener("webglcontextlost", lostContext);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    });

    const shaders: WebGLShader[] = [];
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    try {
      for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
      ] as const) {
        shaders.push(compile(gl, type, source));
      }
      program = gl.createProgram();
      if (!program) throw new Error("Could not allocate parchment program");
      for (const shader of shaders) gl.attachShader(program, shader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(
          gl.getProgramInfoLog(program) ?? "Could not link parchment program",
        );
      }
      gl.useProgram(program);
      buffer = gl.createBuffer();
      if (!buffer) throw new Error("Could not allocate parchment geometry");
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const position = gl.getAttribLocation(program, "a_position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const parent = canvas.parentElement;
      if (!parent) throw new Error("Parchment must be inside artwork");
      const color = getComputedStyle(parent)
        .backgroundColor.match(/[\d.]+/g)
        ?.slice(0, 3)
        .map(Number);
      if (
        !color ||
        color.length !== 3 ||
        color.some((channel) => !Number.isFinite(channel))
      ) {
        throw new Error("Could not read the artwork's parchment color");
      }
      const [red = 240, green = 230, blue = 225] = color;
      gl.uniform3f(
        gl.getUniformLocation(program, "u_color"),
        red / 255,
        green / 255,
        blue / 255,
      );
      gl.uniform2f(
        gl.getUniformLocation(program, "u_size"),
        props.width,
        props.height,
      );
      gl.uniform1f(
        gl.getUniformLocation(program, "u_strength"),
        props.height < 40 ? 0.3 : 0.65,
      );
      gl.uniform1f(
        gl.getUniformLocation(program, "u_grain"),
        props.height < 40 ? 0.035 : 0.16,
      );
      gl.viewport(0, 0, props.width, props.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.finish();
      if (gl.getError() !== gl.NO_ERROR)
        throw new Error("Could not draw parchment");
      canvas.dataset.parchmentStatus = "ready";
    } catch (error) {
      canvas.dataset.parchmentStatus = "fallback";
      canvas.dataset.parchmentError =
        error instanceof Error ? error.message : String(error);
    } finally {
      gl.useProgram(null);
      for (const shader of shaders) gl.deleteShader(shader);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
    }
  });

  return (
    <canvas
      ref={canvas}
      class={styles.parchment}
      width={props.width}
      height={props.height}
      data-parchment-status="pending"
      aria-hidden="true"
    />
  );
}
