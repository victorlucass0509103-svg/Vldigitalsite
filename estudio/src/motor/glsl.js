/* Trechos de GLSL compartilhados. O hash é inteiro (pcg3d): dá o mesmo resultado em qualquer placa de vídeo. */
export const RUIDO = /* glsl */`
uvec3 pcg3(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 h33(vec3 p){ return vec3(pcg3(uvec3(ivec3(p) + 32768)))*(1./4294967295.); }
float h13(vec3 p){ return h33(p).x; }
float ruido(vec3 p){
  vec3 i = floor(p), f = p - i, u = f*f*f*(f*(f*6. - 15.) + 10.);
  #define GR(o) dot(h33(i + o)*2. - 1., f - o)
  return mix(mix(mix(GR(vec3(0,0,0)), GR(vec3(1,0,0)), u.x), mix(GR(vec3(0,1,0)), GR(vec3(1,1,0)), u.x), u.y),
             mix(mix(GR(vec3(0,0,1)), GR(vec3(1,0,1)), u.x), mix(GR(vec3(0,1,1)), GR(vec3(1,1,1)), u.x), u.y), u.z);
}
float fbm(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < 5; i++){ s += a*ruido(p); p = p*2.03 + 7.1; a *= .5; } return s; }
float fbm3(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < 3; i++){ s += a*ruido(p); p = p*2.03 + 7.1; a *= .5; } return s; }
vec2 voronoi(vec3 p){ vec3 i = floor(p), f = p - i; float a = 9., b = 9.; for(int z = -1; z <= 1; z++) for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec3 g = vec3(x, y, z); float d = length(g + h33(i + g) - f); if(d < a){ b = a; a = d; } else if(d < b) b = d; } return vec2(a, b); }
mat2 gira(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
`;
export const VERT_TELA = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
