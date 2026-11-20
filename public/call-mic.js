class CallMicrophone extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Int16Array(1024);
    this.count = 0;
  }
  process(inputs) {
    for (const sample of inputs[0]?.[0] || []) {
      this.samples[this.count++] = Math.max(-1, Math.min(1, sample)) * 32767;
      if (this.count === this.samples.length) {
        this.port.postMessage(this.samples.buffer, [this.samples.buffer]);
        this.samples = new Int16Array(1024);
        this.count = 0;
      }
    }
    return true;
  }
}
registerProcessor("call-microphone", CallMicrophone);
