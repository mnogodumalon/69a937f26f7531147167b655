import type { Strassenschaeden } from './app';

export type EnrichedStrassenschaeden = Strassenschaeden & {
  schadenskategorieName: string;
};
