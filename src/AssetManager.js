import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export class AssetManager {
  constructor(renderer, { basePath = './assets', onFallback = () => {} } = {}) {
    this.renderer = renderer;
    this.basePath = basePath.replace(/\\/$/, '');
    this.onFallback = onFallback;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.gltf = new GLTFLoader();
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('./vendor/three/addons/libs/draco/');
    this.gltf.setDRACOLoader(this.draco);
    this.cache = new Map();
  }

  async loadModel(name, fallbackFactory) {
    const url = `${this.basePath}/models/${name}`;
    if (this.cache.has(url)) return this.cache.get(url);
    try {
      const gltf = await this.gltf.loadAsync(url);
      const result = { scene: gltf.scene, animations: gltf.animations || [], gltf };
      this.cache.set(url, result);
      gltf.scene.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          for (const material of materials) {
            if ('envMapIntensity' in material) material.envMapIntensity = Math.max(material.envMapIntensity || 0, 1);
            material.needsUpdate = true;
          }
        }
      });
      return result;
    } catch (error) {
      this.onFallback({ type: 'model', name, url, reason: error?.message || String(error) });
      if (fallbackFactory) return { scene: fallbackFactory(), animations: [], fallback: true };
      return null;
    }
  }

  async loadEnvironment(name = 'night_city.hdr', fallbackTexture = null) {
    const url = `${this.basePath}/hdr/${name}`;
    try {
      const hdr = await new RGBELoader().loadAsync(url);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const target = this.pmrem.fromEquirectangular(hdr);
      hdr.dispose();
      return target.texture;
    } catch (error) {
      this.onFallback({ type: 'environment', name, url, reason: error?.message || String(error) });
      if (!fallbackTexture) return null;
      const target = this.pmrem.fromEquirectangular(fallbackTexture);
      return target.texture;
    }
  }

  createAnimationController(root, clips, preferred = {}) {
    if (!clips?.length) return null;
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const [state, aliases] of Object.entries({
      idle: preferred.idle || ['Idle', 'idle', 'Breathing'],
      walk: preferred.walk || ['Walk', 'walk', 'Walking'],
      sprint: preferred.sprint || ['Sprint', 'Run', 'sprint', 'run'],
      aim: preferred.aim || ['Aim', 'aim', 'Rifle_Aim', 'Aiming']
    })) {
      const clip = clips.find((candidate) => aliases.some((alias) => candidate.name.toLowerCase().includes(alias.toLowerCase())));
      if (clip) actions[state] = mixer.clipAction(clip);
    }
    const controller = {
      mixer, actions, current: null,
      play(state, fade = 0.2) {
        const next = actions[state] || actions.idle || Object.values(actions)[0];
        if (!next || next === this.current) return;
        next.reset().fadeIn(fade).play();
        if (this.current) this.current.fadeOut(fade);
        this.current = next;
      },
      update(delta) { mixer.update(delta); }
    };
    controller.play('idle', 0);
    return controller;
  }

  dispose() {
    this.draco.dispose();
    this.pmrem.dispose();
    this.cache.clear();
  }
}
