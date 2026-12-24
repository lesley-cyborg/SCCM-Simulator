export interface Clock {
  now(): Date;
  sleep(ms: number): Promise<void>;
  every(intervalMs: number, fn: () => void | Promise<void>): () => void;
}

export class SimClock implements Clock {
  constructor(private speed = 60) {}

  now(): Date {
    return new Date(Date.now() * this.speed);
  }

  async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms / this.speed));
  }

  every(intervalMs: number, fn: () => void | Promise<void>): () => void {
    const id = setInterval(fn, intervalMs / this.speed);
    return () => clearInterval(id);
  }
}

export class FakeClock implements Clock {
  private current = new Date("2026-01-01T00:00:00Z");

  now(): Date {
    return new Date(this.current);
  }

  async sleep(ms: number): Promise<void> {
    this.current = new Date(this.current.getTime() + ms);
  }

  every(_intervalMs: number, _fn: () => void | Promise<void>): () => void {
    return () => {};
  }

  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}