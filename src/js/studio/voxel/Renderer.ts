import { CORNERS, FACES, type Face } from "./Mapping";
import { equalTexture, type TexturePixels } from "./Texture";
export class VoxelRenderer {
  readonly gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private buffer: WebGLBuffer;
  private textures = new Map<
    Face,
    { texture: WebGLTexture; pixels: TexturePixels }
  >();
  private disposed = false;
  private inputs = new Map<Face, TexturePixels>();
  uploads = 0;
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true
    });
    if (!gl) {
      throw new Error("WebGL unavailable. The 2D editor remains available.");
    }
    this.gl = gl;
    const shaders: WebGLShader[] = [];
    const program = gl.createProgram(),
      buffer = gl.createBuffer();
    if (!program || !buffer) {
      if (program) {
        gl.deleteProgram(program);
      }
      if (buffer) {
        gl.deleteBuffer(buffer);
      }
      throw new Error("Could not create voxel resources");
    }
    this.program = program;
    this.buffer = buffer;
    try {
      for (const [type, code] of [
        [
          gl.VERTEX_SHADER,
          "attribute vec3 p; attribute vec2 uv; varying vec2 v; void main(){v=uv;gl_Position=vec4(p,1.0);}"
        ],
        [
          gl.FRAGMENT_SHADER,
          "precision mediump float; varying vec2 v; uniform sampler2D tex; uniform float light; void main(){vec4 c=texture2D(tex,v);if(c.a==0.0)discard;gl_FragColor=vec4(c.rgb*light,c.a);}"
        ]
      ] as const) {
        const shader = gl.createShader(type);
        if (!shader) {
          throw new Error("Could not create voxel shader");
        }
        shaders.push(shader);
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error("Could not compile voxel shader");
        }
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error("Could not link voxel shader");
      }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [name, count, offset] of [
        ["p", 3, 0],
        ["uv", 2, 12]
      ] as const) {
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, count, gl.FLOAT, false, 20, offset);
      }
      gl.uniform1i(gl.getUniformLocation(program, "tex"), 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    } catch (e) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      throw e;
    } finally {
      for (const shader of shaders) {
        gl.deleteShader(shader);
      }
    }
  }
  setFace(face: Face, pixels: TexturePixels): boolean {
    if (this.disposed || this.gl.isContextLost()) {
      return false;
    }
    if (this.inputs.get(face) === pixels) {
      return false;
    }
    const old = this.textures.get(face);
    if (equalTexture(old?.pixels, pixels)) {
      this.inputs.set(face, pixels);
      return false;
    }
    const gl = this.gl,
      texture = old?.texture || gl.createTexture();
    if (!texture) {
      throw new Error("Could not create voxel texture");
    }
    if (
      !Number.isInteger(pixels.width) ||
      !Number.isInteger(pixels.height) ||
      pixels.width < 1 ||
      pixels.height < 1 ||
      pixels.width > 1024 ||
      pixels.height > 1024 ||
      pixels.width > gl.getParameter(gl.MAX_TEXTURE_SIZE) ||
      pixels.height > gl.getParameter(gl.MAX_TEXTURE_SIZE) ||
      pixels.rgba.length !== pixels.width * pixels.height * 4
    ) {
      if (!old) {
        gl.deleteTexture(texture);
      }
      throw new Error("Invalid voxel texture size");
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
      gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    }
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    }
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      pixels.width,
      pixels.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixels.rgba
    );
    this.textures.set(face, {
      texture,
      pixels: { ...pixels, rgba: pixels.rgba.slice() }
    });
    this.inputs.set(face, pixels);
    this.uploads++;
    return true;
  }
  draw(
    yaw: number,
    pitch: number,
    zoom: number,
    composition: boolean,
    background: string,
    light: boolean
  ): void {
    if (this.disposed || this.gl.isContextLost()) {
      return;
    }
    const gl = this.gl,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      aspect = this.canvas.width / this.canvas.height;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const rgb = /^#[a-f0-9]{6}$/i.test(background)
      ? [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16) / 255)
      : [0.08, 0.1, 0.12];
    gl.clearColor(rgb[0], rgb[1], rgb[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const rotate = (p: number[]) => {
      const x = c * p[0] - s * p[2],
        z = s * p[0] + c * p[2];
      return [x, cp * p[1] - sp * z, sp * p[1] + cp * z];
    };
    const cubes = composition
      ? [
          [-1.1, 0, 0],
          [1.1, 0, 0],
          [-1.1, 2.2, 0]
        ]
      : [[0, 0, 0]];
    const quads = cubes
      .flatMap((center) =>
        FACES.map((face) => {
          const points = CORNERS[face].map((p) =>
            rotate(
              p.map(
                (v, i) => v + center[i] - (composition && i === 1 ? 1.1 : 0)
              )
            )
          );
          return { face, points, z: points.reduce((n, p) => n + p[2], 0) / 4 };
        })
      )
      .sort((a, b) => a.z - b.z);
    const uv = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    ];
    for (const q of quads) {
      const texture = this.textures.get(q.face);
      if (!texture) {
        continue;
      }
      const vertices = [0, 1, 2, 0, 2, 3].flatMap((i) => [
        (q.points[i][0] * zoom) / aspect,
        q.points[i][1] * zoom,
        -q.points[i][2] / 32,
        ...uv[i]
      ]);
      gl.bindTexture(gl.TEXTURE_2D, texture.texture);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.DYNAMIC_DRAW
      );
      gl.uniform1f(
        gl.getUniformLocation(this.program, "light"),
        light
          ? {
              top: 1,
              bottom: 0.5,
              front: 0.9,
              back: 0.65,
              right: 0.75,
              left: 0.8
            }[q.face]
          : 1
      );
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }
  get resourceCount(): number {
    return this.textures.size;
  }
  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    if (!this.gl.isContextLost()) {
      this.gl.useProgram(null);
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);
      this.gl.bindTexture(this.gl.TEXTURE_2D, null);
    }
    for (const { texture } of this.textures.values()) {
      this.gl.deleteTexture(texture);
    }
    this.textures.clear();
    this.inputs.clear();
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.program);
  }
}
