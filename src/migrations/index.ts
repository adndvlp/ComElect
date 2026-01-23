import * as migration_20260123_031639 from './20260123_031639';
import * as migration_20260123_101546 from './20260123_101546';
import * as migration_20260123_111709 from './20260123_111709';

export const migrations = [
  {
    up: migration_20260123_031639.up,
    down: migration_20260123_031639.down,
    name: '20260123_031639',
  },
  {
    up: migration_20260123_101546.up,
    down: migration_20260123_101546.down,
    name: '20260123_101546',
  },
  {
    up: migration_20260123_111709.up,
    down: migration_20260123_111709.down,
    name: '20260123_111709'
  },
];
