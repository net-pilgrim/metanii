<script lang="ts">
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';

  interface Props {
    count: number;
    stepIndex: number;
    cycleStartStep: number;
    limit: number;
    dragOffset: number;
    atLimit: boolean;
  }

  let {
    count,
    stepIndex,
    cycleStartStep,
    limit,
    dragOffset,
    atLimit
  }: Props = $props();

  let visualStep = $derived(stepIndex);
  let glow = $state(0);
  let elapsed = $state(0);

  // Curve and geometries created once
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 4.6, -0.2),
    new THREE.Vector3(0.12, 2.2, 0.1),
    new THREE.Vector3(0, 0, 0.25),
    new THREE.Vector3(-0.12, -2.2, 0.1),
    new THREE.Vector3(-0.35, -4.6, -0.2)
  ]);

  const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.055, 10, false);
  const beadGeo = new THREE.SphereGeometry(0.42, 32, 24);
  const knotGeo = new THREE.TorusGeometry(0.14, 0.045, 10, 20);

  const offsets = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

  useTask((delta) => {
    elapsed += delta;
    const targetVisual = stepIndex + dragOffset;
    visualStep += (targetVisual - visualStep) * (1 - Math.exp(-16 * delta));
    const targetGlow = atLimit ? 1 : 0;
    glow += (targetGlow - glow) * (1 - Math.exp(-16 * delta));
  });

  let centerGlowIntensity = $derived(0.3 + glow * 2.9);
</script>

<!-- Camera -->
<T.PerspectiveCamera makeDefault position={[0, 0, 7.2]} fov={42} />

<!-- Lighting -->
<T.AmbientLight color="#fff4e6" intensity={0.55} />
<T.DirectionalLight position={[4, 6, 5]} color="#fff6ea" intensity={1.8} />
<T.PointLight position={[-3, -2, 3]} color="#d49a45" intensity={1.1} />
<T.PointLight position={[0, 0, 1.8]} color="#f5b841" intensity={centerGlowIntensity} />

<!-- Prayer rope cord -->
<T.Mesh geometry={tubeGeo}>
  <T.MeshStandardMaterial color="#3b2d23" roughness={0.9} />
</T.Mesh>

<!-- 3D Beads along the cord -->
{#each offsets as offset}
  {@const baseStep = Math.round(visualStep)}
  {@const beadIndex = baseStep + offset}
  {@const t = 0.5 + (visualStep - beadIndex) * 0.11}
  {#if t > 0.02 && t < 0.98}
    {@const point = curve.getPointAt(t)}
    {@const dist = Math.abs(t - 0.5)}
    {@const diff = beadIndex - cycleStartStep}
    {@const isMarker = diff > 0 && diff % limit === 0}
    {@const isCentered = Math.abs(offset) === 0}
    {@const scaleBase = 1 + Math.max(0, 1 - dist * 5) * 0.14}
    {@const scaleMultiplier = isMarker ? 1.22 : 1}
    {@const pulse = isMarker && atLimit && dist < 0.06 ? Math.sin(elapsed * 4) * 0.05 : 0}
    {@const finalScale = scaleBase * scaleMultiplier + pulse}
    {@const rotY = visualStep * 0.4 + beadIndex * 0.7}
    
    <!-- Bead -->
    <T.Mesh
      position={[point.x, point.y, point.z]}
      rotation={[0, rotY, 0]}
      scale={finalScale}
      geometry={beadGeo}
    >
      {#if isMarker}
        <T.MeshStandardMaterial
          color="#d4a243"
          roughness={0.25}
          metalness={0.72}
          emissive="#b87a14"
          emissiveIntensity={atLimit && dist < 0.08 ? 0.55 : 0.12}
        />
      {:else if isCentered}
        <T.MeshStandardMaterial
          color="#8a4b28"
          roughness={0.32}
          metalness={0.12}
        />
      {:else}
        <T.MeshStandardMaterial
          color="#6e3b20"
          roughness={0.32}
          metalness={0.12}
        />
      {/if}
    </T.Mesh>

    <!-- Tiny decorative dark-brass knot ring between adjacent beads -->
    {#if t + 0.055 < 0.96}
      {@const knotPoint = curve.getPointAt(t + 0.055)}
      <T.Mesh
        position={[knotPoint.x, knotPoint.y, knotPoint.z]}
        rotation={[0, rotY, 0]}
        scale={finalScale * 0.8}
        geometry={knotGeo}
      >
        <T.MeshStandardMaterial
          color="#a67c1e"
          roughness={0.3}
          metalness={0.8}
        />
      </T.Mesh>
    {/if}
  {/if}
{/each}
