import { coreToolsLanding } from './coreTools';
import { commsAndFreeToolsLanding } from './commsAndFreeTools';
import type { ToolLandingConfig, ToolLandingId } from './types';

export * from './types';

export const TOOL_LANDING_MAP: Record<ToolLandingId, ToolLandingConfig> = {
  ...coreToolsLanding,
  ...commsAndFreeToolsLanding,
};

