// 보스 목소리. 되면 소리 내어 읽고, 안 되면 자막만 남는다(자막은 화면이 언제나 띄운다).
const CAST = { echo: { voice: 'airy', rate: 0.82 }, king: { voice: 'buttery', rate: 0.78 } };
export class Voice {
  constructor({ get = async () => null } = {}) { this.get = get; this.on = true; this.tts = null; this.dead = false; this.now = 0; this.talking = false; this.tell = () => {}; }
  async say(foe, text) {
    if (!this.on || this.dead) return false; const id = ++this.now;
    try { if (!this.tts) this.tts = await this.get(); if (!this.tts) { this.dead = true; return false; } if (id !== this.now) return false; this.talking = true; this.tell(true); await this.tts.speak(text.replace(/…/g, ', '), { ...(CAST[foe] || {}), language: 'ko' }); return true; }
    catch (e) { const c = e && e.code; if (c && /not_|disabled|unavailable|unsupported|declared/.test(c)) this.dead = true; return false; } finally { if (id === this.now) { this.talking = false; this.tell(false); } }
  }
  stop() { this.now += 1; this.talking = false; this.tell(false); try { if (this.tts && this.tts.stop) this.tts.stop(); else if (this.tts && this.tts.cancel) this.tts.cancel(); } catch (e) { /* 이미 멈춤 */ } }
}
