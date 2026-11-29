import * as migration_20260123_031639 from './20260123_031639';
import * as migration_20260123_101546 from './20260123_101546';
import * as migration_20260123_111709 from './20260123_111709';
import * as migration_20260124_071718 from './20260124_071718';
import * as migration_20260124_080528 from './20260124_080528';
import * as migration_20260124_200653 from './20260124_200653';
import * as migration_20260124_200811 from './20260124_200811';
import * as migration_20260124_201600 from './20260124_201600';
import * as migration_20260129_021616 from './20260129_021616';
import * as migration_20260130_210748 from './20260130_210748';
import * as migration_20260130_212901 from './20260130_212901';
import * as migration_20260130_214626 from './20260130_214626';
import * as migration_20260130_222724 from './20260130_222724';
import * as migration_20260130_225837 from './20260130_225837';
import * as migration_20260131_000616 from './20260131_000616';
import * as migration_20260131_004441_simplify_categories from './20260131_004441_simplify_categories';
import * as migration_20261129_comelect_checkout from './20261129_comelect_checkout';
import * as migration_20261130_comelect_generalization from './20261130_comelect_generalization';

import * as migration_20261130_payload_security_schema from './20261130_payload_security_schema';
import * as migration_20261201_comelect_outbox from './20261201_comelect_outbox';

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
    name: '20260123_111709',
  },
  {
    up: migration_20260124_071718.up,
    down: migration_20260124_071718.down,
    name: '20260124_071718',
  },
  {
    up: migration_20260124_080528.up,
    down: migration_20260124_080528.down,
    name: '20260124_080528',
  },
  {
    up: migration_20260124_200653.up,
    down: migration_20260124_200653.down,
    name: '20260124_200653',
  },
  {
    up: migration_20260124_200811.up,
    down: migration_20260124_200811.down,
    name: '20260124_200811',
  },
  {
    up: migration_20260124_201600.up,
    down: migration_20260124_201600.down,
    name: '20260124_201600',
  },
  {
    up: migration_20260129_021616.up,
    down: migration_20260129_021616.down,
    name: '20260129_021616',
  },
  {
    up: migration_20260130_210748.up,
    down: migration_20260130_210748.down,
    name: '20260130_210748',
  },
  {
    up: migration_20260130_212901.up,
    down: migration_20260130_212901.down,
    name: '20260130_212901',
  },
  {
    up: migration_20260130_214626.up,
    down: migration_20260130_214626.down,
    name: '20260130_214626',
  },
  {
    up: migration_20260130_222724.up,
    down: migration_20260130_222724.down,
    name: '20260130_222724',
  },
  {
    up: migration_20260130_225837.up,
    down: migration_20260130_225837.down,
    name: '20260130_225837',
  },
  {
    up: migration_20260131_000616.up,
    down: migration_20260131_000616.down,
    name: '20260131_000616',
  },
  {
    up: migration_20260131_004441_simplify_categories.up,
    down: migration_20260131_004441_simplify_categories.down,
    name: '20260131_004441_simplify_categories'
  },
  {
    ...migration_20261129_comelect_checkout,
    name: '20261129_comelect_checkout',
  },
  {
    ...migration_20261130_comelect_generalization,
    name: '20261130_comelect_generalization',
  },
  {
    ...migration_20261130_payload_security_schema,
    name: '20261130_payload_security_schema',
  },
  {
    ...migration_20261201_comelect_outbox,
    name: '20261201_comelect_outbox',
  },
];
