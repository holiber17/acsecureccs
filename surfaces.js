import * as T from "three";

// Una textura compartida. Los cuatro acabados se proyectan en metros para
// conservar la misma escala al cambiar la distribución de las habitaciones.
let atlas;
export function materials() {
  if (!atlas) {
    atlas = new T.Texture(document.getElementById("materials"));
    atlas.anisotropy = 4;
    atlas.flipY = false;
    atlas.needsUpdate = true;
  }
  // El volumen almacena la ocupación de los muebles, muros y pavimentos.
  // Su pirámide de mipmaps ofrece sombra de contacto a distintas distancias
  // sin depender del ángulo desde el que se mira la maqueta.
  const nx = 160,
    ny = 72,
    nz = 144,
    s = 12;
  const data = new Uint8Array(nx * ny * nz);
  function block(x, y, z, w, h, d, intensity = 255) {
    const box = (center, dim, n) => {
      const start = center * s + n / 2;
      return [
        Math.max(0, Math.floor(start - (dim * s) / 2)),
        Math.min(n, Math.ceil(start + (dim * s) / 2)),
      ];
    };
    const [x1, x2] = box(x, w, nx),
      [y1, y2] = box(y - 1.5, h, ny),
      [z1, z2] = box(z, d, nz);
    for (let k = z1; k < z2; k++)
      for (let j = y1; j < y2; j++) {
        const a = (k * ny + j) * nx;
        for (let i = a + x1; i < a + x2; i++)
          data[i] = Math.max(data[i], intensity);
      }
  }
  const volume = new T.Data3DTexture(data, nx, ny, nz);
  volume.format = T.RedFormat;
  volume.generateMipmaps = true;
  volume.minFilter = T.LinearMipmapLinearFilter;
  volume.magFilter = T.LinearFilter;
  volume.needsUpdate = true;
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.76,
  });
  surface.addEventListener("dispose", () => volume.dispose());
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.fabrics = { value: atlas };
    shader.uniforms.occupancy = { value: volume };
    shader.vertexShader =
      "attribute float finish; varying float finishId; varying vec3 localP, localN;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
   finishId = finish;
   localP = (modelMatrix*vec4(position,1.)).xyz;
   localN = mat3(modelMatrix)*normal;
   #include <project_vertex>
   `,
      );
    shader.fragmentShader =
      `
   uniform sampler2D fabrics;
   uniform highp sampler3D occupancy;
   varying float finishId;
   varying vec3 localP,localN;
   float contact(vec3 p,vec3 n,float f,float level){
     vec3 t=(p*12.+vec3(80.,18.,72.)+n*f)/vec3(160.,72.,144.);
     return textureLod(occupancy,t,level).r;
   }
   ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    vec3 nW = normalize(localN)*(gl_FrontFacing?1.:-1.);
    vec3 major=abs(nW);
    vec2 plane=major.y>.59?localP.xz:vec2(major.z>major.x?localP.x:localP.z,-localP.y);
    float id=finishId;
    if(id>.5&&id<5.5){
      vec2 quadrant=vec2(0.);
      vec2 coord=plane;
      if(id<2.5){
       coord=(id<1.5?plane:plane.yx)/vec2(2.4,1.12);
      }else if(id<3.5){quadrant=vec2(1.,0.);coord=plane/1.75;}
      else if(id<4.5){quadrant=vec2(0.,1.);coord=plane*vec2(.66,1.24);}
      else{quadrant=vec2(1.);coord=plane/.78;}
      vec2 tile=abs(fract(coord*.5)*2.-1.);
      vec2 tex=quadrant*.5+.009+tile*.482;
      vec3 col=textureGrad(fabrics,tex,dFdx(coord)*.482,dFdy(coord)*.482).rgb;
      if(id<2.5)diffuseColor.rgb*=pow(col/vec3(.726,.496,.298),vec3(1.58));
      else if(id<3.5)diffuseColor.rgb*=pow(col/vec3(.868,.818,.769),vec3(2.05));
      else if(id<4.5)diffuseColor.rgb*=pow(col/vec3(.71,.61,.51),vec3(2.26));
      else diffuseColor.rgb*=col/vec3(.8,.75,.69);
    }
    if(id>6.5&&id<8.5){
      vec3 ray=reflect(normalize(localP-cameraPosition),nW);
      float stripe=smoothstep(.57,.64,ray.y)*(1.-smoothstep(.76,.9,ray.y));
      vec3 reflected=mix(vec3(.03,.046,.073),vec3(.35,.52,.75),smoothstep(-.3,1.,ray.y));
      float fres=pow(1.-abs(dot(nW,normalize(cameraPosition-localP))),2.);
      diffuseColor.rgb+=reflected*(.035+.29*fres+.24*stripe)*(id>7.5?1.35:.57);
    }
   `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
     #include <roughnessmap_fragment>
     if(finishId>6.5)roughnessFactor=.34;
   `,
      )
      .replace(
        "#include <aomap_fragment>",
        `
     #include <aomap_fragment>
     float localOcclusion=contact(localP,nW,1.75,.85)*.8+contact(localP,nW,3.1,1.7)*.68+contact(localP,nW,6.4,2.8)*.63;
     float shade=exp(-localOcclusion*1.86);
     if(id>5.5&&id<6.5)shade=mix(.38,1.,shade);
     reflectedLight.indirectDiffuse*=shade;
     reflectedLight.directDiffuse*=mix(.48,1.,shade);
   `,
      );
  };
  return { surface, block };
}
