// Minimal typings for the parts of lunar-javascript (6tail, MIT) used as a test oracle.
declare module "lunar-javascript" {
  interface EightChar {
    setSect(sect: 1 | 2): void;
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
  }
  interface Lunar {
    getEightChar(): EightChar;
  }
  export const Solar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): { getLunar(): Lunar };
  };
}
