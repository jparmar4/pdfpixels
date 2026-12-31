import type { ReactNode } from 'react';
import { NavCountsProvider } from '@/hooks/use-tool-catalog';
import { TOOL_COUNTS } from '@/lib/tools-data';
import { WORKFLOW_RECIPES } from '@/lib/workflow-recipes';
import { BUSINESS_WORKFLOWS } from '@/lib/workflows';

const counts = {
  total: TOOL_COUNTS.total,
  pdf: TOOL_COUNTS.pdf,
  image: TOOL_COUNTS.image,
  workflows: BUSINESS_WORKFLOWS.length + WORKFLOW_RECIPES.length,
};

export function NavCounts({ children }: { children: ReactNode }) {
  return <NavCountsProvider counts={counts}>{children}</NavCountsProvider>;
}
