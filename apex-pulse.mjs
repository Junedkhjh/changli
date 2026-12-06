export class ApexPulsePipeline {
  constructor(renderer, options = {}) {
    this.renderer = renderer;
    this.targetFps = options.targetFps ?? 60;
    this.targetMs = 1000 / this.targetFps;
    this.maxDpr = options.maxDpr ??
      Math.min(window.devicePixelRatio || 1, 2);
    this.minDpr = options.minDpr ?? 0.65;
    this.currentDpr = this.maxDpr;
    this.cullDistance = options.cullDistance ?? 140;
    this.heroKeywords = options.heroKeywords ??
      ["changli","character","hero","player"];
    this._lastNow = performance.now();
    this._smoothMs = this.targetMs;
    this._fpsCounter = 0;
    this._fpsTimer = 0;
    this._lastDprApply = 0;
    this.metrics = {
      fps: 0,
      frameMs: this.targetMs.toFixed(1),
      dpr: this.currentDpr.toFixed(2),
      rendered: 0,
      culled: 0,
      tier: "ULTRA",
    };
    if (renderer?.setPixelRatio)
      renderer.setPixelRatio(this.currentDpr);
  }

  _isHero(obj) {
    const n = (obj.name || "").toLowerCase();
    for (let i=0;i<this.heroKeywords.length;i++) {
      if(n.includes(this.heroKeywords[i])) return true;
    }
    return false;
  }

  step(camera,meshes,scratch) {
    const now=performance.now();
    const rawDt=Math.min(now-this._lastNow,100);
    this._lastNow=now;
    this._smoothMs=this._smoothMs*.88+rawDt*.12;
    this._fpsCounter++;
    this._fpsTimer+=rawDt;

    if(this._fpsTimer>=500){
      this.metrics.fps=Math.round(
        this._fpsCounter*1000/this._fpsTimer);
      this.metrics.frameMs=this._smoothMs.toFixed(1);
      this._fpsCounter=0;
      this._fpsTimer=0;
    }

    const ratioError=
      (this._smoothMs-this.targetMs)/this.targetMs;

    if(ratioError>.18){
      this.currentDpr=Math.max(
        this.minDpr,this.currentDpr-.05);
    }else if(ratioError<-.15){
      this.currentDpr=Math.min(
        this.maxDpr,this.currentDpr+.025);
    }

    if(this.renderer?.setPixelRatio &&
       now-this._lastDprApply>250){
      const rounded=Number(this.currentDpr.toFixed(2));
      if(this.renderer.getPixelRatio()!==rounded){
        this.renderer.setPixelRatio(rounded);
        this._lastDprApply=now;
      }
    }

    this.metrics.dpr=this.currentDpr.toFixed(2);
    this.metrics.tier=
      this.currentDpr>=this.maxDpr*.9?"ULTRA+":
      this.currentDpr>=1?"ULTRA-BALANCED":"ULTRA-FAST";
    const {camDir,delta}=scratch;
    camera.getWorldDirection(camDir);

    let rendered=0,culled=0;

    for(let i=0;i<meshes.length;i++){
      const m=meshes[i];
      if(!m||!m.position)continue;

      if(this._isHero(m)){
        m.visible=true;
        if("castShadow" in m)m.castShadow=true;
        rendered++;
        continue;
      }

      delta.subVectors(m.position,camera.position);
      const distSq=delta.lengthSq();
      const maxSq=this.cullDistance*this.cullDistance;

      if(distSq>maxSq){
        m.visible=false;
        culled++;
        continue;
      }

      const dist=Math.sqrt(distSq)||.0001;
      delta.multiplyScalar(1/dist);
      const dot=camDir.dot(delta);

      if(dot<-.35&&dist>10){
        m.visible=false;
        culled++;
        continue;
      }

      m.visible=true;

      if("castShadow" in m){
        m.castShadow=
          this._smoothMs<=this.targetMs*1.1||dist<25;
      }
      rendered++;
    }

    this.metrics.rendered=rendered;
    this.metrics.culled=culled;
    return this.metrics;
  }

  hudText(){
    const m=this.metrics;
    return [
      `${m.tier} | ${m.fps} FPS (${m.frameMs}ms)`,
      `DPR: ${m.dpr} | VIS: ${m.rendered} | CULL: ${m.culled}`
    ].join("\n");
  }
}
    const {camDir,delta}=scratch;
    camera.getWorldDirection(camDir);

    let rendered=0,culled=0;

    for(let i=0;i<meshes.length;i++){
      const m=meshes[i];
      if(!m||!m.position)continue;

      if(this._isHero(m)){
        m.visible=true;
        if("castShadow" in m)m.castShadow=true;
        rendered++;
        continue;
      }

      delta.subVectors(m.position,camera.position);
      const distSq=delta.lengthSq();
      const maxSq=this.cullDistance*this.cullDistance;

      if(distSq>maxSq){
        m.visible=false;
        culled++;
        continue;
      }

      const dist=Math.sqrt(distSq)||.0001;
      delta.multiplyScalar(1/dist);
      const dot=camDir.dot(delta);

      if(dot<-.35&&dist>10){
        m.visible=false;
        culled++;
        continue;
      }

      m.visible=true;

      if("castShadow" in m){
        m.castShadow=
          this._smoothMs<=this.targetMs*1.1||dist<25;
      }
      rendered++;
    }

    this.metrics.rendered=rendered;
    this.metrics.culled=culled;
    return this.metrics;
  }

  hudText(){
    const m=this.metrics;
    return [
      `${m.tier} | ${m.fps} FPS (${m.frameMs}ms)`,
      `DPR: ${m.dpr} | VIS: ${m.rendered} | CULL: ${m.culled}`
    ].join("\n");
  }
}
    const {camDir,delta}=scratch;
    camera.getWorldDirection(camDir);

    let rendered=0,culled=0;

    for(let i=0;i<meshes.length;i++){
      const m=meshes[i];
      if(!m||!m.position)continue;

      if(this._isHero(m)){
        m.visible=true;
        if("castShadow" in m)m.castShadow=true;
        rendered++;
        continue;
      }

      delta.subVectors(m.position,camera.position);
      const distSq=delta.lengthSq();
      const maxSq=this.cullDistance*this.cullDistance;

      if(distSq>maxSq){
        m.visible=false;
        culled++;
        continue;
      }

      const dist=Math.sqrt(distSq)||.0001;
      delta.multiplyScalar(1/dist);
      const dot=camDir.dot(delta);

      if(dot<-.35&&dist>10){
        m.visible=false;
        culled++;
        continue;
      }

      m.visible=true;

      if("castShadow" in m){
        m.castShadow=
          this._smoothMs<=this.targetMs*1.1||dist<25;
      }
      rendered++;
    }

    this.metrics.rendered=rendered;
    this.metrics.culled=culled;
    return this.metrics;
  }

  hudText(){
    const m=this.metrics;
    return [
      `${m.tier} | ${m.fps} FPS (${m.frameMs}ms)`,
      `DPR: ${m.dpr} | VIS: ${m.rendered} | CULL: ${m.culled}`
    ].join("\n");
  }
}
