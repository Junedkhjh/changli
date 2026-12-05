
export class ThronePose241 {
  constructor(T, model){
    this.T = T;
    this.saved = new Map();
    this.bones = [];
    model.traverse(o => {
      if (o.isBone) this.bones.push(o);
    });

    const pick = (...names) => {
      const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
      return this.bones.find(b => names.some(n => norm(b.name) === norm(n))) || null;
    };

    this.rThigh = pick('Bip001RThigh','RightUpperLeg','RightThigh','RThigh');
    this.rCalf  = pick('Bip001RCalf','RightLowerLeg','RightShin','RCalf');
    this.rFoot  = pick('Bip001RFoot','RightFoot','RFoot');

    this.lThigh = pick('Bip001LThigh','LeftUpperLeg','LeftThigh','LThigh');
    this.lCalf  = pick('Bip001LCalf','LeftLowerLeg','LeftShin','LCalf');
    this.lFoot  = pick('Bip001LFoot','LeftFoot','LFoot');

    this.ready = !!(this.rThigh && this.rCalf && this.rFoot && this.lThigh && this.lCalf && this.lFoot);
    console.info('ThronePose241:', this.ready ? 'READY' : 'FALLBACK_NATIVE');
  }

  remember(bone){
    if (bone && !this.saved.has(bone)) this.saved.set(bone, bone.quaternion.clone());
  }

  restore(){
    for (const [bone, q] of this.saved) bone.quaternion.copy(q);
    this.saved.clear();
  }

  mixLocal(bone, ex, ey, ez, w){
    if (!bone) return;
    this.remember(bone);
    const base = this.saved.get(bone).clone();
    const delta = new this.T.Quaternion().setFromEuler(new this.T.Euler(ex, ey, ez, 'XYZ'));
    const target = base.multiply(delta);
    bone.quaternion.slerp(target, w);
  }

  apply(phase, t){
    if (!this.ready || !phase || phase.kind !== 'seated') return;

    const elapsed = t - phase.start;
    const fadeIn = Math.max(0, Math.min(1, elapsed / 0.8));
    const fadeOut = Math.max(0, Math.min(1, (phase.duration - elapsed) / 0.8));
    const w = Math.min(fadeIn, fadeOut) * 0.92;

    if (w <= 0.001) return;

    // Right leg crossed over left
    this.mixLocal(this.rThigh, -0.30, 0.12, -1.02, w);
    this.mixLocal(this.rCalf,   0.70, 0.00,  0.48, w);
    this.mixLocal(this.rFoot,   0.05, 0.04,  0.18, w);

    // Left support leg
    this.mixLocal(this.lThigh,  0.04,-0.03,  0.18, w);
    this.mixLocal(this.lCalf,   0.12, 0.00,  0.08, w);
    this.mixLocal(this.lFoot,   0.02, 0.00,  0.02, w);
  }
}
